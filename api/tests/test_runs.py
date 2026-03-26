"""Integration tests for run API endpoints."""

from __future__ import annotations

import shlex
import time

import bcrypt
import pytest
from flask.testing import FlaskClient

from src.app import create_app
from src.core.config import AppConfig
from src.core.database import db
from src.models.run import Run
from src.models.run_spec import RunSpec
from src.models.space import Space, SpaceMember
from src.models.spec import Spec
from src.models.user import User


@pytest.fixture
def app():
    """Create Flask app configured for tests with an in-memory SQLite database."""
    config = AppConfig(testing=True, debug=False)
    return create_app(config)


@pytest.fixture
def client(app) -> FlaskClient:
    """Create Flask test client."""
    with app.test_client() as test_client:
        yield test_client


@pytest.fixture
def seed_user(app):
    """Insert a known user and return the user object."""
    with app.app_context():
        password_hash = bcrypt.hashpw(b"correct-password", bcrypt.gensalt()).decode("utf-8")
        user = User(
            name="Test User",
            email="test@example.com",
            password_hash=password_hash,
        )
        db.session.add(user)
        db.session.commit()
        yield user
        db.session.delete(user)
        db.session.commit()


@pytest.fixture
def auth_token(client: FlaskClient, seed_user) -> str:
    """Login and return a valid access token."""
    response = client.post(
        "/api/auth/login",
        json={"email": "test@example.com", "password": "correct-password"},
    )
    assert response.status_code == 200
    return response.get_json()["access_token"]


@pytest.fixture
def auth_headers(auth_token: str) -> dict[str, str]:
    """Return Authorization header dict for authenticated requests."""
    return {"Authorization": f"Bearer {auth_token}"}


@pytest.fixture
def seed_space(app, seed_user):
    """Create a Space and add seed_user as member. Returns the Space."""
    user = db.session.execute(
        db.select(User).filter_by(email="test@example.com")
    ).scalar_one()
    space = Space(
        name="Test Space",
        solution_directory="/tmp/solution",
        pipeline_entry_point="/tmp/architect/main.py",
        selected_repository="org/repo",
    )
    db.session.add(space)
    db.session.flush()
    member = SpaceMember(user_id=user.id, space_id=space.id)
    db.session.add(member)
    db.session.commit()
    space_id = space.id
    yield space
    with app.app_context():
        db.session.execute(db.delete(SpaceMember).where(SpaceMember.space_id == space_id))
        to_delete = db.session.get(Space, space_id)
        if to_delete:
            db.session.delete(to_delete)
        db.session.commit()


@pytest.fixture
def space_headers(auth_headers: dict, seed_space) -> dict[str, str]:
    """Auth headers plus X-Space-Id for the test space."""
    return {**auth_headers, "X-Space-Id": str(seed_space.id)}


@pytest.fixture
def seed_specs(app, seed_user, seed_space):
    """Create two test specs in the space. Returns list of specs.

    Uses the app context already held open by seed_user to avoid nested
    context conflicts when the test client makes HTTP requests.
    """
    # seed_user's with app.app_context() is still active, so db.session works here.
    spec1 = Spec(
        title="Spec Alpha",
        content="Content alpha",
        owner_id=seed_user.id,
        space_id=seed_space.id,
    )
    spec2 = Spec(
        title="Spec Beta",
        content="Content beta",
        owner_id=seed_user.id,
        space_id=seed_space.id,
    )
    db.session.add_all([spec1, spec2])
    db.session.commit()
    spec1_id = spec1.id
    spec2_id = spec2.id
    yield [spec1, spec2]
    # Cleanup in a fresh context to avoid cross-session conflicts.
    with app.app_context():
        for sid in [spec1_id, spec2_id]:
            s = db.session.get(Spec, sid)
            if s:
                db.session.delete(s)
        db.session.commit()


# ---------------------------------------------------------------------------
# POST /api/runs
# ---------------------------------------------------------------------------


def test_create_run_success(
    client: FlaskClient, space_headers: dict, seed_user, seed_space, seed_specs
) -> None:
    """POST /api/runs with valid data returns 201 with RunDetailResponse."""
    spec_ids = [str(s.id) for s in seed_specs]
    response = client.post(
        "/api/runs",
        json={"name": "My First Run", "spec_ids": spec_ids},
        headers=space_headers,
    )
    assert response.status_code == 201
    data = response.get_json()
    assert data["id"]
    assert data["name"] == "My First Run"
    assert data["status"] == "draft"
    assert data["spec_count"] == 2
    assert len(data["specs"]) == 2
    assert data["specs"][0]["depends_on_spec_id"] is None
    assert data["specs"][1]["depends_on_spec_id"] == data["specs"][0]["spec_id"]


