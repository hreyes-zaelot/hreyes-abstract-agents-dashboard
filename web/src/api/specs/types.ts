export type PipelineStatus =
  | 'backlog'
  | 'in_progress'
  | 'ready'
  | 'done'
  | 'failed';

export type DisplayPipelineStatus = 'done' | 'backlog';

export interface SpecListItem {
  id: string;
  title: string;
  pipeline_status: PipelineStatus | null;
  iteration_count: number;
  inner_steps_count: number;
  cost: number;
  created_at: string;
  owner_id: string;
  branch_name: string | null;
  space_id: string | null;
  run_id: string | null;
}

export interface FigmaRef {
  name: string;
  url: string;
}

export interface Spec extends SpecListItem {
  content: string;
  figma: FigmaRef[] | null;
  sort: number | null;
  depends_on: string | null;
  is_editable: boolean;
}

export interface FolderSpec {
  id: string;
  title: string;
  sort: number | null;
}

export interface MergedSpecListItem {
  id: string;
  title: string;
  pipeline_status: DisplayPipelineStatus;
  created_at: string | null;
  owner_id: string | null;
  source: 'db' | 'folder-only';
}

export interface CreateSpecRequest {
  title: string;
  content: string;
  figma?: FigmaRef[] | null;
  sort?: number | null;
  branch_name?: string | null;
}

export interface UpdateSpecRequest {
  title?: string;
  content?: string;
  figma?: FigmaRef[] | null;
  sort?: number | null;
  branch_name?: string | null;
}
