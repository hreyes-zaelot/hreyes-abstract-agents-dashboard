import { apiFetch } from '@/api/fetch';
import type { ApiResponse } from '@/api/fetch/types';
import type {
  CompletedRunSpec,
  CreateRunRequest,
  RunDetail,
  RunListItem,
  RunLogResponse,
  RunProgressResponse,
  UpdateRunRequest,
} from './types';

export const getRuns = async (
  cursor?: string,
  limit?: number
): Promise<ApiResponse<RunListItem[]>> => {
  const params = new URLSearchParams();
  if (cursor !== undefined) params.set('cursor', cursor);
  if (limit !== undefined) params.set('limit', String(limit));
  const query = params.toString();
  return apiFetch<RunListItem[]>(`/api/runs${query ? `?${query}` : ''}`);
};

export const getRun = async (runId: string): Promise<ApiResponse<RunDetail>> =>
  apiFetch<RunDetail>(`/api/runs/${runId}`);

export const createRun = async (
  body: CreateRunRequest
): Promise<ApiResponse<RunDetail>> =>
  apiFetch<RunDetail>('/api/runs', {
    method: 'POST',
    body: JSON.stringify(body),
  });

export const updateRun = async (
  runId: string,
  body: UpdateRunRequest
): Promise<ApiResponse<RunDetail>> =>
  apiFetch<RunDetail>(`/api/runs/${runId}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });

export const deleteRun = async (runId: string): Promise<ApiResponse<void>> =>
  apiFetch<void>(`/api/runs/${runId}`, { method: 'DELETE' });

export const executeRun = async (runId: string): Promise<ApiResponse<void>> =>
  apiFetch<void>(`/api/runs/${runId}/execute`, { method: 'POST' });

export const getRunProgress = async (
  runId: string
): Promise<ApiResponse<RunProgressResponse>> =>
  apiFetch<RunProgressResponse>(`/api/runs/${runId}/progress`);

export const getRunLog = async (
  runId: string
): Promise<ApiResponse<RunLogResponse>> =>
  apiFetch<RunLogResponse>(`/api/runs/${runId}/log`);

export const getAvailableSpecs = async (
  currentRunId?: string
): Promise<ApiResponse<Array<{ id: string; title: string }>>> => {
  const params = new URLSearchParams();
  if (currentRunId !== undefined) params.set('current_run_id', currentRunId);
  const query = params.toString();
  return apiFetch<Array<{ id: string; title: string }>>(
    `/api/runs/available-specs${query ? `?${query}` : ''}`
  );
};

export const getCompletedRunSpecs = async (): Promise<
  ApiResponse<CompletedRunSpec[]>
> => apiFetch<CompletedRunSpec[]>('/api/runs/completed-run-specs');
