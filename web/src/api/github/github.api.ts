import { get, post, put } from '@/api/fetch';
import type { ApiResponse } from '@/api/fetch/types';
import type {
  BranchCommitsResponse,
  GitHubConnectionStatus,
  GitHubRepository,
  PipelineListData,
} from './types';

export const getGitHubStatus = (): Promise<
  ApiResponse<GitHubConnectionStatus>
> => get<GitHubConnectionStatus>('/api/github/status');

export const getConnectUrl = (): Promise<ApiResponse<{ url: string }>> =>
  get<{ url: string }>('/api/github/connect');

export const disconnectGitHub = (): Promise<ApiResponse<void>> =>
  post<void>('/api/github/disconnect', {});

export const getRepositories = (): Promise<ApiResponse<GitHubRepository[]>> =>
  get<GitHubRepository[]>('/api/github/repositories');

export const selectRepository = (
  fullName: string
): Promise<ApiResponse<{ selected_repository: string }>> =>
  put<{ selected_repository: string }>('/api/github/repository', {
    full_name: fullName,
  });

export const getSpecsPipelineData = (): Promise<
  ApiResponse<Record<string, PipelineListData>>
> => get<Record<string, PipelineListData>>('/api/github/pipeline/specs');

export const getSpecBranchCommits = (
  specId: string
): Promise<ApiResponse<BranchCommitsResponse>> =>
  get<BranchCommitsResponse>(`/api/github/specs/${specId}/commits`);

export const getBranches = (): Promise<ApiResponse<string[]>> =>
  get<string[]>('/api/github/branches');
