import { post } from '@/api/fetch';
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  UserResponse,
} from './types';

interface ApiAuthResponse {
  access_token: string;
  user: UserResponse;
}

export const login = async (body: LoginRequest): Promise<AuthResponse> => {
  const data = await post<ApiAuthResponse>('/api/auth/login', body);
  return { token: data.access_token, user: data.user };
};

export const register = async (
  body: RegisterRequest
): Promise<AuthResponse> => {
  const data = await post<ApiAuthResponse>('/api/auth/register', body);
  return { token: data.access_token, user: data.user };
};