def test_create_run_empty_name_returns_422(
    client: FlaskClient, space_headers: dict, seed_specs
) -> None:
    """POST /api/runs with empty name returns 422."""
    spec_ids = [str(s.id) for s in seed_specs]
    response = client.post(
        "/api/runs",
        json={"name": "", "spec_ids": spec_ids},
        headers=space_headers,
    )
    assert response.status_code == 422


def test_create_run_invalid_spec_ids_returns_400(
    client: FlaskClient, space_headers: dict
) -> None:
    """POST /api/runs with non-existent spec IDs returns 400."""
    response = client.post(
        "/api/runs",
        json={"name": "Bad Run", "spec_ids": ["00000000-0000-0000-0000-000000000000"]},
        headers=space_headers,
    )
    assert response.status_code == 400


def test_create_run_spec_already_in_another_run_returns_400(
    app, client: FlaskClient, space_headers: dict, seed_specs, seed_space
) -> None:
    """POST /api/runs with spec already assigned to another run returns 400."""
    spec_ids = [str(s.id) for s in seed_specs]

    # Create first run with both specs
    r = client.post(
        "/api/runs",
        json={"name": "First Run", "spec_ids": spec_ids},
        headers=space_headers,
    )
    assert r.status_code == 201

    # Try to create second run with the same spec
    response = client.post(
        "/api/runs",
        json={"name": "Second Run", "spec_ids": [spec_ids[0]]},
        headers=space_headers,
    )
    assert response.status_code == 400


# ---------------------------------------------------------------------------
# GET /api/runs
# ---------------------------------------------------------------------------


def test_list_runs_empty(client: FlaskClient, space_headers: dict) -> None:
    """GET /api/runs with no runs returns empty array."""
    response = client.get("/api/runs", headers=space_headers)
    assert response.status_code == 200
    assert response.get_json() == []


def test_list_runs_scoped_to_space(
    app, client: FlaskClient, auth_headers: dict, seed_user, seed_space, seed_specs
) -> None:
    """GET /api/runs returns only runs belonging to the given space."""
    spec_ids = [str(s.id) for s in seed_specs]

    # Create run in space A
    r = client.post(
        "/api/runs",
        json={"name": "Space A Run", "spec_ids": spec_ids[:1]},
        headers={**auth_headers, "X-Space-Id": str(seed_space.id)},
    )
    assert r.status_code == 201

    # Create another space and ensure run is not visible
    with app.app_context():
        space_b = Space(name="Space B")
        db.session.add(space_b)
        db.session.commit()
        space_b_id = space_b.id

    try:
        response = client.get(
            "/api/runs",
            headers={**auth_headers, "X-Space-Id": space_b_id},
        )
        assert response.status_code == 200
        assert response.get_json() == []
    finally:
        with app.app_context():
            to_delete = db.session.get(Space, space_b_id)
            if to_delete:
                db.session.delete(to_delete)
            db.session.commit()


def test_list_runs_ordered_by_created_at_desc(
    app, client: FlaskClient, space_headers: dict, seed_space, seed_user
) -> None:
    """GET /api/runs returns runs ordered most recent first."""
    with app.app_context():
        for i in range(3):
            spec = Spec(
                title=f"Spec {i}",
                content=f"Content {i}",
                owner_id=seed_user.id,
                space_id=seed_space.id,
            )
            db.session.add(spec)
            db.session.commit()
            run = Run(name=f"Run {i}", space_id=seed_space.id)
            db.session.add(run)
            db.session.commit()
            rs = RunSpec(run_id=run.id, spec_id=spec.id, position=1)
            db.session.add(rs)
            db.session.commit()
            time.sleep(0.01)

    response = client.get("/api/runs", headers=space_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert len(data) == 3
    assert data[0]["name"] == "Run 2"
    assert data[2]["name"] == "Run 0"


# ---------------------------------------------------------------------------
# GET /api/runs/<run_id>
# ---------------------------------------------------------------------------


def test_get_run_detail_with_ordered_specs(
    app, client: FlaskClient, space_headers: dict, seed_specs, seed_space
) -> None:
    """GET /api/runs/<run_id> returns full RunDetailResponse with ordered specs."""
    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "Detail Run", "spec_ids": spec_ids},
        headers=space_headers,
    )
    assert r.status_code == 201
    run_id = r.get_json()["id"]

    response = client.get(f"/api/runs/{run_id}", headers=space_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data["id"] == run_id
    assert len(data["specs"]) == 2
    assert data["specs"][0]["position"] == 1
    assert data["specs"][1]["position"] == 2
    assert data["specs"][1]["depends_on_spec_id"] == data["specs"][0]["spec_id"]


# ---------------------------------------------------------------------------
# PUT /api/runs/<run_id>
# ---------------------------------------------------------------------------


def test_update_run_name(client: FlaskClient, space_headers: dict, seed_specs) -> None:
    """PUT /api/runs/<run_id> updates the run name."""
    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "Old Name", "spec_ids": spec_ids[:1]},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]

    response = client.put(
        f"/api/runs/{run_id}",
        json={"name": "New Name"},
        headers=space_headers,
    )
    assert response.status_code == 200
    assert response.get_json()["name"] == "New Name"


