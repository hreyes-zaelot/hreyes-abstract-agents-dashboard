"""Handles run execution lifecycle — dual-mode dispatch (ECS/subprocess), file writing, pipeline invocation, progress tracking."""

from __future__ import annotations

import json
import logging
import re
import shlex
import subprocess
from datetime import UTC, datetime
from pathlib import Path

import requests
from flask import current_app
from flask_jwt_extended import get_jwt_identity

from src.core.errors import BadRequestError, ResourceNotFoundError
from src.models.space import Space
from src.repositories import run_repository, spec_repository
from src.schemas.run import RunLogResponse, RunProgressResponse

logger = logging.getLogger(__name__)


def _get_space(run_id: str) -> Space:
    """Fetch the space associated with a run."""
    from src.core.database import db

    run = run_repository.find_by_id(run_id)
    if run is None:
        raise ResourceNotFoundError(f"Run {run_id} not found")

    space = db.session.query(Space).filter(Space.id == run.space_id).first()
    if space is None:
        raise ResourceNotFoundError(f"Space for run {run_id} not found")

    return space


def _safe_branch_name(title: str) -> str:
    """Convert a spec title to a safe branch name segment."""
    safe = re.sub(r"[^a-zA-Z0-9-]", "-", title.lower())
    safe = re.sub(r"-+", "-", safe).strip("-")
    return safe[:50]


def _fetch_github_access_token() -> str:
    """Get current user's GitHub access token; returns empty string if unavailable."""
    from src.core.database import db
    from src.models.user import User

    try:
        user_id = get_jwt_identity()
        user = db.session.query(User).filter(User.id == user_id).first()
        if user and user.github_access_token:
            return user.github_access_token
    except Exception:  # noqa: BLE001
        pass

    return ""


