"""Pydantic schemas for GitHub integration request/response validation and serialization."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field, RootModel


class GitHubStatusResponse(BaseModel):
    """Response schema for GitHub connection status."""

    connected: bool
    username: str | None = None
    selected_repository: str | None = None


class GitHubConnectResponse(BaseModel):
    """Response schema for the OAuth connect URL."""

    url: str


class GitHubRepositoryResponse(BaseModel):
    """Response schema for a single GitHub repository."""

    full_name: str
    private: bool
    default_branch: str


class SelectRepositoryRequest(BaseModel):
    """Request schema for selecting a repository."""

    repository: str = Field(min_length=1)


class SelectRepositoryResponse(BaseModel):
    """Response schema for confirming repository selection."""

    selected_repository: str


class PipelineStateResponse(BaseModel):
    """Full pipeline state for a spec."""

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
    """Compact pipeline summary for a spec in the pipeline list."""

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
    """Map of spec_id to pipeline summary data."""

    pass


class CommitMetricsResponse(BaseModel):
    """Token and file metrics for a single pipeline commit."""

    files_added: int = 0
    files_modified: int = 0
    files_deleted: int = 0
    input_tokens: int = 0
    output_tokens: int = 0
    total_cost_usd: float = 0.0


class BranchCommitResponse(BaseModel):
    """Response schema for a single commit on the spec branch."""

    sha: str
    message: str
    author: str
    date: str
    is_pipeline_step: bool
    parsed_status: str | None = None
    parsed_step_name: str | None = None
    parsed_description: str | None = None
    metrics: CommitMetricsResponse | None = None


class CommitsSummaryResponse(BaseModel):
    """Aggregated metrics across all pipeline commits on the branch."""

    files_added: int
    files_modified: int
    files_deleted: int
    total_input_tokens: int
    total_output_tokens: int
    total_cost_usd: float


class BranchCommitsResponse(BaseModel):
    """Response schema for all commits on a spec branch with summary metrics."""

    commits: list[BranchCommitResponse]
    summary: CommitsSummaryResponse
