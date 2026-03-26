import { apiFetch } from '@/api/fetch';
import type { ApiResponse } from '@/api/fetch/types';
import type {
  CreateSpecRequest,
  FolderSpec,
  Spec,
  SpecListItem,
  UpdateSpecRequest,
} from './types';

export const getSpecs = async (
  cursor?: string,
  limit?: number
): Promise<ApiResponse<SpecListItem[]>> => {
  const params = new URLSearchParams();
  if (cursor !== undefined) params.set('cursor', cursor);
  if (limit !== undefined) params.set('limit', String(limit));
  const query = params.toString();
  return apiFetch<SpecListItem[]>(`/api/specs${query ? `?${query}` : ''}`);
};

export const getSpec = async (id: string): Promise<ApiResponse<Spec>> =>
  apiFetch<Spec>(`/api/specs/${id}`);

export const createSpec = async (
  body: CreateSpecRequest
): Promise<ApiResponse<Spec>> =>
  apiFetch<Spec>('/api/specs', {
    method: 'POST',
    body: JSON.stringify(body),
  });

export const getSpecsFolder = async (): Promise<ApiResponse<FolderSpec[]>> =>
  apiFetch<FolderSpec[]>('/api/specs/folder');

export const getCompletedSpecs = async (): Promise<ApiResponse<string[]>> =>
  apiFetch<string[]>('/api/specs/completed');

export const updateSpec = async (
  id: string,
  body: UpdateSpecRequest
): Promise<ApiResponse<Spec>> =>
  apiFetch<Spec>(`/api/specs/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