def test_update_run_specs_reorders(
    app, client: FlaskClient, space_headers: dict, seed_specs
) -> None:
    """PUT /api/runs/<run_id> with reordered spec_ids updates positions."""
    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "Reorder Run", "spec_ids": spec_ids},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]

    # Reverse the spec order
    response = client.put(
        f"/api/runs/{run_id}",
        json={"spec_ids": list(reversed(spec_ids))},
        headers=space_headers,
    )
    assert response.status_code == 200
    data = response.get_json()
    assert data["specs"][0]["spec_id"] == spec_ids[1]
    assert data["specs"][1]["spec_id"] == spec_ids[0]


def test_update_running_run_returns_400(
    app, client: FlaskClient, space_headers: dict, seed_specs, seed_space
) -> None:
    """PUT /api/runs/<run_id> on a running run returns 400."""
    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "Running Run", "spec_ids": spec_ids[:1]},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]

    # Set status to running directly
    with app.app_context():
        run = db.session.get(Run, run_id)
        run.status = "running"
        db.session.commit()

    response = client.put(
        f"/api/runs/{run_id}",
        json={"name": "New Name"},
        headers=space_headers,
    )
    assert response.status_code == 400


# ---------------------------------------------------------------------------
# DELETE /api/runs/<run_id>
# ---------------------------------------------------------------------------


def test_delete_draft_run_returns_204(
    client: FlaskClient, space_headers: dict, seed_specs
) -> None:
    """DELETE /api/runs/<run_id> on a draft run returns 204."""
    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "To Delete", "spec_ids": spec_ids[:1]},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]

    response = client.delete(f"/api/runs/{run_id}", headers=space_headers)
    assert response.status_code == 204

    # Verify specs are available again
    avail = client.get("/api/runs/available-specs", headers=space_headers)
    avail_ids = [s["id"] for s in avail.get_json()]
    assert spec_ids[0] in avail_ids


def test_delete_failed_run_returns_204(
    app, client: FlaskClient, space_headers: dict, seed_specs
) -> None:
    """DELETE /api/runs/<run_id> on a failed run returns 204."""
    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "Failed Run", "spec_ids": spec_ids[:1]},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]

    with app.app_context():
        run = db.session.get(Run, run_id)
        run.status = "failed"
        db.session.commit()

    response = client.delete(f"/api/runs/{run_id}", headers=space_headers)
    assert response.status_code == 204


def test_delete_running_run_returns_400(
    app, client: FlaskClient, space_headers: dict, seed_specs
) -> None:
    """DELETE /api/runs/<run_id> on a running run returns 400."""
    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "Running Run", "spec_ids": spec_ids[:1]},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]

    with app.app_context():
        run = db.session.get(Run, run_id)
        run.status = "running"
        db.session.commit()

    response = client.delete(f"/api/runs/{run_id}", headers=space_headers)
    assert response.status_code == 400


# ---------------------------------------------------------------------------
# POST /api/runs/<run_id>/execute
# ---------------------------------------------------------------------------


def test_execute_run_transitions_to_queued(
    app, client: FlaskClient, space_headers: dict, seed_specs, seed_space
) -> None:
    """POST /api/runs/<run_id>/execute transitions a draft run to queued."""
    import unittest.mock as mock

    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "To Execute", "spec_ids": spec_ids[:1]},
        headers=space_headers,
    )
    assert r.status_code == 201
    run_id = r.get_json()["id"]

    with mock.patch("subprocess.Popen") as mock_popen:
        mock_popen.return_value = mock.MagicMock()
        response = client.post(f"/api/runs/{run_id}/execute", headers=space_headers)

    assert response.status_code == 202

    with app.app_context():
        run = db.session.get(Run, run_id)
        assert run.status in {"queued", "running"}


