import { ENV } from '@/constants';

let refreshPromise: Promise<string | null> | null = null;

export const apiFetch = async <T>(
  path: string,
  options: RequestInit = {}
): Promise<T> => {
  const { useAuthStore } = await import('@/store/auth');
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

    // No refresh token available: clear auth and redirect
    if (!refreshToken) {
      clearAuth();
      window.location.href = '/login';
      throw new Error('Unauthorized');
    }

    // Deduplicate concurrent 401s — only one refresh call in flight at a time.
    // `effectiveRefreshPromise` is what we actually await, ensuring each caller
    // holds a reference to the correct promise even if refreshPromise is cleared.
    let effectiveRefreshPromise = refreshPromise;
    console.error(`[DEBUG] path=${path} refreshPromise=${refreshPromise} token=${token}`);

    if (effectiveRefreshPromise === null) {
      // Another concurrent request may have already completed a refresh.
      // If the store token differs from what we captured at the top of this
      // call, use it directly and skip starting another refresh.
      const { token: latestToken } = useAuthStore.getState();
      console.error(`[DEBUG] path=${path} latestToken=${latestToken} token=${token}`);

      if (!latestToken) {
        // Auth was cleared by a concurrent refresh failure.
        throw new Error('Session expired');
      }

      if (latestToken !== token) {
        // Concurrent refresh already succeeded — use the new token directly.
        console.error(`[DEBUG] path=${path} FAST PATH latestToken=${latestToken}`);
        effectiveRefreshPromise = Promise.resolve(latestToken);
      } else {
        // Token unchanged — start a fresh refresh.
        console.error(`[DEBUG] path=${path} STARTING NEW REFRESH`);
        refreshPromise = (async (): Promise<string | null> => {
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
                console.error(`[DEBUG] IIFE setAuth called, returning ${refreshData.access_token}`);
                return refreshData.access_token;
              } else {
                console.error(`[DEBUG] IIFE currentRefreshToken=${currentRefreshToken} currentUser=${currentUser} -> null return`);
                clearAuth();
                window.location.href = '/login';
                return null;
              }
            } else {
              console.error(`[DEBUG] IIFE refreshRes not ok`);
              clearAuth();
              window.location.href = '/login';
              return null;
            }
          } finally {
            refreshPromise = null;
          }
        })();
        effectiveRefreshPromise = refreshPromise;
      }
    }

    const updatedToken = await effectiveRefreshPromise;
    console.error(`[DEBUG] path=${path} updatedToken=${updatedToken}`);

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
