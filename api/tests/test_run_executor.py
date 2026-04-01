"""Unit tests for run_executor_service covering ECS and subprocess execution modes."""

from __future__ import annotations

import logging
import shlex
import uuid
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest

from src.app import create_app
from src.core.config import AppConfig
from src.core.database import db
from src.core.errors import BadRequestError, ResourceNotFoundError
from src.models.run import Run
from src.models.run_spec import RunSpec
from src.models.space import Space, SpaceMember
from src.models.spec import Spec
from src.models.user import User


# ---------------------------------------------------------------------------
# App fixtures
# ---------------------------------------------------------------------------


@pytest.fixture
def ecs_app():
    """Flask app configured for ECS mode (task_runner_url set)."""
    config = AppConfig(
        testing=True,
        task_runner_url="https://api-gw.example.com/prod",
        s3_bucket_name="my-bucket",
    )
    return create_app(config)


@pytest.fixture
def subprocess_app():
    """Flask app configured for subprocess mode (task_runner_url empty)."""
    config = AppConfig(testing=True, task_runner_url="")
    return create_app(config)


# ---------------------------------------------------------------------------
# Test data helpers
# ---------------------------------------------------------------------------


def _make_user(token: str | None = "gh-token-abc") -> User:
    user = User(
        name="Test User",
        email=f"{uuid.uuid4().hex[:8]}@test.com",
        password_hash="hashed",
        github_access_token=token,
    )
    db.session.add(user)
    db.session.flush()
    return user


def _make_space(
    user: User,
    solution_dir: str = "/repo/solutions",
    pipeline_entry: str = "/repo/project",
    env_cmd: str = "source .venv/bin/activate",
    repo: str = "owner/repo",
) -> Space:
    space = Space(
        name="Test Space",
        solution_directory=solution_dir,
        pipeline_entry_point=pipeline_entry,
        environment_activation_command=env_cmd,
        selected_repository=repo,
    )
    db.session.add(space)
    db.session.flush()
    member = SpaceMember(user_id=user.id, space_id=space.id)
    db.session.add(member)
    db.session.flush()
    return space


def _make_spec(owner_id: str, space_id: str, title: str = "Test Spec") -> Spec:
    spec = Spec(
        title=title,
        content=f"# {title} content",
        owner_id=owner_id,
        space_id=space_id,
    )
    db.session.add(spec)
    db.session.flush()
    return spec


def _make_run(
    space: Space,
    status: str = "draft",
    depends_on_spec_id: str | None = None,
) -> Run:
    run = Run(
        name="Test Run",
        status=status,
        space_id=space.id,
        depends_on_spec_id=depends_on_spec_id,
    )
    db.session.add(run)
    db.session.flush()
    return run


def _make_run_spec(run: Run, spec: Spec, position: int) -> RunSpec:
    rs = RunSpec(run_id=run.id, spec_id=spec.id, position=position)
    db.session.add(rs)
    db.session.flush()
    return rs


# ---------------------------------------------------------------------------
# ECS Mode Tests
# ---------------------------------------------------------------------------