def test_execute_run_pipeline_command_uses_repo_root(
    app, client: FlaskClient, auth_headers: dict, seed_user, seed_specs
) -> None:
    """POST /api/runs/<run_id>/execute uses repo root (grandparent of entry point) as working dir."""
    import unittest.mock as mock
    import tempfile
    import os

    # Create a real temp directory structure so Path.resolve() works
    with tempfile.TemporaryDirectory() as tmpdir:
        solution_dir = os.path.join(tmpdir, "solutions", "my-project")
        os.makedirs(solution_dir, exist_ok=True)
        pipeline_entry_point = os.path.join(tmpdir, "architect", "main.py")

        with app.app_context():
            space = Space(
                name="Repo Root Test Space",
                solution_directory=solution_dir,
                pipeline_entry_point=pipeline_entry_point,
                selected_repository="org/repo",
                environment_activation_command="source .venv/bin/activate",
            )
            db.session.add(space)
            db.session.flush()
            user = db.session.execute(
                db.select(User).filter_by(email="test@example.com")
            ).scalar_one()
            member = SpaceMember(user_id=user.id, space_id=space.id)
            db.session.add(member)
            db.session.commit()
            space_id = space.id

        spec_ids = [str(s.id) for s in seed_specs]
        headers = {**auth_headers, "X-Space-Id": space_id}

        r = client.post(
            "/api/runs",
            json={"name": "Cmd Test Run", "spec_ids": spec_ids[:1]},
            headers=headers,
        )
        assert r.status_code == 201
        run_id = r.get_json()["id"]

        captured_cmd = {}

        def capture_popen(cmd, **kwargs):
            captured_cmd["cmd"] = cmd
            return mock.MagicMock()

        with mock.patch("subprocess.Popen", side_effect=capture_popen):
            response = client.post(f"/api/runs/{run_id}/execute", headers=headers)

        assert response.status_code == 202

        cmd = captured_cmd["cmd"]
        # repo_root is the grandparent of architect/main.py → tmpdir itself
        assert cmd.startswith(f"cd '{tmpdir}'") or cmd.startswith(f'cd "{tmpdir}"') or f"cd {shlex.quote(tmpdir)}" in cmd
        assert "python architect/main.py" in cmd
        assert "architect/.main.py" not in cmd
        assert "architect/architect/main.py" not in cmd
        # solution_dir in command should be an absolute path
        assert tmpdir in cmd

        # Cleanup
        with app.app_context():
            db.session.execute(db.delete(SpaceMember).where(SpaceMember.space_id == space_id))
            s = db.session.get(Space, space_id)
            if s:
                db.session.delete(s)
            db.session.commit()


def test_execute_run_without_solution_dir_returns_400(
    app, client: FlaskClient, auth_headers: dict, seed_user, seed_specs
) -> None:
    """POST /api/runs/<run_id>/execute without space solution_dir returns 400."""
    with app.app_context():
        space = Space(name="No Config Space")
        db.session.add(space)
        db.session.flush()
        user = db.session.execute(
            db.select(User).filter_by(email="test@example.com")
        ).scalar_one()
        member = SpaceMember(user_id=user.id, space_id=space.id)
        db.session.add(member)
        db.session.commit()
        space_id = space.id

    spec_ids = [str(s.id) for s in seed_specs]
    headers = {**auth_headers, "X-Space-Id": space_id}

    r = client.post(
        "/api/runs",
        json={"name": "No Config Run", "spec_ids": spec_ids[:1]},
        headers=headers,
    )
    assert r.status_code == 201
    run_id = r.get_json()["id"]

    response = client.post(f"/api/runs/{run_id}/execute", headers=headers)
    assert response.status_code == 400

    # Cleanup
    with app.app_context():
        db.session.execute(db.delete(SpaceMember).where(SpaceMember.space_id == space_id))
        s = db.session.get(Space, space_id)
        if s:
            db.session.delete(s)
        db.session.commit()


# ---------------------------------------------------------------------------
# GET /api/runs/available-specs
# ---------------------------------------------------------------------------


def test_available_specs_excludes_assigned_specs(
    client: FlaskClient, space_headers: dict, seed_specs
) -> None:
    """GET /api/runs/available-specs returns only unassigned specs."""
    spec_ids = [str(s.id) for s in seed_specs]

    # Initially all specs should be available
    r = client.get("/api/runs/available-specs", headers=space_headers)
    assert r.status_code == 200
    available_ids = [s["id"] for s in r.get_json()]
    assert spec_ids[0] in available_ids
    assert spec_ids[1] in available_ids

    # Create run with first spec
    client.post(
        "/api/runs",
        json={"name": "Assigned Run", "spec_ids": [spec_ids[0]]},
        headers=space_headers,
    )

    # After assignment, first spec should not be available
    r2 = client.get("/api/runs/available-specs", headers=space_headers)
    available_ids_after = [s["id"] for s in r2.get_json()]
    assert spec_ids[0] not in available_ids_after
    assert spec_ids[1] in available_ids_after
