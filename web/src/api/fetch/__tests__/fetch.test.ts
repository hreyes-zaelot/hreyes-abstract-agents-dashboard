import { beforeEach, describe, expect, it, vi } from 'vitest';

// ---------------------------------------------------------------------------
// Shared mutable auth state — updated by the mock setAuth/clearAuth so the
// retry path in apiFetch sees the new token after a successful refresh.
// ---------------------------------------------------------------------------

const mockState = {
  token: null as string | null,
  refresh_token: null as string | null,
  user: null as {
    id: string;
    name: string;
    email: string;
    created_at: string;
  } | null,
};

const mockSetAuth = vi.fn();
const mockClearAuth = vi.fn();

vi.mock('@/store/auth', () => ({
  useAuthStore: {
    getState: () => ({
      get token() {
        return mockState.token;
      },
      get refresh_token() {
        return mockState.refresh_token;
      },
      get user() {
        return mockState.user;
      },
      setAuth: mockSetAuth,
      clearAuth: mockClearAuth,
    }),
  },
}));

vi.mock('@/constants', () => ({
  ENV: { API_URL: 'http://localhost:5000' },
}));

// ---------------------------------------------------------------------------
// Mock global.fetch
// ---------------------------------------------------------------------------

const mockFetch = vi.fn();
global.fetch = mockFetch;

const makeResponse = (status: number, body: unknown) =>
  Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  });

const makeUser = () => ({
  id: '1',
  name: 'Test User',
  email: 'test@example.com',
  created_at: '2026-01-01T00:00:00Z',
});

// ---------------------------------------------------------------------------
// Reset mocks and state before each test.
// Note: vi.resetModules() is intentionally NOT used — the static import of
// @/store/auth in fetch.ts ensures both concurrent requests share the same
// module instance with no async timing issues. The module-level refreshPromise
// is always reset to null by the finally{} block after each apiFetch completes.
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.clearAllMocks();
  mockFetch.mockReset();

  // Re-apply state-updating implementations each time so the retry path in apiFetch
  // reads the correct updated token after a successful refresh.
  mockSetAuth.mockImplementation(
    (
      token: string,
      refresh_token: string,
      user: { id: string; name: string; email: string; created_at: string }
    ) => {
      mockState.token = token;
      mockState.refresh_token = refresh_token;
      mockState.user = user;
    }
  );
  mockClearAuth.mockImplementation(() => {
    mockState.token = null;
    mockState.refresh_token = null;
    mockState.user = null;
  });

  mockState.token = null;
  mockState.refresh_token = null;
  mockState.user = null;

  Object.defineProperty(window, 'location', {
    value: { href: '' },
    writable: true,
    configurable: true,
  });
});

// ---------------------------------------------------------------------------
// Base behavior
// ---------------------------------------------------------------------------

describe('apiFetch — base behavior', () => {
  it('test_successful_request_returns_parsed_json', async () => {
    mockFetch.mockReturnValueOnce(makeResponse(200, { id: '1', name: 'Test' }));
    const { apiFetch } = await import('../fetch');
    const result = await apiFetch('/users/1');
    expect(result).toEqual({ id: '1', name: 'Test' });
  });

  it('test_attaches_authorization_header_when_token_exists', async () => {
    mockState.token = 'access-abc';
    mockFetch.mockReturnValueOnce(makeResponse(200, {}));
    const { apiFetch } = await import('../fetch');
    await apiFetch('/users');
    expect(mockFetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer access-abc',
        }),
      })
    );
  });

  it('test_sets_content_type_json', async () => {
    mockFetch.mockReturnValueOnce(makeResponse(200, {}));
    const { apiFetch } = await import('../fetch');
    await apiFetch('/users', { method: 'POST', body: JSON.stringify({}) });
    expect(mockFetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
        }),
      })
    );
  });

  it('test_throws_error_with_message_from_response', async () => {
    mockFetch.mockReturnValueOnce(makeResponse(400, { message: 'Bad input' }));
    const { apiFetch } = await import('../fetch');
    await expect(apiFetch('/users')).rejects.toThrow('Bad input');
  });
});

// ---------------------------------------------------------------------------
// 401 interception — refresh succeeds
// ---------------------------------------------------------------------------

