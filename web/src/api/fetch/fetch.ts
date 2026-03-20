import { ENV } from '@/constants';
import { useAuthStore } from '@/store/auth';

let refreshPromise: Promise<string | null> | null = null;

export const apiFetch = async <T>(
  path: string,
  options: RequestInit = {}
): Promise<T> => {
  const { token } = useAuthStore.getState();

  const storeHeaders: Record<string, string> = {};
  if (token) {
    storeHeaders.Authorization = `Bearer ${token}`;
  }

  // Caller-supplied headers take precedence over the store token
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
    const {
      clearAuth,
      setAuth,
      refresh_token: refreshToken,
    } = useAuthStore.getState();

    // Infinite loop prevention: never retry if we're on the refresh endpoint
    if (path.includes('/auth/refresh')) {
      clearAuth();
      window.location.href = '/login';
      throw new Error('Unauthorized');
    }

    // No refresh token available
    if (!refreshToken) {
      // Only redirect when there was an existing auth session (token was set).
      // If neither token nor refresh_token exists, the caller (e.g. LoginForm)
      // is unauthenticated and should handle the 401 itself (show an error).
      if (token) {
        clearAuth();
        window.location.href = '/login';
      }
      throw new Error('Unauthorized');
    }

    // Check if the token was already refreshed by a concurrent call that
    // completed before this 401 handler ran.
    const { token: currentToken } = useAuthStore.getState();

    // Deduplicate concurrent 401s — only one refresh call in flight at a time.
    // Also skip if the token has already been updated since this request started.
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
            const { refresh_token: currentRefreshToken, user: currentUser } =
              useAuthStore.getState();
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
    const { token: updatedToken } = useAuthStore.getState();

    // If auth was cleared during refresh, abort
    if (!updatedToken) {
      throw new Error('Session expired');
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

    if (!retryRes.ok) {
      let errorMessage = `Request failed with status ${retryRes.status}`;
      try {
        const errBody = (await retryRes.json()) as { message?: string };
        if (errBody.message) {
          errorMessage = errBody.message;
        }
      } catch {
        // Ignore JSON parse errors
      }
      throw new Error(errorMessage);
    }

    return retryRes.json() as Promise<T>;
  }

  if (!res.ok) {
    let errorMessage = `Request failed with status ${res.status}`;
    try {
      const errBody = (await res.json()) as { message?: string };
      if (errBody.message) {
        errorMessage = errBody.message;
      }
    } catch {
      // Ignore JSON parse errors
    }
    throw new Error(errorMessage);
  }

  return res.json() as Promise<T>;
};
