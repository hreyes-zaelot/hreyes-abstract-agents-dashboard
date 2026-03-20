import { apiFetch } from '@/api/fetch';
import type { CreateSpecRequest, Spec, SpecListItem } from './types';

export const getSpecs = async (
  cursor?: string,
  limit?: number
): Promise<SpecListItem[]> => {
  const params = new URLSearchParams();
  if (cursor !== undefined) params.set('cursor', cursor);
  if (limit !== undefined) params.set('limit', String(limit));
  const query = params.toString();
  return apiFetch<SpecListItem[]>(`/api/specs${query ? `?${query}` : ''}`);
};

export const getSpec = async (id: string): Promise<Spec> =>
  apiFetch<Spec>(`/api/specs/${id}`);

export const createSpec = async (body: CreateSpecRequest): Promise<Spec> =>
  apiFetch<Spec>('/api/specs', {
    method: 'POST',
    body: JSON.stringify(body),
  });
