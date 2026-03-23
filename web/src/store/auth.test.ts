import { beforeEach, describe, expect, it, vi } from 'vitest';

// Reset the store before each test
beforeEach(() => {
  vi.resetModules();
  // Explicitly clear known auth cookies to ensure reliable test isolation
  // biome-ignore lint/suspicious/noDocumentCookie: test setup requires direct cookie manipulation
  document.cookie = 'specrun-auth-token=; path=/; max-age=0';
  // biome-ignore lint/suspicious/noDocumentCookie: test setup requires direct cookie manipulation
  document.cookie = 'specrun-refresh-token=; path=/; max-age=0';
  // biome-ignore lint/suspicious/noDocumentCookie: test setup requires direct cookie manipulation
  document.cookie = 'specrun-user=; path=/; max-age=0';
});

const makeUser = () => ({
  id: '1',
  name: 'Alex',
  email: 'alex@acme.com',
  created_at: '2026-01-01T00:00:00Z',
});

describe('Auth store', () => {
  it('store initializes with all null fields and _hydrated false', async () => {
    const cookieSpy = vi.spyOn(document, 'cookie', 'get').mockReturnValue('');
    const { useAuthStore } = await import('./auth');
    cookieSpy.mockRestore();
    const state = useAuthStore.getState();
    expect(state.token).toBeNull();
    expect(state.refresh_token).toBeNull();
    expect(state.user).toBeNull();
    expect(state._hydrated).toBe(false);
  });

  it('hydrateAuthStore reads specrun-auth-token cookie and populates token', async () => {
    // biome-ignore lint/suspicious/noDocumentCookie: test requires direct cookie manipulation
    document.cookie = 'specrun-auth-token=persisted-token; path=/';
    const { useAuthStore, hydrateAuthStore } = await import('./auth');
    hydrateAuthStore();
    expect(useAuthStore.getState().token).toBe('persisted-token');
  });

  it('hydrateAuthStore reads specrun-refresh-token cookie and populates refresh_token', async () => {
    // biome-ignore lint/suspicious/noDocumentCookie: test requires direct cookie manipulation
    document.cookie = 'specrun-refresh-token=persisted-refresh; path=/';
    const { useAuthStore, hydrateAuthStore } = await import('./auth');
    hydrateAuthStore();
    expect(useAuthStore.getState().refresh_token).toBe('persisted-refresh');
  });

  it('hydrateAuthStore reads specrun-user cookie and populates user (JSON parsed)', async () => {
    const user = makeUser();
    // biome-ignore lint/suspicious/noDocumentCookie: test requires direct cookie manipulation
    document.cookie = `specrun-user=${JSON.stringify(user)}; path=/`;
    const { useAuthStore, hydrateAuthStore } = await import('./auth');
    hydrateAuthStore();
    expect(useAuthStore.getState().user?.email).toBe('alex@acme.com');
  });

  it('hydrateAuthStore sets _hydrated to true', async () => {
    const cookieSpy = vi.spyOn(document, 'cookie', 'get').mockReturnValue('');
    const { useAuthStore, hydrateAuthStore } = await import('./auth');
    cookieSpy.mockRestore();
    hydrateAuthStore();
    expect(useAuthStore.getState()._hydrated).toBe(true);
  });

  it('hydrateAuthStore leaves fields null when cookies are missing', async () => {
    const cookieSpy = vi.spyOn(document, 'cookie', 'get').mockReturnValue('');
    const { useAuthStore, hydrateAuthStore } = await import('./auth');
    cookieSpy.mockRestore();
    hydrateAuthStore();
    const state = useAuthStore.getState();
    expect(state.token).toBeNull();
    expect(state.refresh_token).toBeNull();
    expect(state.user).toBeNull();
    expect(state._hydrated).toBe(true);
  });

  it('setAuth stores token, refresh_token, and user in state', async () => {
    const { useAuthStore } = await import('./auth');
    useAuthStore.getState().setAuth('abc123', 'refresh456', makeUser());
    const state = useAuthStore.getState();
    expect(state.token).toBe('abc123');
    expect(state.refresh_token).toBe('refresh456');
    expect(state.user?.email).toBe('alex@acme.com');
  });

  it('setAuth writes specrun-auth-token cookie with access token', async () => {
    const { useAuthStore } = await import('./auth');
    const cookieSpy = vi.spyOn(document, 'cookie', 'set');
    useAuthStore.getState().setAuth('abc123', 'refresh456', makeUser());
    expect(cookieSpy).toHaveBeenCalledWith(
      expect.stringContaining('specrun-auth-token=abc123')
    );
    expect(cookieSpy).toHaveBeenCalledWith(expect.stringContaining('path=/'));
    expect(cookieSpy).toHaveBeenCalledWith(
      expect.stringContaining('SameSite=Lax')
    );
    cookieSpy.mockRestore();
  });

  it('setAuth writes specrun-refresh-token cookie with refresh token', async () => {
    const { useAuthStore } = await import('./auth');
    const cookieSpy = vi.spyOn(document, 'cookie', 'set');
    useAuthStore.getState().setAuth('abc123', 'refresh456', makeUser());
    expect(cookieSpy).toHaveBeenCalledWith(
      expect.stringContaining('specrun-refresh-token=refresh456')
    );
    expect(cookieSpy).toHaveBeenCalledWith(expect.stringContaining('path=/'));
    expect(cookieSpy).toHaveBeenCalledWith(
      expect.stringContaining('SameSite=Lax')
    );
    cookieSpy.mockRestore();
  });

  it('setAuth writes specrun-user cookie with JSON-stringified user', async () => {
    const { useAuthStore } = await import('./auth');
    const user = makeUser();
    const cookieSpy = vi.spyOn(document, 'cookie', 'set');
    useAuthStore.getState().setAuth('abc123', 'refresh456', user);
    expect(cookieSpy).toHaveBeenCalledWith(
      expect.stringContaining(`specrun-user=${JSON.stringify(user)}`)
    );
    expect(cookieSpy).toHaveBeenCalledWith(expect.stringContaining('path=/'));
    expect(cookieSpy).toHaveBeenCalledWith(
      expect.stringContaining('SameSite=Lax')
    );
    cookieSpy.mockRestore();
  });

  it('clearAuth resets all state to null', async () => {
    const { useAuthStore } = await import('./auth');
    useAuthStore.getState().setAuth('abc123', 'refresh456', makeUser());
    useAuthStore.getState().clearAuth();
    const state = useAuthStore.getState();
    expect(state.token).toBeNull();
    expect(state.refresh_token).toBeNull();
    expect(state.user).toBeNull();
  });

  it('clearAuth removes all three cookies by setting max-age=0', async () => {
    const { useAuthStore } = await import('./auth');
    useAuthStore.getState().setAuth('abc123', 'refresh456', makeUser());
    const cookieSpy = vi.spyOn(document, 'cookie', 'set');
    useAuthStore.getState().clearAuth();
    expect(cookieSpy).toHaveBeenCalledWith(
      expect.stringContaining('specrun-auth-token=')
    );
    expect(cookieSpy).toHaveBeenCalledWith(
      expect.stringContaining('max-age=0')
    );
    expect(cookieSpy).toHaveBeenCalledWith(
      expect.stringContaining('specrun-refresh-token=')
    );
    expect(cookieSpy).toHaveBeenCalledWith(
      expect.stringContaining('specrun-user=')
    );
    cookieSpy.mockRestore();
  });

  it('isAuthenticated returns true when token is set', async () => {
    const { useAuthStore } = await import('./auth');
    useAuthStore.getState().setAuth('token', 'refresh', makeUser());
    expect(useAuthStore.getState().isAuthenticated()).toBe(true);
  });

  it('isAuthenticated returns false when token is null', async () => {
    // Spy on the getter so hydrateAuthStore() sees no cookies regardless of
    // any prior cookie state (happy-dom's max-age=0 deletion is unreliable)
    const cookieSpy = vi.spyOn(document, 'cookie', 'get').mockReturnValue('');
    const { useAuthStore } = await import('./auth');
    cookieSpy.mockRestore();
    expect(useAuthStore.getState().isAuthenticated()).toBe(false);
  });
});
