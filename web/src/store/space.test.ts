import { beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => {
  vi.resetModules();
  // Clear only the space store cookie to avoid interfering with other stores
  // biome-ignore lint/suspicious/noDocumentCookie: test setup requires direct cookie manipulation
  document.cookie = 'specrun-active-space=; path=/; max-age=0';
});

const makeSpace = () => ({
  id: 'space-1',
  name: 'My Project',
  solution_directory: null,
  pipeline_entry_point: null,
  environment_activation_command: 'source venv/bin/activate',
  selected_repository: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
});

describe('Space store', () => {
  it('initial state is null when no cookie exists', async () => {
    const { useSpaceStore } = await import('./space');
    expect(useSpaceStore.getState().activeSpace).toBeNull();
  });

  it('hydrates from cookie when present', async () => {
    const space = makeSpace();
    // biome-ignore lint/suspicious/noDocumentCookie: test requires direct cookie manipulation
    document.cookie = `specrun-active-space=${encodeURIComponent(JSON.stringify(space))}; path=/`;
    const { useSpaceStore } = await import('./space');
    expect(useSpaceStore.getState().activeSpace).toEqual(space);
  });

  it('setActiveSpace updates state and writes cookie', async () => {
    const { useSpaceStore } = await import('./space');
    const space = makeSpace();
    const cookieSpy = vi.spyOn(document, 'cookie', 'set');
    useSpaceStore.getState().setActiveSpace(space);
    expect(useSpaceStore.getState().activeSpace).toEqual(space);
    expect(cookieSpy).toHaveBeenCalledWith(
      expect.stringContaining('specrun-active-space=')
    );
    expect(cookieSpy).toHaveBeenCalledWith(expect.stringContaining('path=/'));
    expect(cookieSpy).toHaveBeenCalledWith(
      expect.stringContaining('SameSite=Lax')
    );
    cookieSpy.mockRestore();
  });

  it('clearActiveSpace clears state and deletes cookie', async () => {
    const { useSpaceStore } = await import('./space');
    const space = makeSpace();
    useSpaceStore.getState().setActiveSpace(space);
    const cookieSpy = vi.spyOn(document, 'cookie', 'set');
    useSpaceStore.getState().clearActiveSpace();
    expect(useSpaceStore.getState().activeSpace).toBeNull();
    expect(cookieSpy).toHaveBeenCalledWith(
      expect.stringContaining('max-age=0')
    );
    cookieSpy.mockRestore();
  });
});