class TestECSMode:
    def test_sends_post_and_transitions_to_queued(self, ecs_app):
        """ECS mode sends POST to task runner and transitions run to queued."""
        with ecs_app.app_context():
            user = _make_user("gh-token-abc")
            space = _make_space(user, repo="owner/repo")
            spec1 = _make_spec(user.id, space.id, "Spec 1")
            spec2 = _make_spec(user.id, space.id, "Spec 2")
            spec3 = _make_spec(user.id, space.id, "Spec 3")
            run = _make_run(space)
            _make_run_spec(run, spec1, 1)
            _make_run_spec(run, spec2, 2)
            _make_run_spec(run, spec3, 3)
            db.session.commit()

            mock_response = MagicMock()
            mock_response.raise_for_status.return_value = None

            with (
                patch("requests.post", return_value=mock_response) as mock_post,
                patch("subprocess.Popen") as mock_popen,
                patch(
                    "src.services.run_executor_service.get_jwt_identity",
                    return_value=user.id,
                ),
            ):
                from src.services.run_executor_service import execute_run

                execute_run(run.id)

            mock_post.assert_called_once()
            call_args = mock_post.call_args
            assert call_args[0][0] == "https://api-gw.example.com/prod/run"
            assert call_args[1]["timeout"] == 30
            payload = call_args[1]["json"]
            assert payload["GIT_REPO"] == "owner/repo"
            assert payload["GITHUB_TOKEN"] == "gh-token-abc"
            assert payload["spec_ids"] == f"{spec1.id},{spec2.id},{spec3.id}"
            assert "SPEC_FILES" in payload
            db.session.refresh(run)
            assert run.status == "queued"
            mock_popen.assert_not_called()

    def test_empty_github_token_sends_empty_string(self, ecs_app):
        """ECS mode with no GitHub token sends empty string in payload."""
        with ecs_app.app_context():
            user = _make_user(token=None)
            space = _make_space(user)
            spec = _make_spec(user.id, space.id)
            run = _make_run(space)
            _make_run_spec(run, spec, 1)
            db.session.commit()

            mock_response = MagicMock()
            mock_response.raise_for_status.return_value = None

            with (
                patch("requests.post", return_value=mock_response) as mock_post,
                patch(
                    "src.services.run_executor_service.get_jwt_identity",
                    return_value=user.id,
                ),
            ):
                from src.services.run_executor_service import execute_run

                execute_run(run.id)

            _, kwargs = mock_post.call_args
            assert kwargs["json"]["GITHUB_TOKEN"] == ""

    def test_spec_ids_in_position_order(self, ecs_app):
        """ECS mode constructs spec_ids as comma-separated in position order."""
        with ecs_app.app_context():
            user = _make_user()
            space = _make_space(user)
            spec_c = _make_spec(user.id, space.id, "Spec C")
            spec_a = _make_spec(user.id, space.id, "Spec A")
            spec_b = _make_spec(user.id, space.id, "Spec B")
            run = _make_run(space)
            # Position order: spec_c=1, spec_a=2, spec_b=3
            _make_run_spec(run, spec_c, 1)
            _make_run_spec(run, spec_a, 2)
            _make_run_spec(run, spec_b, 3)
            db.session.commit()

            mock_response = MagicMock()
            mock_response.raise_for_status.return_value = None

            with (
                patch("requests.post", return_value=mock_response) as mock_post,
                patch(
                    "src.services.run_executor_service.get_jwt_identity",
                    return_value=user.id,
                ),
            ):
                from src.services.run_executor_service import execute_run

                execute_run(run.id)

            _, kwargs = mock_post.call_args
            assert kwargs["json"]["spec_ids"] == f"{spec_c.id},{spec_a.id},{spec_b.id}"

    def test_http_error_transitions_to_failed_and_raises(self, ecs_app):
        """ECS mode HTTP error transitions run to failed and raises BadRequestError."""
        import requests as req_lib

        with ecs_app.app_context():
            user = _make_user()
            space = _make_space(user)
            spec = _make_spec(user.id, space.id)
            run = _make_run(space)
            _make_run_spec(run, spec, 1)
            db.session.commit()
            run_id = run.id

            with (
                patch("requests.post") as mock_post,
                patch(
                    "src.services.run_executor_service.get_jwt_identity",
                    return_value=user.id,
                ),
            ):
                mock_post.side_effect = req_lib.exceptions.HTTPError("500 Server Error")

                from src.services.run_executor_service import execute_run

                with pytest.raises(BadRequestError):
                    execute_run(run_id)

            db.session.refresh(run)
            assert run.status == "failed"

    def test_timeout_transitions_to_failed_and_raises(self, ecs_app):
        """ECS mode timeout transitions run to failed and raises BadRequestError."""
        import requests as req_lib

        with ecs_app.app_context():
            user = _make_user()
            space = _make_space(user)
            spec = _make_spec(user.id, space.id)
            run = _make_run(space)
            _make_run_spec(run, spec, 1)
            db.session.commit()
            run_id = run.id

            with (
                patch("requests.post") as mock_post,
                patch(
                    "src.services.run_executor_service.get_jwt_identity",
                    return_value=user.id,
                ),
            ):
                mock_post.side_effect = req_lib.exceptions.Timeout("Timed out")

                from src.services.run_executor_service import execute_run

                with pytest.raises(BadRequestError):
                    execute_run(run_id)

            db.session.refresh(run)
            assert run.status == "failed"

    def test_connection_error_transitions_to_failed_and_raises(self, ecs_app):
        """ECS mode connection error transitions run to failed and raises BadRequestError."""
        import requests as req_lib

        with ecs_app.app_context():
            user = _make_user()
            space = _make_space(user)
            spec = _make_spec(user.id, space.id)
            run = _make_run(space)
            _make_run_spec(run, spec, 1)
            db.session.commit()
            run_id = run.id

            with (
                patch("requests.post") as mock_post,
                patch(
                    "src.services.run_executor_service.get_jwt_identity",
                    return_value=user.id,
                ),
            ):
                mock_post.side_effect = req_lib.exceptions.ConnectionError("Connection refused")

                from src.services.run_executor_service import execute_run

                with pytest.raises(BadRequestError):
                    execute_run(run_id)

            db.session.refresh(run)
            assert run.status == "failed"

    def test_builds_spec_files_as_json_array(self, ecs_app):
        """ECS mode builds SPEC_FILES as JSON array of S3 paths."""
        with ecs_app.app_context():
            user = _make_user()
            space = _make_space(user, repo="owner/repo")
            space_id = space.id
            spec1 = _make_spec(user.id, space_id, "Spec 1")
            spec2 = _make_spec(user.id, space_id, "Spec 2")
            run = _make_run(space)
            _make_run_spec(run, spec1, 1)
            _make_run_spec(run, spec2, 2)
            db.session.commit()

            mock_response = MagicMock()
            mock_response.raise_for_status.return_value = None

            with (
                patch("requests.post", return_value=mock_response) as mock_post,
                patch(
                    "src.services.run_executor_service.get_jwt_identity",
                    return_value=user.id,
                ),
            ):
                from src.services.run_executor_service import execute_run

                execute_run(run.id)

            payload = mock_post.call_args[1]["json"]
            assert "SPEC_FILES" in payload
            import json as _json

            spec_files = _json.loads(payload["SPEC_FILES"])
            assert spec_files == [
                f"s3://my-bucket/specs/{space_id}/{spec1.id}.spec",
                f"s3://my-bucket/specs/{space_id}/{spec2.id}.spec",
            ]

    def test_spec_files_paths_use_correct_space_id_and_spec_ids(self, ecs_app):
        """ECS mode SPEC_FILES paths use correct space_id and spec_ids."""
        with ecs_app.app_context():
            user = _make_user()
            space = _make_space(user)
            space_id = space.id
            spec = _make_spec(user.id, space_id)
            run = _make_run(space)
            _make_run_spec(run, spec, 1)
            db.session.commit()
            spec_id = spec.id

            mock_response = MagicMock()
            mock_response.raise_for_status.return_value = None

            with (
                patch("requests.post", return_value=mock_response) as mock_post,
                patch(
                    "src.services.run_executor_service.get_jwt_identity",
                    return_value=user.id,
                ),
            ):
                from src.services.run_executor_service import execute_run

                execute_run(run.id)

            payload = mock_post.call_args[1]["json"]
            import json as _json

            spec_files = _json.loads(payload["SPEC_FILES"])
            assert f"s3://my-bucket/specs/{space_id}/{spec_id}.spec" in spec_files

    def test_empty_s3_bucket_name_still_includes_spec_files(self):
        """ECS mode with empty s3_bucket_name still includes SPEC_FILES."""
        config = AppConfig(
            testing=True,
            task_runner_url="https://api-gw.example.com/prod",
            s3_bucket_name="",
        )
        app = create_app(config)

        with app.app_context():
            user = _make_user()
            space = _make_space(user)
            space_id = space.id
            spec = _make_spec(user.id, space_id, "Spec 1")
            run = _make_run(space)
            _make_run_spec(run, spec, 1)
            db.session.commit()
            spec_id = spec.id

            mock_response = MagicMock()
            mock_response.raise_for_status.return_value = None

            with (
                patch("requests.post", return_value=mock_response) as mock_post,
                patch(
                    "src.services.run_executor_service.get_jwt_identity",
                    return_value=user.id,
                ),
            ):
                from src.services.run_executor_service import execute_run

                execute_run(run.id)

            payload = mock_post.call_args[1]["json"]
            assert "SPEC_FILES" in payload
            import json as _json

            spec_files = _json.loads(payload["SPEC_FILES"])
            assert spec_files == [f"s3:///specs/{space_id}/{spec_id}.spec"]


