import { apiFetch } from '@/api/fetch';
import type { ApiResponse } from '@/api/fetch/types';
import type {
  BranchCommitsResponse,
  GitHubConnectionStatus,
  GitHubRepository,
  PipelineListData,
  SpecPipelineDetail,
} from './types';

export const getGitHubStatus = (): Promise<
  ApiResponse<GitHubConnectionStatus>
> => apiFetch<GitHubConnectionStatus>('/api/github/status');

export const getConnectUrl = (): Promise<ApiResponse<{ url: string }>> =>
  apiFetch<{ url: string }>('/api/github/connect');

export const disconnectGitHub = (): Promise<ApiResponse<void>> =>
  apiFetch<void>('/api/github/disconnect', { method: 'POST' });

export const getRepositories = (): Promise<ApiResponse<GitHubRepository[]>> =>
  apiFetch<GitHubRepository[]>('/api/github/repositories');

export const selectRepository = (
  fullName: string
): Promise<ApiResponse<{ selected_repository: string }>> =>
  apiFetch<{ selected_repository: string }>('/api/github/repository', {
    method: 'PUT',
    body: JSON.stringify({ repository: fullName }),
  });

export const getSpecsPipelineData = (): Promise<
  ApiResponse<Record<string, PipelineListData>>
> => apiFetch<Record<string, PipelineListData>>('/api/github/pipeline/specs');

export const getSpecPipeline = (
  specId: string
): Promise<ApiResponse<SpecPipelineDetail>> =>
  apiFetch<SpecPipelineDetail>(`/api/github/pipeline/specs/${specId}`);

export const getSpecBranchCommits = (
  specId: string
): Promise<ApiResponse<BranchCommitsResponse>> =>
  apiFetch<BranchCommitsResponse>(`/api/github/specs/${specId}/commits`);