def execute_run(run_id: str) -> None:
    """Validate and kick off execution of a run."""
    run = run_repository.find_by_id(run_id)
    if run is None:
        raise ResourceNotFoundError(f"Run {run_id} not found")

    if run.status not in {"draft", "failed"}:
        raise BadRequestError(
            f"Run cannot be executed in status '{run.status}'."
            " Only draft or failed runs can be executed."
        )

    from src.core.database import db

    space = db.session.query(Space).filter(Space.id == run.space_id).first()
    if space is None:
        raise ResourceNotFoundError(f"Space for run {run_id} not found")

    # Validate required space configuration
    missing = []
    if not space.solution_directory:
        missing.append("solution_dir")
    if not space.pipeline_entry_point:
        missing.append("pipeline_entry_point")
    if not space.selected_repository:
        missing.append("selected_repository")

    if missing:
        raise BadRequestError(
            f"Space is missing required configuration: {', '.join(missing)}"
        )

    config = current_app.config.get("APP_CONFIG")
    task_runner_url = config.task_runner_url if config else ""

    if task_runner_url:
        # ECS mode: dispatch run via Lambda API Gateway
        run_specs = run_repository.get_run_specs(run_id)
        spec_ids = ",".join(rs.spec_id for rs in run_specs)
        access_token = _fetch_github_access_token()

        s3_bucket_name = config.s3_bucket_name if config else ""
        spec_files = json.dumps(
            [
                f"s3://{s3_bucket_name}/specs/{run.space_id}/{rs.spec_id}.spec"
                for rs in run_specs
            ]
        )

        payload: dict[str, str] = {
            "GIT_REPO": space.selected_repository,
            "GITHUB_TOKEN": access_token,
            "spec_ids": spec_ids,
            "SPEC_FILES": spec_files,
        }

        try:
            response = requests.post(f"{task_runner_url}/run", json=payload, timeout=30)
            response.raise_for_status()
        except (
            requests.exceptions.HTTPError,
            requests.exceptions.Timeout,
            requests.exceptions.ConnectionError,
        ) as err:
            run_repository.update_run(run_id, status="failed")
            raise BadRequestError(f"Failed to launch ECS task: {err}") from err

        run_repository.update_run(run_id, status="queued")
        logger.info(
            "action=execute resource=run resource_id=%s actor_id=unknown timestamp=%s mode=ecs",
            run_id,
            datetime.now(UTC).isoformat(),
        )
    else:
        # Subprocess mode: local execution
        # Transition to queued
        run_repository.update_run(run_id, status="queued")

        # Fetch run specs in order
        run_specs = run_repository.get_run_specs(run_id)
        # Resolve to absolute path immediately so all downstream paths are consistent
        abs_solution_dir = str(Path(space.solution_directory).resolve())
        specs_dir = Path(abs_solution_dir) / "specs"
        specs_dir.mkdir(parents=True, exist_ok=True)

        # Write .spec files for each spec
        for idx, rs in enumerate(run_specs):
            spec = spec_repository.find_by_id(rs.spec_id)
            if spec is None:
                continue

            # Determine depends_on for this spec
            if idx == 0:
                depends_on = run.depends_on_spec_id  # None if main branch
            else:
                depends_on = run_specs[idx - 1].spec_id

            # Build YAML frontmatter
            frontmatter_lines = [
                "---",
                f"id: {spec.id}",
                f"title: {spec.title}",
            ]
            if depends_on is not None:
                frontmatter_lines.append(f"depends_on: {depends_on}")

            if spec.figma:
                frontmatter_lines.append("figma:")
                figma_list = spec.figma if isinstance(spec.figma, list) else []
                for fig in figma_list:
                    name = fig.get("name", "") if isinstance(fig, dict) else ""
                    url = fig.get("url", "") if isinstance(fig, dict) else ""
                    frontmatter_lines.append(f"  - name: {name}")
                    frontmatter_lines.append(f"    url: {url}")

            frontmatter_lines.append("---")
            spec_content = "\n".join(frontmatter_lines) + "\n\n" + spec.content

            spec_file = specs_dir / f"{spec.id}.spec"
            spec_file.write_text(spec_content, encoding="utf-8")

        # Build pipeline command
        spec_ids_param = ",".join(rs.spec_id for rs in run_specs)
        pipeline_entry = space.pipeline_entry_point
        repo_root = pipeline_entry
        env_cmd = space.environment_activation_command or "true"
        debug_log = str(Path(abs_solution_dir) / ".architect" / "debug.log")

        # Ensure .architect directory exists for the log file
        debug_log_dir = Path(abs_solution_dir) / ".architect"
        debug_log_dir.mkdir(parents=True, exist_ok=True)

        cmd = (
            f"cd {shlex.quote(repo_root)} && {env_cmd} && "
            f"python architect/main.py {shlex.quote(abs_solution_dir)} --auto --spec-id={spec_ids_param} "
            f"2>&1 | tee {shlex.quote(debug_log)}"
        )

        # Spawn non-blocking subprocess — command already pipes output to debug.log via tee
        subprocess.Popen(
            cmd,
            shell=True,
            executable="/bin/bash",
        )

        # Transition to running
        run_repository.update_run(
            run_id,
            status="running",
            started_at=datetime.now(UTC).replace(tzinfo=None),
        )

        logger.info(
            "action=execute resource=run resource_id=%s actor_id=unknown timestamp=%s mode=subprocess",
            run_id,
            datetime.now(UTC).isoformat(),
        )