# ---------------------------------------------------------------------------
# Subprocess Mode Tests
# ---------------------------------------------------------------------------


class TestSubprocessMode:
    def test_launches_popen_and_transitions_through_queued_to_running(
        self, subprocess_app, tmp_path
    ):
        """Subprocess mode launches Popen and transitions through queued to running."""
        solution_dir = str(tmp_path / "solutions")
        pipeline_entry = str(tmp_path / "project")

        with subprocess_app.app_context():
            user = _make_user()
            space = _make_space(
                user, solution_dir=solution_dir, pipeline_entry=pipeline_entry
            )
            spec = _make_spec(user.id, space.id)
            run = _make_run(space)
            _make_run_spec(run, spec, 1)
            db.session.commit()
            run_id = run.id

            with (
                patch("subprocess.Popen") as mock_popen,
                patch("requests.post") as mock_post,
            ):
                from src.services.run_executor_service import execute_run

                execute_run(run_id)

            mock_popen.assert_called_once()
            mock_post.assert_not_called()
            db.session.refresh(run)
            assert run.status == "running"
            assert run.started_at is not None

    def test_writes_spec_files_to_disk(self, subprocess_app, tmp_path):
        """Subprocess mode writes .spec files to {solution_dir}/specs/."""
        with subprocess_app.app_context():
            user = _make_user()
            space = _make_space(user, solution_dir=str(tmp_path))
            spec1 = _make_spec(user.id, space.id, "First Spec")
            spec2 = _make_spec(user.id, space.id, "Second Spec")
            run = _make_run(space)
            _make_run_spec(run, spec1, 1)
            _make_run_spec(run, spec2, 2)
            db.session.commit()

            with patch("subprocess.Popen"):
                from src.services.run_executor_service import execute_run

                execute_run(run.id)

        specs_dir = tmp_path / "specs"
        assert (specs_dir / f"{spec1.id}.spec").exists()
        assert (specs_dir / f"{spec2.id}.spec").exists()

    def test_constructs_correct_pipeline_command(self, subprocess_app, tmp_path):
        """Subprocess mode constructs correct pipeline command."""
        solution_dir = str(tmp_path / "solutions" / "project")
        pipeline_entry = str(tmp_path / "repo" / "project")
        env_cmd = "source .venv/bin/activate"

        with subprocess_app.app_context():
            user = _make_user()
            space = _make_space(
                user,
                solution_dir=solution_dir,
                pipeline_entry=pipeline_entry,
                env_cmd=env_cmd,
            )
            spec = _make_spec(user.id, space.id)
            run = _make_run(space)
            _make_run_spec(run, spec, 1)
            db.session.commit()
            spec_id = spec.id

            with patch("subprocess.Popen") as mock_popen:
                from src.services.run_executor_service import execute_run

                execute_run(run.id)

        cmd = mock_popen.call_args[0][0]
        assert f"cd {shlex.quote(pipeline_entry)}" in cmd
        assert env_cmd in cmd
        assert "python architect/main.py" in cmd
        assert f"--spec-id={spec_id}" in cmd

    def test_does_not_include_spec_files_in_any_payload(self, subprocess_app, tmp_path):
        """Subprocess mode does not call requests.post (no Lambda payload at all)."""
        with subprocess_app.app_context():
            user = _make_user()
            space = _make_space(user, solution_dir=str(tmp_path))
            spec = _make_spec(user.id, space.id)
            run = _make_run(space)
            _make_run_spec(run, spec, 1)
            db.session.commit()

            with (
                patch("subprocess.Popen"),
                patch("requests.post") as mock_post,
            ):
                from src.services.run_executor_service import execute_run

                execute_run(run.id)

            mock_post.assert_not_called()


