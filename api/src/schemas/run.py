"""Pydantic schemas for run endpoints."""

from __future__ import annotations

from pydantic import BaseModel, Field


class CreateRunRequest(BaseModel):
    """Input schema for creating a new run."""

    name: str = Field(min_length=1, max_length=255)
    spec_ids: list[str] = Field(min_length=1)
    depends_on_spec_id: str | None = None


class UpdateRunRequest(BaseModel):
    """Input schema for updating a run."""

    name: str | None = None
    spec_ids: list[str] | None = None
    depends_on_spec_id: str | None = None


class RunSpecResponse(BaseModel):
    """Ordered spec item within a run detail response."""

    spec_id: str
    spec_title: str
    position: int
    depends_on_spec_id: str | None
    depends_on_spec_title: str | None
    status: str | None = None


class RunListItemResponse(BaseModel):
    """Compact run representation for list endpoints."""

    id: str
    name: str
    status: str
    spec_count: int
    created_at: str
    started_at: str | None
    completed_at: str | None
    depends_on_spec_id: str | None = None


class RunDetailResponse(RunListItemResponse):
    """Full run representation including ordered specs."""

    specs: list[RunSpecResponse]


class RunProgressResponse(BaseModel):
    """Per-spec progress for a running run."""

    run_status: str
    specs: list[dict]


class RunLogResponse(BaseModel):
    """Pipeline debug log content."""

    content: str
    is_complete: bool


class CompletedRunSpecResponse(BaseModel):
    """A spec from a completed run, usable as a starting point for a new run."""

    id: str
    title: str
    run_name: str
