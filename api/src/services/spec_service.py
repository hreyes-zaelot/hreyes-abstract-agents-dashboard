"""Business logic for spec CRUD operations."""

from __future__ import annotations

import logging
from datetime import UTC, datetime
from pathlib import Path

from src.core.config import load_config
from src.core.errors import ResourceNotFoundError
from src.repositories import spec_repository
from src.schemas.spec import (
    CreateSpecRequest,
    SpecDetailResponse,
    SpecListItemResponse,
)

logger = logging.getLogger(__name__)


def create_spec(owner_id: str, data: CreateSpecRequest) -> SpecDetailResponse:
    """Create a new spec and return its full detail response.

    Emits an audit log entry after successful creation.
    Pipeline-derived fields default to None/0/0.0/[] until the pipeline spec
    is implemented.
    """
    spec = spec_repository.create_spec(
        title=data.title,
        content=data.content,
        owner_id=owner_id,
        figma=data.figma,
        sort=data.sort,
        depends_on=data.depends_on,
    )

    logger.info(
        "action=create resource=spec resource_id=%s actor_id=%s timestamp=%s",
        spec.id,
        owner_id,
        datetime.now(UTC).isoformat(),
    )

    config = load_config()
    spec_dir = Path(config.specs_output_dir) / f"sp-{spec.id}"
    try:
        spec_dir.mkdir(parents=True, exist_ok=True)
        spec_file = spec_dir / f"sp-{spec.id}.md"
        spec_file.write_text(data.content)
        logger.info(
            "action=write_spec_file spec_id=%s status=success",
            spec.id,
        )
    except Exception as e:
        logger.error(
            "action=write_spec_file spec_id=%s error=%s",
            spec.id,
            str(e),
        )

    return SpecDetailResponse(
        id=spec.id,
        title=spec.title,
        content=spec.content,
        pipeline_status=None,
        iteration_count=0,
        inner_steps_count=0,
        cost=0.0,
        created_at=spec.created_at.isoformat(),
        owner_id=spec.owner_id,
        figma=spec.figma,
        sort=spec.sort,
        depends_on=spec.depends_on,
        inner_steps=[],
    )


def get_spec(spec_id: str, owner_id: str) -> SpecDetailResponse:
    """Fetch a spec by ID and return its full detail response.

    Raises ResourceNotFoundError if the spec does not exist or is soft-deleted.
    """
    spec = spec_repository.find_by_id(spec_id)
    if spec is None:
        raise ResourceNotFoundError(f"Spec {spec_id} not found")

    return SpecDetailResponse(
        id=spec.id,
        title=spec.title,
        content=spec.content,
        pipeline_status=None,
        iteration_count=0,
        inner_steps_count=0,
        cost=0.0,
        created_at=spec.created_at.isoformat(),
        owner_id=spec.owner_id,
        figma=spec.figma,
        sort=spec.sort,
        depends_on=spec.depends_on,
        inner_steps=[],
    )


def list_specs(
    owner_id: str,
    cursor: str | None,
    limit: int,
) -> list[SpecListItemResponse]:
    """Return a paginated list of specs for the given owner.

    Delegates to repository with cursor-based pagination.
    Pipeline-derived fields default to 0/None until the pipeline spec is implemented.
    """
    specs = spec_repository.list_by_owner(owner_id, cursor=cursor, limit=limit)

    return [
        SpecListItemResponse(
            id=spec.id,
            title=spec.title,
            pipeline_status=None,
            iteration_count=0,
            inner_steps_count=0,
            cost=0.0,
            created_at=spec.created_at.isoformat(),
            owner_id=spec.owner_id,
        )
        for spec in specs
    ]
