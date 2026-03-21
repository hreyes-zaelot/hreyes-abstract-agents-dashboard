import { apiFetch } from './fetch';
import type { ApiResponse } from './types';

export const get = <T>(path: string): Promise<ApiResponse<T>> =>
  apiFetch<T>(path, { method: 'GET' });

export const post = <T>(path: string, body: unknown): Promise<ApiResponse<T>> =>
  apiFetch<T>(path, {
    method: 'POST',
    body: JSON.stringify(body),
  });

export const put = <T>(path: string, body: unknown): Promise<ApiResponse<T>> =>
  apiFetch<T>(path, {
    method: 'PUT',
    body: JSON.stringify(body),
  });

export const patch = <T>(
  path: string,
  body: unknown
): Promise<ApiResponse<T>> =>
  apiFetch<T>(path, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });

export const del = <T>(path: string): Promise<ApiResponse<T>> =>
  apiFetch<T>(path, { method: 'DELETE' });
