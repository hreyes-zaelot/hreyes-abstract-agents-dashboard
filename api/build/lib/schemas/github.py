"""Pydantic schemas for GitHub integration request/response validation."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field, RootModel


class GitHubStatusResponse(BaseModel):
    """Response for GET /github/status."""

    connected: bool
    username: str | None = None
    selected_repository: str | None = None


class GitHubConnectResponse(BaseModel):
    """Response for GET /github/connect."""

    url: str


class GitHubRepositoryResponse(BaseModel):
    """Single GitHub repository entry in list response."""

    full_name: str
    private: bool
    default_branch: str


class SelectRepositoryRequest(BaseModel):
    """Request body for PUT /github/repository."""

    repository: str = Field(min_length=1)


class SelectRepositoryResponse(BaseModel):
    """Response for PUT /github/repository."""

    selected_repository: str


class PipelineStateResponse(BaseModel):
    """Pipeline state for a single spec."""

    step: str
    spec_id: str
    spec_name: str
    iteration: int
    status: str
    branch_name: str


class StepResultResponse(BaseModel):
    """Result of a single pipeline step execution."""

    status: str
    next_step: str | None = None
    data: dict[str, Any] = Field(default_factory=dict)
    error: str | None = None
    actual_tokens: int = 0
    input_tokens: int = 0
    output_tokens: int = 0
    total_cost_usd: float = 0.0


class PipelineListData(BaseModel):
    """Summary pipeline data for spec list view."""

    step: str
    status: str
    iteration: int


class ExecutionReportResponse(BaseModel):
    """Execution report from a pipeline run."""

    started_at: str
    completed_at: str | None = None
    duration_seconds: float
    status: str
    files_created: list[str] = Field(default_factory=list)
    files_updated: list[str] = Field(default_factory=list)
    token_usage: dict[str, Any] = Field(default_factory=dict)
    tokens_by_skill: dict[str, int] = Field(default_factory=dict)


class SpecPipelineDetailResponse(BaseModel):
    """Full pipeline detail for a single spec."""

    pipeline_state: PipelineStateResponse
    step_results: dict[str, StepResultResponse | None]
    report: ExecutionReportResponse | None = None


class SpecsPipelineSummaryResponse(RootModel[dict[str, PipelineListData]]):
    """Pipeline summary for all specs, keyed by spec_id."""

    pass
