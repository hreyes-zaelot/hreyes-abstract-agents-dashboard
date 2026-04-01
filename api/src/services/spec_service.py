"""Business logic for spec CRUD operations."""

from __future__ import annotations

import json
import logging
import re
from datetime import UTC, datetime
from pathlib import Path

from src.core.config import load_config
from src.core.errors import BadRequestError, ResourceNotFoundError
from src.repositories import run_repository, spec_repository
from src.services import s3_service
from src.schemas.spec import (
    CreateSpecRequest,
    FolderSpecResponse,
    SpecDetailResponse,
    SpecListItemResponse,
    UpdateSpecRequest,
)

logger = logging.getLogger(__name__)


def _compute_is_editable(spec_id: str) -> bool:
    """Return True when the spec is editable (no run or draft run only)."""
    run_spec = run_repository.find_spec_run_assignment(spec_id)
    if run_spec is None:
        return True
    return run_spec.run.status == "draft"


def create_spec(
    owner_id: str,
    data: CreateSpecRequest,
    space_id: str | None = None,
) -> SpecDetailResponse:
    """Create a new spec DB record and return its full detail response.

    Does NOT write any .spec file to disk — file creation is deferred to Run execution time.
    Emits an audit log entry after successful creation.
    Pipeline-derived fields default to None/0/0.0 until a pipeline run exists.
    """
    figma_data = [f.model_dump() for f in data.figma] if data.figma else None

    spec = spec_repository.create_spec(
        title=data.title,
        content=data.content,
        owner_id=owner_id,
        figma=figma_data,
        sort=data.sort,
        depends_on=None,
        branch_name=data.branch_name,
        space_id=space_id,
    )

    logger.info(
        "action=create resource=spec resource_id=%s actor_id=%s timestamp=%s",
        spec.id,
        owner_id,
        datetime.now(UTC).isoformat(),
    )

    s3_service.upload_spec(space_id, spec.id, data.content)

    return SpecDetailResponse(
        id=spec.id,
        title=spec.title,
        content=spec.content,
        branch_name=spec.branch_name,
        pipeline_status=None,
        iteration_count=0,
        inner_steps_count=0,
        cost=0.0,
        created_at=spec.created_at.isoformat(),
        owner_id=spec.owner_id,
        space_id=spec.space_id,
        figma=spec.figma,
        sort=spec.sort,
        depends_on=spec.depends_on,
        is_editable=True,
    )


def update_spec(
    spec_id: str,
    owner_id: str,
    data: UpdateSpecRequest,
    space_id: str | None = None,
) -> SpecDetailResponse:
    """Update an existing spec after checking editability.

    Raises ResourceNotFoundError if the spec does not exist.
    Raises BadRequestError if the spec is assigned to a non-draft run.
    """
    spec = spec_repository.find_by_id(spec_id)
    if spec is None:
        raise ResourceNotFoundError(f"Spec {spec_id} not found")

    run_spec = run_repository.find_spec_run_assignment(spec_id)
    if run_spec is not None and run_spec.run.status != "draft":
        raise BadRequestError("Spec cannot be edited while assigned to a non-draft run")

    kwargs: dict = {}
    if data.title is not None:
        kwargs["title"] = data.title
    if data.content is not None:
        kwargs["content"] = data.content
    if data.figma is not None:
        kwargs["figma"] = [f.model_dump() for f in data.figma]
    if data.sort is not None:
        kwargs["sort"] = data.sort
    if data.branch_name is not None:
        kwargs["branch_name"] = data.branch_name

    updated = spec_repository.update_spec(spec_id, **kwargs)

    logger.info(
        "action=update resource=spec resource_id=%s actor_id=%s timestamp=%s",
        updated.id,
        owner_id,
        datetime.now(UTC).isoformat(),
    )

    s3_service.upload_spec(updated.space_id, updated.id, updated.content)

    is_editable = _compute_is_editable(spec_id)

    return SpecDetailResponse(
        id=updated.id,
        title=updated.title,
        content=updated.content,
        branch_name=updated.branch_name,
        pipeline_status=None,
        iteration_count=0,
        inner_steps_count=0,
        cost=0.0,
        created_at=updated.created_at.isoformat(),
        owner_id=updated.owner_id,
        space_id=updated.space_id,
        figma=updated.figma,
        sort=updated.sort,
        depends_on=updated.depends_on,
        is_editable=is_editable,
    )


