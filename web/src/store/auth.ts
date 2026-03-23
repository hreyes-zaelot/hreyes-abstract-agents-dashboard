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

const COOKIE_AUTH_TOKEN = 'specrun-auth-token';
const COOKIE_REFRESH_TOKEN = 'specrun-refresh-token';
const COOKIE_USER = 'specrun-user';

const getCookie = (name: string): string | null => {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split('; ')
    .find(row => row.startsWith(`${name}=`));
  return match ? match.slice(name.length + 1) : null;
};

const setCookie = (name: string, value: string): void => {
  // biome-ignore lint/suspicious/noDocumentCookie: required for Next.js middleware cookie sync
  document.cookie = `${name}=${value}; path=/; SameSite=Lax`;
};

const deleteCookie = (name: string): void => {
  // biome-ignore lint/suspicious/noDocumentCookie: required for Next.js middleware cookie sync
  document.cookie = `${name}=; path=/; max-age=0`;
};

const hydrateFromCookies = (): Pick<
  AuthState,
  'token' | 'refresh_token' | 'user'
> => {
  const token = getCookie(COOKIE_AUTH_TOKEN);
  const refresh_token = getCookie(COOKIE_REFRESH_TOKEN);
  const userCookie = getCookie(COOKIE_USER);
  let user: UserResponse | null = null;
  if (userCookie) {
    try {
      user = JSON.parse(userCookie) as UserResponse;
    } catch {
      // Ignore invalid JSON
    }
  }
  return { token, refresh_token, user };
};

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  refresh_token: null,
  user: null,
  setAuth: (token, refresh_token, user) => {
    set({ token, refresh_token, user });
    setCookie(COOKIE_AUTH_TOKEN, token);
    setCookie(COOKIE_REFRESH_TOKEN, refresh_token);
    setCookie(COOKIE_USER, JSON.stringify(user));
  },
  clearAuth: () => {
    set({ token: null, refresh_token: null, user: null });
    deleteCookie(COOKIE_AUTH_TOKEN);
    deleteCookie(COOKIE_REFRESH_TOKEN);
    deleteCookie(COOKIE_USER);
  },
  isAuthenticated: () => get().token !== null,
}));

/** Call once from a top-level client component useEffect to hydrate after React mount */
export const hydrateAuthStore = () => {
  if (!useAuthStore.getState().token) {
    const persisted = hydrateFromCookies();
    if (persisted.token) {
      useAuthStore.setState(persisted);
    }
  }
};
