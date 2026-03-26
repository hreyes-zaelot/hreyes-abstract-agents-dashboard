"""Handles run execution lifecycle — file writing, pipeline invocation, progress tracking."""

from __future__ import annotations

import logging
import re
import shlex
import subprocess
from datetime import UTC, datetime
from pathlib import Path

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

        depends_on: str | None = None
        if idx > 0:
            depends_on = run_specs[idx - 1].spec_id

        # Build YAML frontmatter
        frontmatter_lines = [
            "---",
            f"id: {spec.id}",
            f"title: {spec.title}",
            f"depends_on: {depends_on if depends_on else 'null'}",
        ]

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
    # repo_root is the grandparent of the entry point file
    # e.g. if entry_point=/repo/architect/main.py, repo_root=/repo
    repo_root = str(Path(pipeline_entry).parent.parent)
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
        "action=execute resource=run resource_id=%s actor_id=unknown timestamp=%s",
        run_id,
        datetime.now(UTC).isoformat(),
    )


def get_run_progress(run_id: str) -> RunProgressResponse:
    """Get per-spec progress for a run."""
    import json

    run = run_repository.find_by_id(run_id)
    if run is None:
        raise ResourceNotFoundError(f"Run {run_id} not found")

    run_specs = run_repository.get_run_specs(run_id)
    static_specs = [{"spec_id": rs.spec_id, "status": None} for rs in run_specs]

    if run.status != "running":
        # For non-running runs, return static statuses
        if run.status == "completed":
            static_specs = [{"spec_id": rs.spec_id, "status": "completed"} for rs in run_specs]
        elif run.status == "failed":
            # Cannot determine which spec failed without checking; return all as None
            pass
        return RunProgressResponse(run_status=run.status, specs=static_specs)

    # For running runs, check pipeline state
    from src.core.database import db

    space = db.session.query(Space).filter(Space.id == run.space_id).first()
    if space is None or not space.solution_directory:
        return RunProgressResponse(run_status=run.status, specs=static_specs)

    solution_dir = space.solution_directory
    pipeline_state_path = Path(solution_dir) / ".architect" / "pipeline_state.json"

    # Determine active spec by checking branches (simplified — use pipeline_state.json)
    active_spec_id: str | None = None
    pipeline_state: dict = {}

    if pipeline_state_path.exists():
        try:
            pipeline_state = json.loads(pipeline_state_path.read_text(encoding="utf-8"))
        except Exception:
            pipeline_state = {}

    state_status = pipeline_state.get("status", "")
    active_spec_id = pipeline_state.get("spec_id")

    # Check if pipeline failed
    if state_status == "failed":
        run_repository.update_run(run_id, status="failed")
        return RunProgressResponse(run_status="failed", specs=static_specs)

    # Check if all specs are completed: must be on the last spec AND final report exists
    final_report_path = Path(solution_dir) / ".architect" / "final_report_result.json"
    if run_specs:
        last_spec = run_specs[-1]
        if active_spec_id == last_spec.spec_id and final_report_path.exists():
            run_repository.update_run(
                run_id,
                status="completed",
                completed_at=datetime.now(UTC).replace(tzinfo=None),
            )
            completed_specs = [
                {"spec_id": rs.spec_id, "status": "completed"} for rs in run_specs
            ]
            return RunProgressResponse(run_status="completed", specs=completed_specs)

    # Compute per-spec statuses based on active spec
    computed_specs = []
    found_active = False
    for rs in run_specs:
        if active_spec_id and rs.spec_id == active_spec_id:
            computed_specs.append({"spec_id": rs.spec_id, "status": "active"})
            found_active = True
        elif not found_active:
            computed_specs.append({"spec_id": rs.spec_id, "status": "completed"})
        else:
            computed_specs.append({"spec_id": rs.spec_id, "status": "pending"})

    return RunProgressResponse(
        run_status=run.status,
        specs=computed_specs if computed_specs else static_specs,
    )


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
