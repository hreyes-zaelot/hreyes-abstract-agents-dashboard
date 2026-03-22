export interface GitHubConnectionStatus {
  connected: boolean;
  username?: string;
  selected_repository?: string;
}

export interface GitHubRepository {
  full_name: string;
  private: boolean;
  default_branch: string;
}

export interface PipelineListData {
  step: string;
  status: string;
  iteration: number;
  total_tokens: number | null;
  total_cost_usd: number | null;
}

export interface CommitFileMetrics {
  files_added: number;
  files_modified: number;
  files_deleted: number;
}

export interface BranchCommit {
  sha: string;
  message: string;
  author: string;
  date: string;
  is_pipeline_step: boolean;
  parsed_status: string | null;
  parsed_step_name: string | null;
  parsed_description: string | null;
  file_metrics: CommitFileMetrics | null;
}

export interface CommitsSummary {
  files_added: number;
  files_modified: number;
  files_deleted: number;
  total_tokens: number | null;
  input_tokens: number | null;
  output_tokens: number | null;
  total_cost_usd: number | null;
  tokens_by_skill: Record<string, number> | null;
  report_file: string | null;
  pipeline_complete: boolean;
}

export interface BranchCommitsResponse {
  commits: BranchCommit[];
  summary: CommitsSummary;
}

export interface SpecFileFromBranch {
  found: boolean;
  file_path: string | null;
  title: string | null;
  content: string | null;
  figmas: Array<{ name: string; url: string }> | null;
}
