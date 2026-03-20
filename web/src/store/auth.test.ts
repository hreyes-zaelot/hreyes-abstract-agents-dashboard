import { beforeEach, describe, expect, it, vi } from 'vitest';

// Reset the store before each test
beforeEach(() => {
  vi.resetModules();
});

const makeUser = () => ({
  id: '1',
  name: 'Alex',
  email: 'alex@acme.com',
  created_at: '2026-01-01T00:00:00Z',
});

describe('Auth store', () => {
  it('initial state has null token, null refresh_token, and null user', async () => {
    const { useAuthStore } = await import('./auth');
    const state = useAuthStore.getState();
    expect(state.token).toBeNull();
    expect(state.refresh_token).toBeNull();
    expect(state.user).toBeNull();
  });

  it('setAuth stores token, refresh_token, and user in state', async () => {
    const { useAuthStore } = await import('./auth');
    useAuthStore.getState().setAuth('abc123', 'refresh456', makeUser());
    const state = useAuthStore.getState();
    expect(state.token).toBe('abc123');
    expect(state.refresh_token).toBe('refresh456');
    expect(state.user?.email).toBe('alex@acme.com');
  });

  it('setAuth writes specrun-auth-token cookie with access token only', async () => {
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

  it('clearAuth resets all state to null', async () => {
    const { useAuthStore } = await import('./auth');
    useAuthStore.getState().setAuth('abc123', 'refresh456', makeUser());
    useAuthStore.getState().clearAuth();
    const state = useAuthStore.getState();
    expect(state.token).toBeNull();
    expect(state.refresh_token).toBeNull();
    expect(state.user).toBeNull();
  });

  it('clearAuth removes cookie by setting max-age=0', async () => {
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
    cookieSpy.mockRestore();
  });

  it('isAuthenticated returns true when token is set', async () => {
    const { useAuthStore } = await import('./auth');
    useAuthStore.getState().setAuth('token', 'refresh', makeUser());
    expect(useAuthStore.getState().isAuthenticated()).toBe(true);
  });

  it('isAuthenticated returns false when token is null', async () => {
    const { useAuthStore } = await import('./auth');
    expect(useAuthStore.getState().isAuthenticated()).toBe(false);
  });
});
