"""Data access layer for Run and RunSpec models."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import cast

from src.core.database import db
from src.core.errors import ResourceNotFoundError
from src.models.run import Run
from src.models.run_spec import RunSpec
from src.models.spec import Spec


def create_run(name: str, space_id: str, depends_on_spec_id: str | None = None) -> Run:
    """Create and persist a new run record with status 'draft'."""
    run = Run(name=name, space_id=space_id, depends_on_spec_id=depends_on_spec_id)
    db.session.add(run)
    db.session.commit()
    return run


def find_by_id(run_id: str) -> Run | None:
    """Find an active run by ID. Filters soft-deleted records."""
    return cast(
        Run | None,
        db.session.query(Run)
        .filter(Run.id == run_id, Run.deleted_at.is_(None))
        .first(),
    )


def list_by_space(
    space_id: str,
    cursor: str | None = None,
    limit: int = 20,
) -> list[Run]:
    """Return runs in the given space, ordered by created_at DESC."""
    query = db.session.query(Run).filter(
        Run.space_id == space_id,
        Run.deleted_at.is_(None),
    )

    if cursor is not None:
        cursor_dt = datetime.fromisoformat(cursor)
        query = query.filter(Run.created_at < cursor_dt)

    return cast(
        list[Run],
        query.order_by(Run.created_at.desc()).limit(limit).all(),
    )


def update_run(run_id: str, **kwargs: object) -> Run:
    """Update fields on a run and return the updated instance."""
    run = find_by_id(run_id)
    if run is None:
        raise ResourceNotFoundError(f"Run {run_id} not found")

    for key, value in kwargs.items():
        setattr(run, key, value)

    db.session.commit()
    return run


def soft_delete_run(run_id: str) -> None:
    """Soft-delete a run and all its associated RunSpec records."""
    now = datetime.now(UTC).replace(tzinfo=None)

    run = find_by_id(run_id)
    if run is None:
        return

    run.deleted_at = now

    # Also soft-delete all associated RunSpec records
    db.session.query(RunSpec).filter(
        RunSpec.run_id == run_id,
        RunSpec.deleted_at.is_(None),
    ).update({"deleted_at": now})

    db.session.commit()


def set_run_specs(run_id: str, spec_ids: list[str]) -> list[RunSpec]:
    """Hard-delete existing RunSpec rows and create new ones with 1-based positions."""
    # Hard-delete existing join records (they are not domain entities)
    db.session.query(RunSpec).filter(RunSpec.run_id == run_id).delete()

    new_specs = []
    for position, spec_id in enumerate(spec_ids, start=1):
        rs = RunSpec(run_id=run_id, spec_id=spec_id, position=position)
        db.session.add(rs)
        new_specs.append(rs)

    db.session.commit()
    return new_specs


def get_run_specs(run_id: str) -> list[RunSpec]:
    """Return active RunSpec records for the given run, ordered by position ASC."""
    return cast(
        list[RunSpec],
        db.session.query(RunSpec)
        .filter(RunSpec.run_id == run_id, RunSpec.deleted_at.is_(None))
        .order_by(RunSpec.position.asc())
        .all(),
    )


def find_spec_run_assignment(spec_id: str) -> RunSpec | None:
    """Check if a spec is assigned to any active (non-deleted) run."""
    return cast(
        RunSpec | None,
        db.session.query(RunSpec)
        .join(Run, RunSpec.run_id == Run.id)
        .filter(
            RunSpec.spec_id == spec_id,
            RunSpec.deleted_at.is_(None),
            Run.deleted_at.is_(None),
        )
        .first(),
    )


def list_completed_run_specs(space_id: str) -> list[tuple]:
    """Return (spec_id, spec_title, run_name) tuples for specs in completed runs."""
    return cast(
        list[tuple],
        db.session.query(Spec.id, Spec.title, Run.name)
        .join(RunSpec, RunSpec.spec_id == Spec.id)
        .join(Run, Run.id == RunSpec.run_id)
        .filter(
            Run.status == "completed",
            Run.deleted_at.is_(None),
            Run.space_id == space_id,
            RunSpec.deleted_at.is_(None),
        )
        .order_by(Run.name.asc(), RunSpec.position.asc())
        .all(),
    )
