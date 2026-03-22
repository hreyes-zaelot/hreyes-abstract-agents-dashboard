export interface Space {
  id: string;
  name: string;
  solution_directory: string | null;
  pipeline_entry_point: string | null;
  environment_activation_command: string;
  selected_repository: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateSpacePayload {
  name: string;
  solution_directory?: string;
  pipeline_entry_point?: string;
  environment_activation_command?: string;
}

export type UpdateSpacePayload = Partial<
  Omit<Space, 'id' | 'created_at' | 'updated_at'>
>;
