import { apiFetch } from '@/api/fetch';
import type { AuthResponse, LoginRequest, RegisterRequest } from './types';

export const login = async (body: LoginRequest): Promise<AuthResponse> =>
  apiFetch<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
  });

export const register = async (body: RegisterRequest): Promise<AuthResponse> =>
  apiFetch<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(body),
  });

export const refresh = async (
  refresh_token: string
): Promise<{ access_token: string }> =>
  apiFetch<{ access_token: string }>('/api/auth/refresh', {
    method: 'POST',
    headers: { Authorization: `Bearer ${refresh_token}` },
  });