def get_spec(spec_id: str, owner_id: str) -> SpecDetailResponse:
    """Fetch a spec by ID and return its full detail response.

    Raises ResourceNotFoundError if the spec does not exist or is soft-deleted.
    """
    spec = spec_repository.find_by_id(spec_id)
    if spec is None:
        raise ResourceNotFoundError(f"Spec {spec_id} not found")

    is_editable = _compute_is_editable(spec_id)

    return SpecDetailResponse(
        id=spec.id,
        title=spec.title,
        content=spec.content,
        branch_name=spec.branch_name,
        pipeline_status=None,
        iteration_count=0,
        inner_steps_count=0,
        cost=0.0,
        created_at=spec.created_at.isoformat(),
        owner_id=spec.owner_id,
        space_id=spec.space_id,
        figma=spec.figma,
        sort=spec.sort,
        depends_on=spec.depends_on,
        is_editable=is_editable,
    )


def list_specs(
    owner_id: str,
    cursor: str | None,
    limit: int,
    space_id: str | None = None,
) -> list[SpecListItemResponse]:
    """Return a paginated list of specs for the given owner.

    Delegates to repository with cursor-based pagination.
    Pipeline-derived fields default to 0/None until the pipeline spec is implemented.
    """
    specs = spec_repository.list_by_owner(
        owner_id, cursor=cursor, limit=limit, space_id=space_id
    )

    return [
        SpecListItemResponse(
            id=spec.id,
            title=spec.title,
            branch_name=spec.branch_name,
            pipeline_status=None,
            iteration_count=0,
            inner_steps_count=0,
            cost=0.0,
            created_at=spec.created_at.isoformat(),
            owner_id=spec.owner_id,
            space_id=spec.space_id,
        )
        for spec in specs
    ]


def list_folder_specs() -> list[FolderSpecResponse]:
    """Read .spec files from the folder directory and return parsed specs."""
    config = load_config()
    folder_path = Path(config.specs_folder_dir)
    results: list[FolderSpecResponse] = []

    try:
        spec_files = list(folder_path.glob("*.spec"))
    except Exception:
        return []

    for spec_file in spec_files:
        try:
            content = spec_file.read_text(encoding="utf-8")
            frontmatter, body = _parse_frontmatter(content)

            spec_id = frontmatter.get("id")
            if not spec_id:
                continue

            # Title resolution: frontmatter > first H1 > filename without .spec
            title = frontmatter.get("title")
            if not title:
                h1_match = re.search(r"^#\s+(.+)$", body, re.MULTILINE)
                if h1_match:
                    title = h1_match.group(1).strip()
                else:
                    title = spec_file.stem

            sort_val = frontmatter.get("sort")
            sort_int: int | None = int(sort_val) if sort_val is not None else None

            results.append(
                FolderSpecResponse(id=str(spec_id), title=str(title), sort=sort_int)
            )
        except Exception:
            continue

    return results


def list_completed_specs() -> list[str]:
    """Read completed spec IDs from the completed_specs.json index file."""
    config = load_config()
    completed_path = Path(config.completed_specs_path)

    try:
        content = completed_path.read_text(encoding="utf-8")
        data = json.loads(content)
        if isinstance(data, list):
            return [str(item) for item in data]
        return []
    except Exception:
        return []


def _parse_frontmatter(content: str) -> tuple[dict, str]:
    """Extract YAML frontmatter and body from a file. Returns (frontmatter_dict, body)."""
    if not content.startswith("---"):
        return {}, content

    end_idx = content.find("---", 3)
    if end_idx == -1:
        return {}, content

    frontmatter_str = content[3:end_idx].strip()
    body = content[end_idx + 3 :].strip()

    frontmatter: dict = {}
    for line in frontmatter_str.splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        if ":" in line:
            key, _, raw_value = line.partition(":")
            key = key.strip()
            raw_value = raw_value.strip()
            if raw_value.lower() in ("null", "~", ""):
                frontmatter[key] = None
            elif raw_value.lstrip("-").isdigit():
                frontmatter[key] = int(raw_value)
            else:
                # Strip surrounding quotes
                if (raw_value.startswith('"') and raw_value.endswith('"')) or (
                    raw_value.startswith("'") and raw_value.endswith("'")
                ):
                    raw_value = raw_value[1:-1]
                frontmatter[key] = raw_value

    return frontmatter, body
