"""Pydantic schemas for GitHub integration request/response validation and serialization."""

from __future__ import annotations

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

    full_name: str = Field(min_length=1)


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


class PipelineListData(BaseModel):
    """Compact pipeline summary for a spec in the pipeline list."""

    step: str
    status: str
    iteration: int
    total_tokens: int | None = None
    total_cost_usd: float | None = None


class SpecsPipelineSummaryResponse(RootModel[dict[str, PipelineListData]]):
    """Map of spec_id to pipeline summary data."""

    pass


class CommitFileMetricsResponse(BaseModel):
    """File change metrics for a single pipeline commit."""

    files_added: int = 0
    files_modified: int = 0
    files_deleted: int = 0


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
    file_metrics: CommitFileMetricsResponse | None = None


class CommitsSummaryResponse(BaseModel):
    """Aggregated metrics across all pipeline commits on the branch."""

    files_added: int
    files_modified: int
    files_deleted: int
    total_tokens: int | None = None
    input_tokens: int | None = None
    output_tokens: int | None = None
    total_cost_usd: float | None = None
    tokens_by_skill: dict[str, int] | None = None
    report_file: str | None = None
    pipeline_complete: bool = False


class BranchCommitsResponse(BaseModel):
    """Response schema for all commits on a spec branch with summary metrics."""

    commits: list[BranchCommitResponse]
    summary: CommitsSummaryResponse


class FigmaRefSchema(BaseModel):
    """Represents a single Figma file reference attached to a spec."""

    name: str
    url: str


class SpecFileResponse(BaseModel):
    """Response schema for a spec file fetched from a GitHub branch."""

    found: bool
    file_path: str | None = None
    title: str | None = None
    content: str | None = None
    figmas: list[FigmaRefSchema] | None = None
