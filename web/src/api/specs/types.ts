export type PipelineStatus =
  | 'backlog'
  | 'in_progress'
  | 'ready'
  | 'done'
  | 'failed';

export interface InnerStep {
  name: string;
  status: string;
  cost: number;
}

export interface SpecListItem {
  id: string;
  title: string;
  pipeline_status: string | null;
  iteration_count: number;
  inner_steps_count: number;
  cost: number;
  created_at: string;
  owner_id: string;
}

export interface Spec extends SpecListItem {
  content: string;
  figma: Record<string, unknown> | null;
  sort: number | null;
  depends_on: string | null;
  inner_steps: InnerStep[];
}

export interface CreateSpecRequest {
  title: string;
  content: string;
  figma?: Record<string, unknown> | null;
  sort?: number | null;
  depends_on?: string | null;
}
