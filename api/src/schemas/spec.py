"""Pydantic schemas for spec CRUD request/response validation and serialization."""

from __future__ import annotations

from pydantic import BaseModel, Field


class FigmaRef(BaseModel):
    """Represents a single Figma file reference."""

    name: str = Field(min_length=1)
    url: str = Field(min_length=1)


class CreateSpecRequest(BaseModel):
    """Input schema for creating a new spec."""

    title: str = Field(min_length=1, max_length=255)
    content: str = Field(min_length=1)
    figma: list[FigmaRef] | None = None
    sort: int | None = None
    branch_name: str | None = None


class SpecListItemResponse(BaseModel):
    """Compact spec representation for list endpoints."""

    id: str
    title: str
    branch_name: str | None = None
    pipeline_status: str | None
    iteration_count: int = 0
    inner_steps_count: int = 0
    cost: float = 0.0
    created_at: str
    owner_id: str
    space_id: str | None = None


class UpdateSpecRequest(BaseModel):
    """Input schema for partially updating an existing spec."""

    title: str | None = Field(None, min_length=1, max_length=255)
    content: str | None = Field(None, min_length=1)
    figma: list[FigmaRef] | None = None
    sort: int | None = None
    branch_name: str | None = None


class SpecDetailResponse(SpecListItemResponse):
    """Full spec representation including content and pipeline details."""

    content: str
    figma: list[FigmaRef] | None
    sort: int | None
    depends_on: str | None
    is_editable: bool = False


class FolderSpecResponse(BaseModel):
    """Serialization schema for a spec parsed from the folder."""

    id: str
    title: str
    sort: int | None = None
