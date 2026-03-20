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
    depends_on: str | None = None


class InnerStepResponse(BaseModel):
    """Serialization schema for a single pipeline inner step."""

    name: str
    status: str
    cost: float


class SpecListItemResponse(BaseModel):
    """Compact spec representation for list endpoints."""

    id: str
    title: str
    pipeline_status: str | None
    iteration_count: int = 0
    inner_steps_count: int = 0
    cost: float = 0.0
    created_at: str
    owner_id: str


class SpecDetailResponse(SpecListItemResponse):
    """Full spec representation including content and pipeline details."""

    content: str
    figma: list[FigmaRef] | None
    sort: int | None
    depends_on: str | None
    inner_steps: list[InnerStepResponse] = []


class FolderSpecResponse(BaseModel):
    """Serialization schema for a spec parsed from the folder."""

    id: str
    title: str
    sort: int | None = None
