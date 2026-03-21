import { apiFetch } from '@/api/fetch';
import type { ApiResponse } from '@/api/fetch/types';
import type { AuthResponse, LoginRequest, RegisterRequest } from './types';

export const login = (body: LoginRequest): Promise<ApiResponse<AuthResponse>> =>
  apiFetch<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
  });

export const register = (
  body: RegisterRequest
): Promise<ApiResponse<AuthResponse>> =>
  apiFetch<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(body),
  });

export const refresh = (
  refresh_token: string
): Promise<ApiResponse<{ access_token: string }>> =>
  apiFetch<{ access_token: string }>('/api/auth/refresh', {
    method: 'POST',
    headers: { Authorization: `Bearer ${refresh_token}` },
  });
