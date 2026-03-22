"""Business logic for spec CRUD operations."""

from __future__ import annotations

import json
import logging
import os
import re
from datetime import UTC, datetime
from pathlib import Path

import yaml

from src.core.config import load_config
from src.core.errors import ResourceNotFoundError
from src.repositories import spec_repository
from src.schemas.spec import (
    CreateSpecRequest,
    FolderSpecResponse,
    SpecDetailResponse,
    SpecListItemResponse,
)

logger = logging.getLogger(__name__)


def create_spec(
    owner_id: str,
    data: CreateSpecRequest,
    space_id: str | None = None,
) -> SpecDetailResponse:
    """Create a new spec and return its full detail response.

    Emits an audit log entry after successful creation.
    Pipeline-derived fields default to None/0/0.0/[] until the pipeline spec
    is implemented.
    """
    figma_data = [f.model_dump() for f in data.figma] if data.figma else None

    spec = spec_repository.create_spec(
        title=data.title,
        content=data.content,
        owner_id=owner_id,
        figma=figma_data,
        sort=data.sort,
        depends_on=data.depends_on,
        branch_name=data.branch_name,
        space_id=space_id,
    )

    logger.info(
        "action=create resource=spec resource_id=%s actor_id=%s timestamp=%s",
        spec.id,
        owner_id,
        datetime.now(UTC).isoformat(),
    )

    config = load_config()
    specs_dir = os.path.abspath(config.specs_dir)
    try:
        os.makedirs(specs_dir, exist_ok=True)
        spec_file = Path(specs_dir) / f"{spec.id}.spec"

        frontmatter: dict = {"id": spec.id, "title": spec.title}
        if spec.figma:
            frontmatter["figma"] = [
                {"name": e["name"], "url": e["url"]} for e in spec.figma
            ]

        yaml_string = yaml.dump(frontmatter, default_flow_style=False)
        file_content = f"---\n{yaml_string}---\n\n{spec.content}"
        spec_file.write_text(file_content)
        logger.info(
            "action=write_spec_file spec_id=%s status=success",
            spec.id,
        )
    except Exception as e:
        logger.warning(
            "action=write_spec_file spec_id=%s error=%s",
            spec.id,
            str(e),
        )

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