describe('apiFetch — 401 interception: refresh succeeds', () => {
  it('test_401_with_refresh_token_retries_after_refresh', async () => {
    const user = makeUser();
    mockState.token = 'expired-token';
    mockState.refresh_token = 'valid-refresh';
    mockState.user = user;

    mockFetch
      .mockReturnValueOnce(makeResponse(401, {})) // original request → 401
      .mockReturnValueOnce(makeResponse(200, { access_token: 'new-token' })) // refresh → 200
      .mockReturnValueOnce(makeResponse(200, { data: 'ok' })); // retry → 200

    const { apiFetch } = await import('../fetch');
    const result = await apiFetch('/protected');

    // Refresh endpoint was called with the refresh token
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/refresh'),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer valid-refresh',
        }),
      })
    );

    // setAuth was called with new access token + existing refresh token + user
    expect(mockSetAuth).toHaveBeenCalledWith(
      'new-token',
      'valid-refresh',
      user
    );

    // Retry used the new token
    const retryCall = mockFetch.mock.calls[2];
    expect((retryCall[1] as RequestInit).headers).toMatchObject({
      Authorization: 'Bearer new-token',
    });

    expect(result).toEqual({ data: 'ok' });
  });
});

// ---------------------------------------------------------------------------
// 401 interception — refresh fails
// ---------------------------------------------------------------------------

describe('apiFetch — 401 interception: refresh fails', () => {
  it('test_401_refresh_fails_clears_auth_and_redirects', async () => {
    mockState.token = 'expired-token';
    mockState.refresh_token = 'bad-refresh';
    mockState.user = makeUser();

    mockFetch
      .mockReturnValueOnce(makeResponse(401, {})) // original → 401
      .mockReturnValueOnce(makeResponse(401, {})); // refresh → 401 (fails)

    const { apiFetch } = await import('../fetch');

    await expect(apiFetch('/protected')).rejects.toThrow();

    expect(mockClearAuth).toHaveBeenCalled();
    expect(window.location.href).toBe('/login');
  });
});

// ---------------------------------------------------------------------------
// 401 interception — no refresh token
// ---------------------------------------------------------------------------

describe('apiFetch — 401 interception: no refresh token', () => {
  it('test_401_without_refresh_token_clears_auth_and_redirects', async () => {
    mockState.token = 'expired-token';
    mockState.refresh_token = null;

    mockFetch.mockReturnValueOnce(makeResponse(401, {}));

    const { apiFetch } = await import('../fetch');

    await expect(apiFetch('/protected')).rejects.toThrow();

    expect(mockClearAuth).toHaveBeenCalled();
    expect(window.location.href).toBe('/login');
  });
});

// ---------------------------------------------------------------------------
// 401 interception — concurrent deduplication
// ---------------------------------------------------------------------------

describe('apiFetch — 401 interception: concurrent deduplication', () => {
  it('test_concurrent_401s_deduplicate_refresh_call', async () => {
    const user = makeUser();
    mockState.token = 'expired-token';
    mockState.refresh_token = 'valid-refresh';
    mockState.user = user;

    // Route responses by URL+call-count so the test is robust to microtask
    // ordering differences between the two concurrent requests.
    const callsByUrl: Record<string, number> = {};
    mockFetch.mockImplementation((url: string) => {
      callsByUrl[url] = (callsByUrl[url] ?? 0) + 1;
      if (url.includes('/auth/refresh')) {
        return makeResponse(200, { access_token: 'new-token' });
      }
      return callsByUrl[url] === 1
        ? makeResponse(401, {})
        : makeResponse(200, { result: 'ok' });
    });

    const { apiFetch } = await import('../fetch');

    const [resultA, resultB] = await Promise.all([
      apiFetch('/a'),
      apiFetch('/b'),
    ]);

    // Refresh was called exactly once
    const refreshCalls = mockFetch.mock.calls.filter(call =>
      (call[0] as string).includes('/auth/refresh')
    );
    expect(refreshCalls).toHaveLength(1);

    // Both requests resolved successfully
    expect(resultA).toBeDefined();
    expect(resultB).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// 401 interception — infinite loop prevention
// ---------------------------------------------------------------------------

describe('apiFetch — 401 interception: infinite loop prevention', () => {
  it('test_refresh_endpoint_401_does_not_retry', async () => {
    mockState.token = 'expired-token';
    mockState.refresh_token = 'valid-refresh';

    mockFetch.mockReturnValueOnce(makeResponse(401, {}));

    const { apiFetch } = await import('../fetch');

    await expect(apiFetch('/api/auth/refresh')).rejects.toThrow();

    // Only one fetch call — no retry
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockClearAuth).toHaveBeenCalled();
    expect(window.location.href).toBe('/login');
  });
});