# ---------------------------------------------------------------------------
# Validation Tests
# ---------------------------------------------------------------------------


class TestValidation:
    def test_nonexistent_run_raises_not_found(self, subprocess_app):
        """Execute run with non-existent run_id raises ResourceNotFoundError."""
        with subprocess_app.app_context():
            from src.services.run_executor_service import execute_run

            with pytest.raises(ResourceNotFoundError):
                execute_run("nonexistent-run-id")

    def test_running_status_raises_bad_request(self, subprocess_app):
        """Execute run with status 'running' raises BadRequestError."""
        with subprocess_app.app_context():
            user = _make_user()
            space = _make_space(user)
            run = _make_run(space, status="running")
            db.session.commit()

            from src.services.run_executor_service import execute_run

            with pytest.raises(BadRequestError):
                execute_run(run.id)

    def test_completed_status_raises_bad_request(self, subprocess_app):
        """Execute run with status 'completed' raises BadRequestError."""
        with subprocess_app.app_context():
            user = _make_user()
            space = _make_space(user)
            run = _make_run(space, status="completed")
            db.session.commit()

            from src.services.run_executor_service import execute_run

            with pytest.raises(BadRequestError):
                execute_run(run.id)

    def test_missing_solution_dir_raises_bad_request(self, subprocess_app):
        """Execute run without space solution_dir raises BadRequestError."""
        with subprocess_app.app_context():
            user = _make_user()
            space = Space(
                name="No Dir Space",
                solution_directory=None,
                pipeline_entry_point="/repo/project",
                selected_repository="owner/repo",
                environment_activation_command="source .venv/bin/activate",
            )
            db.session.add(space)
            db.session.flush()
            member = SpaceMember(user_id=user.id, space_id=space.id)
            db.session.add(member)
            run = _make_run(space)
            db.session.commit()

            from src.services.run_executor_service import execute_run

            with pytest.raises(BadRequestError):
                execute_run(run.id)


