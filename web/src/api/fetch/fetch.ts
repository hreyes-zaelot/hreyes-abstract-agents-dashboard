import { ENV } from '@/constants';
import type { ApiResponse } from './types';

let refreshPromise: Promise<string | null> | null = null;

export const apiFetch = async <T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> => {
  const { useAuthStore } = await import('@/store/auth');
  const { token } = useAuthStore.getState();

  const storeHeaders: Record<string, string> = {};
  if (token) {
    storeHeaders.Authorization = `Bearer ${token}`;
  }

  // Also lazily import space store
  const { useSpaceStore } = await import('@/store/space');
  const { activeSpace } = useSpaceStore.getState();
  if (activeSpace) {
    storeHeaders['X-Space-Id'] = activeSpace.id;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...storeHeaders,
    ...(options.headers as Record<string, string>),
  };

  const res = await fetch(`${ENV.API_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    const { useAuthStore: authStore } = await import('@/store/auth');
    const {
      clearAuth,
      setAuth,
      refresh_token: refreshToken,
    } = authStore.getState();

    // Infinite loop prevention: never retry if we're on the refresh endpoint
    if (path.includes('/auth/refresh')) {
      clearAuth();
      window.location.href = '/login';
      return {
        ok: false,
        status: 401,
        error: 'Unauthorized',
        details: null,
        data: null,
      };
    }

    // No refresh token available
    if (!refreshToken) {
      if (token) {
        clearAuth();
        window.location.href = '/login';
      }
      return {
        ok: false,
        status: 401,
        error: 'Unauthorized',
        details: null,
        data: null,
      };
    }

    const { token: currentToken } = authStore.getState();

    let pendingRefresh = refreshPromise;
    if (!pendingRefresh && currentToken === token) {
      pendingRefresh = (async (): Promise<string | null> => {
        try {
          const refreshRes = await fetch(`${ENV.API_URL}/api/auth/refresh`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${refreshToken}`,
              'Content-Type': 'application/json',
            },
          });

          if (refreshRes.ok) {
            const refreshData = (await refreshRes.json()) as {
              access_token: string;
            };
            const { useAuthStore: store } = await import('@/store/auth');
            const { refresh_token: currentRefreshToken, user: currentUser } =
              store.getState();
            if (currentRefreshToken !== null && currentUser !== null) {
              setAuth(
                refreshData.access_token,
                currentRefreshToken,
                currentUser
              );
              return refreshData.access_token;
            }
            clearAuth();
            window.location.href = '/login';
            return null;
          } else {
            clearAuth();
            window.location.href = '/login';
            return null;
          }
        } finally {
          refreshPromise = null;
        }
      })();
      refreshPromise = pendingRefresh;
    }

    if (pendingRefresh) {
      await pendingRefresh;
    }

    const { useAuthStore: authStoreRetry } = await import('@/store/auth');
    const { token: updatedToken } = authStoreRetry.getState();

    if (!updatedToken) {
      return {
        ok: false,
        status: 401,
        error: 'Session expired',
        details: null,
        data: null,
      };
    }

    // Retry the original request exactly once with the refreshed token
    const retryHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
      Authorization: `Bearer ${updatedToken}`,
    };

    const retryRes = await fetch(`${ENV.API_URL}${path}`, {
      ...options,
      headers: retryHeaders,
    });

    if (retryRes.ok) {
      const data = (await retryRes.json()) as T;
      return {
        ok: true,
        status: retryRes.status,
        error: null,
        details: null,
        data,
      };
    }

    let retryError = `Request failed with status ${retryRes.status}`;
    let retryDetails: Array<{ field: string; error: string }> | null = null;
    try {
      const errBody = (await retryRes.json()) as {
        message?: string;
        details?: Array<{ field: string; error: string }> | null;
      };
      if (errBody.message) retryError = errBody.message;
      if (errBody.details) retryDetails = errBody.details;
    } catch {
      // Ignore JSON parse errors
    }
    return {
      ok: false,
      status: retryRes.status,
      error: retryError,
      details: retryDetails,
      data: null,
    };
  }

  if (res.ok) {
    const data = (await res.json()) as T;
    return { ok: true, status: res.status, error: null, details: null, data };
  }

  // Non-2xx error — parse body
  let errorMessage = `Request failed with status ${res.status}`;
  let errorDetails: Array<{ field: string; error: string }> | null = null;
  try {
    const errBody = (await res.json()) as {
      message?: string;
      details?: Array<{ field: string; error: string }> | null;
    };
    if (errBody.message) errorMessage = errBody.message;
    if (errBody.details) errorDetails = errBody.details;
  } catch {
    // Ignore JSON parse errors
  }
  return {
    ok: false,
    status: res.status,
    error: errorMessage,
    details: errorDetails,
    data: null,
  };
};