def get_run_progress(run_id: str) -> RunProgressResponse:
    """Get per-spec progress for a run using branch-based detection."""
    import json

    from src.services import github_service

    run = run_repository.find_by_id(run_id)
    if run is None:
        raise ResourceNotFoundError(f"Run {run_id} not found")

    run_specs = run_repository.get_run_specs(run_id)
    static_specs = [{"spec_id": rs.spec_id, "status": None} for rs in run_specs]

    if run.status != "running":
        if run.status == "completed":
            static_specs = [{"spec_id": rs.spec_id, "status": "completed"} for rs in run_specs]
        return RunProgressResponse(run_status=run.status, specs=static_specs)

    # For running runs, use GitHub branch-based detection
    from src.core.database import db
    from src.models.space import SpaceMember
    from src.models.user import User

    space = db.session.query(Space).filter(Space.id == run.space_id).first()
    if space is None or not space.solution_directory or not space.selected_repository:
        return RunProgressResponse(run_status=run.status, specs=static_specs)

    # Get access token from first space member
    member = db.session.query(SpaceMember).filter(SpaceMember.space_id == space.id).first()
    access_token: str | None = None
    if member:
        user = db.session.query(User).filter(User.id == member.user_id).first()
        if user:
            access_token = user.github_access_token

    if not access_token:
        return RunProgressResponse(run_status=run.status, specs=static_specs)

    repo_full_name = space.selected_repository
    solution_dir = space.solution_directory

    # Iterate specs in REVERSE order to find the active spec (highest position with a branch)
    active_spec_idx: int | None = None
    for i in range(len(run_specs) - 1, -1, -1):
        rs = run_specs[i]
        spec_obj = spec_repository.find_by_id(rs.spec_id)
        if spec_obj is None:
            continue
        safe_name = _safe_branch_name(spec_obj.title)
        branch_name = f"spec/{spec_obj.id}_{safe_name}"
        try:
            if github_service.branch_exists(repo_full_name, branch_name, access_token):
                active_spec_idx = i
                break
        except Exception:  # noqa: BLE001
            logger.warning("Failed to check branch existence for spec %s", spec_obj.id)

    if active_spec_idx is None:
        # No branches found — all specs are pending
        return RunProgressResponse(run_status=run.status, specs=static_specs)

    # Check pipeline_state.json for the active spec
    active_spec_id = run_specs[active_spec_idx].spec_id
    pipeline_state_path = Path(solution_dir) / ".architect" / "pipeline_state.json"
    pipeline_state: dict = {}
    if pipeline_state_path.exists():
        try:
            pipeline_state = json.loads(pipeline_state_path.read_text(encoding="utf-8"))
        except Exception:  # noqa: BLE001
            pipeline_state = {}

    state_status = pipeline_state.get("status", "")

    # Check for failure
    if state_status == "failed":
        run_repository.update_run(
            run_id,
            status="failed",
            completed_at=datetime.now(UTC).replace(tzinfo=None),
        )
        computed_specs = []
        for i, rs in enumerate(run_specs):
            if i < active_spec_idx:
                computed_specs.append({"spec_id": rs.spec_id, "status": "completed"})
            elif i == active_spec_idx:
                computed_specs.append({"spec_id": rs.spec_id, "status": "failed"})
            else:
                computed_specs.append({"spec_id": rs.spec_id, "status": "pending"})
        return RunProgressResponse(run_status="failed", specs=computed_specs)

    # Check for completion (active is last spec and final_report exists)
    final_report_path = Path(solution_dir) / ".architect" / "final_report_result.json"
    is_last_spec = active_spec_idx == len(run_specs) - 1
    if is_last_spec and (final_report_path.exists() or state_status == "completed"):
        run_repository.update_run(
            run_id,
            status="completed",
            completed_at=datetime.now(UTC).replace(tzinfo=None),
        )
        completed_specs = [{"spec_id": rs.spec_id, "status": "completed"} for rs in run_specs]
        return RunProgressResponse(run_status="completed", specs=completed_specs)

    # Compute per-spec statuses
    computed_specs = []
    for i, rs in enumerate(run_specs):
        if i < active_spec_idx:
            computed_specs.append({"spec_id": rs.spec_id, "status": "completed"})
        elif i == active_spec_idx:
            computed_specs.append({"spec_id": rs.spec_id, "status": "active"})
        else:
            computed_specs.append({"spec_id": rs.spec_id, "status": "pending"})

    return RunProgressResponse(run_status=run.status, specs=computed_specs)


def get_run_log(run_id: str) -> RunLogResponse:
    """Get pipeline debug log content for a run."""
    run = run_repository.find_by_id(run_id)
    if run is None:
        raise ResourceNotFoundError(f"Run {run_id} not found")

    from src.core.database import db

    space = db.session.query(Space).filter(Space.id == run.space_id).first()
    if space is None or not space.solution_directory:
        return RunLogResponse(
            content="",
            is_complete=run.status in {"completed", "failed"},
        )

    debug_log_path = Path(space.solution_directory) / ".architect" / "debug.log"

    content = ""
    if debug_log_path.exists():
        try:
            content = debug_log_path.read_text(encoding="utf-8")
        except Exception:
            content = ""

    is_complete = run.status in {"completed", "failed"}

    return RunLogResponse(content=content, is_complete=is_complete)
