"""Business logic for run CRUD operations."""

from __future__ import annotations

import logging
from datetime import UTC, datetime

from src.core.errors import ResourceNotFoundError, ValidationDomainError
from src.repositories import run_repository, spec_repository
from src.schemas.run import (
    CreateRunRequest,
    RunDetailResponse,
    RunListItemResponse,
    RunSpecResponse,
    UpdateRunRequest,
)

logger = logging.getLogger(__name__)

_EDITABLE_STATUSES = {"draft", "failed"}


def _build_run_detail(run: object) -> RunDetailResponse:
    """Build a RunDetailResponse from a Run ORM model."""
    specs = []
    run_specs = sorted(run.specs, key=lambda rs: rs.position)  # type: ignore[attr-defined]

    for idx, rs in enumerate(run_specs):
        depends_on_spec_id = None
        depends_on_spec_title = None
        if idx > 0:
            prev = run_specs[idx - 1]
            depends_on_spec_id = prev.spec_id
            depends_on_spec_title = prev.spec.title if prev.spec else None

        specs.append(
            RunSpecResponse(
                spec_id=rs.spec_id,
                spec_title=rs.spec.title if rs.spec else "",
                position=rs.position,
                depends_on_spec_id=depends_on_spec_id,
                depends_on_spec_title=depends_on_spec_title,
                status=None,
            )
        )

    return RunDetailResponse(
        id=run.id,  # type: ignore[attr-defined]
        name=run.name,  # type: ignore[attr-defined]
        status=run.status,  # type: ignore[attr-defined]
        spec_count=len(run_specs),
        created_at=run.created_at.isoformat(),  # type: ignore[attr-defined]
        started_at=run.started_at.isoformat() if run.started_at else None,  # type: ignore[attr-defined]
        completed_at=run.completed_at.isoformat() if run.completed_at else None,  # type: ignore[attr-defined]
        specs=specs,
    )


def create_run(owner_id: str, data: CreateRunRequest, space_id: str) -> RunDetailResponse:
    """Create a new run, assign specs, and return the full detail response."""
    if not data.name.strip():
        raise ValidationDomainError("Run name must not be empty")

    # Validate all spec IDs exist
    for spec_id in data.spec_ids:
        spec = spec_repository.find_by_id(spec_id)
        if spec is None:
            raise ValidationDomainError(
                f"Spec {spec_id} not found",
                details={"spec_id": spec_id},
            )

    # Validate spec exclusivity — no spec already assigned to another run
    for spec_id in data.spec_ids:
        assignment = run_repository.find_spec_run_assignment(spec_id)
        if assignment is not None:
            raise ValidationDomainError(
                f"Spec {spec_id} is already assigned to another run",
                details={"spec_id": spec_id},
            )

    run = run_repository.create_run(name=data.name, space_id=space_id)
    run_repository.set_run_specs(run.id, data.spec_ids)

    # Reload run to get relationship data
    run = run_repository.find_by_id(run.id)

    logger.info(
        "action=create resource=run resource_id=%s actor_id=%s timestamp=%s",
        run.id,
        owner_id,
        datetime.now(UTC).isoformat(),
    )

    return _build_run_detail(run)


def list_runs(space_id: str, cursor: str | None, limit: int) -> list[RunListItemResponse]:
    """Return a paginated list of runs for the given space."""
    runs = run_repository.list_by_space(space_id, cursor=cursor, limit=limit)

    return [
        RunListItemResponse(
            id=run.id,
            name=run.name,
            status=run.status,
            spec_count=len([rs for rs in run.specs if rs.deleted_at is None]),
            created_at=run.created_at.isoformat(),
            started_at=run.started_at.isoformat() if run.started_at else None,
            completed_at=run.completed_at.isoformat() if run.completed_at else None,
        )
        for run in runs
    ]


def get_run(run_id: str) -> RunDetailResponse:
    """Fetch a run by ID and return its full detail response."""
    run = run_repository.find_by_id(run_id)
    if run is None:
        raise ResourceNotFoundError(f"Run {run_id} not found")

    return _build_run_detail(run)


def update_run(run_id: str, data: UpdateRunRequest) -> RunDetailResponse:
    """Update a run's name and/or specs. Only draft/failed runs can be edited."""
    run = run_repository.find_by_id(run_id)
    if run is None:
        raise ResourceNotFoundError(f"Run {run_id} not found")

    if run.status not in _EDITABLE_STATUSES:
        raise ValidationDomainError(
            f"Run cannot be edited in status '{run.status}'."
            " Only draft or failed runs can be edited."
        )

    kwargs: dict = {}
    if data.name is not None:
        kwargs["name"] = data.name

    if kwargs:
        run_repository.update_run(run_id, **kwargs)

    if data.spec_ids is not None:
        # Validate spec exclusivity for new specs not already in this run
        existing_spec_ids = {rs.spec_id for rs in run.specs if rs.deleted_at is None}
        for spec_id in data.spec_ids:
            if spec_id not in existing_spec_ids:
                assignment = run_repository.find_spec_run_assignment(spec_id)
                if assignment is not None and assignment.run_id != run_id:
                    raise ValidationDomainError(
                        f"Spec {spec_id} is already assigned to another run",
                        details={"spec_id": spec_id},
                    )
        run_repository.set_run_specs(run_id, data.spec_ids)

    logger.info(
        "action=update resource=run resource_id=%s actor_id=unknown timestamp=%s",
        run_id,
        datetime.now(UTC).isoformat(),
    )

    updated_run = run_repository.find_by_id(run_id)
    return _build_run_detail(updated_run)


def delete_run(run_id: str) -> None:
    """Soft-delete a run. Only draft/failed runs can be deleted."""
    run = run_repository.find_by_id(run_id)
    if run is None:
        raise ResourceNotFoundError(f"Run {run_id} not found")

    if run.status not in _EDITABLE_STATUSES:
        raise ValidationDomainError(
            f"Run cannot be deleted in status '{run.status}'."
            " Only draft or failed runs can be deleted."
        )

    run_repository.soft_delete_run(run_id)

    logger.info(
        "action=delete resource=run resource_id=%s actor_id=unknown timestamp=%s",
        run_id,
        datetime.now(UTC).isoformat(),
    )


def list_available_specs(space_id: str) -> list[dict]:
    """Return specs in the space that are not assigned to any active run."""
    from src.core.database import db
    from src.models.spec import Spec

    all_specs = (
        db.session.query(Spec)
        .filter(
            Spec.space_id == space_id,
            Spec.deleted_at.is_(None),
        )
        .order_by(Spec.created_at.desc())
        .all()
    )

    result = []
    for spec in all_specs:
        assignment = run_repository.find_spec_run_assignment(spec.id)
        if assignment is None:
            result.append({"id": spec.id, "title": spec.title})

    return result
