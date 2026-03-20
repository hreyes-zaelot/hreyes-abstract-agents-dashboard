import { create } from 'zustand';
import type { UserResponse } from '@/api/auth/types';

interface AuthState {
  token: string | null;
  refresh_token: string | null;
  user: UserResponse | null;
  setAuth: (token: string, refresh_token: string, user: UserResponse) => void;
  clearAuth: () => void;
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  refresh_token: null,
  user: null,
  setAuth: (token, refresh_token, user) => {
    set({ token, refresh_token, user });
    // biome-ignore lint/suspicious/noDocumentCookie: required for Next.js middleware cookie sync
    document.cookie = `specrun-auth-token=${token}; path=/; SameSite=Lax`;
  },
  clearAuth: () => {
    set({ token: null, refresh_token: null, user: null });
    // biome-ignore lint/suspicious/noDocumentCookie: required for Next.js middleware cookie sync
    document.cookie = 'specrun-auth-token=; path=/; max-age=0';
  },
  isAuthenticated: () => get().token !== null,
}));
