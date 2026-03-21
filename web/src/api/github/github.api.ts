import { apiFetch } from '@/api/fetch';
import type {
  GitHubConnectionStatus,
  GitHubRepository,
  PipelineListData,
  SpecPipelineDetail,
} from './types';

export const getGitHubStatus = (): Promise<GitHubConnectionStatus> =>
  apiFetch<GitHubConnectionStatus>('/api/github/status');

export const getConnectUrl = (): Promise<{ url: string }> =>
  apiFetch<{ url: string }>('/api/github/connect');

export const disconnectGitHub = (): Promise<void> =>
  apiFetch<void>('/api/github/disconnect', { method: 'POST' });

export const getRepositories = (): Promise<GitHubRepository[]> =>
  apiFetch<GitHubRepository[]>('/api/github/repositories');

export const selectRepository = (
  fullName: string
): Promise<{ selected_repository: string }> =>
  apiFetch<{ selected_repository: string }>('/api/github/repository', {
    method: 'PUT',
    body: JSON.stringify({ repository: fullName }),
  });

export const getSpecsPipelineData = (): Promise<
  Record<string, PipelineListData>
> => apiFetch<Record<string, PipelineListData>>('/api/github/pipeline/specs');

export const getSpecPipeline = (specId: string): Promise<SpecPipelineDetail> =>
  apiFetch<SpecPipelineDetail>(`/api/github/pipeline/specs/${specId}`);
