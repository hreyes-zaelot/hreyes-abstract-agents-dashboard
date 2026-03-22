import { get, patch, post } from '@/api/fetch';
import type { ApiResponse } from '@/api/fetch/types';
import type { CreateSpacePayload, Space, UpdateSpacePayload } from './types';

export const getSpaces = (): Promise<ApiResponse<Space[]>> =>
  get<Space[]>('/api/spaces');

export const getSpace = (id: string): Promise<ApiResponse<Space>> =>
  get<Space>(`/api/spaces/${id}`);

export const createSpace = (
  body: CreateSpacePayload
): Promise<ApiResponse<Space>> => post<Space>('/api/spaces', body);

export const updateSpace = (
  id: string,
  body: UpdateSpacePayload
): Promise<ApiResponse<Space>> => patch<Space>(`/api/spaces/${id}`, body);
