"""Pydantic schemas for space CRUD request/response validation and serialization."""

from __future__ import annotations

from pydantic import BaseModel, Field


class CreateSpaceRequest(BaseModel):
    """Input schema for creating a new space."""

    name: str = Field(min_length=1, max_length=255)
    solution_directory: str | None = None
    pipeline_entry_point: str | None = None
    environment_activation_command: str = "source venv/bin/activate"


class UpdateSpaceRequest(BaseModel):
    """Input schema for updating a space. All fields optional."""

    name: str | None = Field(default=None, min_length=1, max_length=255)
    solution_directory: str | None = None
    pipeline_entry_point: str | None = None
    environment_activation_command: str | None = None
    selected_repository: str | None = None


class SpaceResponse(BaseModel):
    """Response schema for a space."""

    model_config = {"from_attributes": True}

    id: str
    name: str
    solution_directory: str | None = None
    pipeline_entry_point: str | None = None
    environment_activation_command: str
    selected_repository: str | None = None
    created_at: str
    updated_at: str