# ---------------------------------------------------------------------------
# Logging Tests
# ---------------------------------------------------------------------------


class TestLogging:
    def test_ecs_mode_logs_mode_ecs(self, ecs_app, caplog):
        """ECS mode logs info entry containing mode=ecs."""
        with ecs_app.app_context():
            user = _make_user()
            space = _make_space(user)
            spec = _make_spec(user.id, space.id)
            run = _make_run(space)
            _make_run_spec(run, spec, 1)
            db.session.commit()

            mock_response = MagicMock()
            mock_response.raise_for_status.return_value = None

            with (
                patch("requests.post", return_value=mock_response),
                patch(
                    "src.services.run_executor_service.get_jwt_identity",
                    return_value=user.id,
                ),
                caplog.at_level(
                    logging.INFO, logger="src.services.run_executor_service"
                ),
            ):
                from src.services.run_executor_service import execute_run

                execute_run(run.id)

        assert any("mode=ecs" in record.message for record in caplog.records)

    def test_subprocess_mode_logs_mode_subprocess(self, subprocess_app, tmp_path, caplog):
        """Subprocess mode logs info entry containing mode=subprocess."""
        with subprocess_app.app_context():
            user = _make_user()
            space = _make_space(user, solution_dir=str(tmp_path))
            spec = _make_spec(user.id, space.id)
            run = _make_run(space)
            _make_run_spec(run, spec, 1)
            db.session.commit()

            with (
                patch("subprocess.Popen"),
                caplog.at_level(
                    logging.INFO, logger="src.services.run_executor_service"
                ),
            ):
                from src.services.run_executor_service import execute_run

                execute_run(run.id)

        assert any("mode=subprocess" in record.message for record in caplog.records)
