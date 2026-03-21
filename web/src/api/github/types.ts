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

export interface PipelineState {
  step: string;
  spec_id: string;
  spec_name: string;
  iteration: number;
  status: 'in_progress' | 'completed';
  branch_name: string;
}

export type StepResultStatus =
  | 'success'
  | 'needs_work'
  | 'skip'
  | 'failure'
  | 'partial';

export interface StepResult {
  status: StepResultStatus;
  next_step: string | null;
  data: Record<string, unknown>;
  error: string | null;
  actual_tokens: number;
  input_tokens: number;
  output_tokens: number;
  total_cost_usd: number;
}

export interface PipelineListData {
  step: string;
  status: string;
  iteration: number;
}

export interface ExecutionReport {
  started_at: string;
  completed_at: string | null;
  duration_seconds: number;
  status: string;
  files_created: string[];
  files_updated: string[];
  token_usage: { input: number; output: number; total: number };
  tokens_by_skill: Record<string, number>;
}

export interface StepRowData {
  number: number;
  name: string;
  status: StepResultStatus | 'in_progress' | 'pending';
  inputTokens: number | null;
  outputTokens: number | null;
  cost: number | null;
  error: string | null;
  isCurrentStep: boolean;
}

export interface SpecPipelineDetail {
  pipeline_state: PipelineState;
  step_results: Record<string, StepResult | null>;
  report: ExecutionReport | null;
}

export interface CommitMetrics {
  files_added: number;
  files_modified: number;
  files_deleted: number;
  input_tokens: number | null;
  output_tokens: number | null;
  total_cost_usd: number | null;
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
  metrics: CommitMetrics | null;
}

export interface CommitsSummary {
  files_added: number;
  files_modified: number;
  files_deleted: number;
  total_input_tokens: number;
  total_output_tokens: number;
  total_cost_usd: number;
}

export interface BranchCommitsResponse {
  commits: BranchCommit[];
  summary: CommitsSummary;
}
