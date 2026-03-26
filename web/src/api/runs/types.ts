export type RunStatus = 'draft' | 'queued' | 'running' | 'completed' | 'failed';

export type SpecStatus = 'completed' | 'active' | 'failed' | 'pending';

export interface RunSpecItem {
  spec_id: string;
  spec_title: string;
  position: number;
  depends_on_spec_id: string | null;
  depends_on_spec_title: string | null;
  status: SpecStatus | null;
}

export interface RunListItem {
  id: string;
  name: string;
  status: RunStatus;
  spec_count: number;
  depends_on_spec_id: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}

export interface CompletedRunSpec {
  id: string;
  title: string;
  run_name: string;
}

export interface RunDetail extends RunListItem {
  specs: RunSpecItem[];
}

export interface CreateRunRequest {
  name: string;
  spec_ids: string[];
  depends_on_spec_id: string | null;
}

export interface UpdateRunRequest {
  name?: string;
  spec_ids?: string[];
  depends_on_spec_id?: string | null;
}

export interface RunProgressResponse {
  run_status: RunStatus;
  specs: Array<{ spec_id: string; status: SpecStatus | null }>;
}

export interface RunLogResponse {
  content: string;
  is_complete: boolean;
}
