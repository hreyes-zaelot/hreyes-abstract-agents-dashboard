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
  it('store initializes with null activeSpace and _hydrated false', async () => {
    const cookieSpy = vi.spyOn(document, 'cookie', 'get').mockReturnValue('');
    const { useSpaceStore } = await import('./space');
    cookieSpy.mockRestore();
    const state = useSpaceStore.getState();
    expect(state.activeSpace).toBeNull();
    expect(state._hydrated).toBe(false);
  });

  it('hydrateSpaceStore populates activeSpace from cookie', async () => {
    const space = makeSpace();
    // biome-ignore lint/suspicious/noDocumentCookie: test requires direct cookie manipulation
    document.cookie = `specrun-active-space=${encodeURIComponent(JSON.stringify(space))}; path=/`;
    const { useSpaceStore, hydrateSpaceStore } = await import('./space');
    hydrateSpaceStore();
    expect(useSpaceStore.getState().activeSpace).toEqual(space);
  });

  it('hydrateSpaceStore sets _hydrated to true', async () => {
    const cookieSpy = vi.spyOn(document, 'cookie', 'get').mockReturnValue('');
    const { useSpaceStore, hydrateSpaceStore } = await import('./space');
    cookieSpy.mockRestore();
    hydrateSpaceStore();
    expect(useSpaceStore.getState()._hydrated).toBe(true);
    expect(useSpaceStore.getState().activeSpace).toBeNull();
  });

  it('hydrateSpaceStore leaves activeSpace null when cookie is missing', async () => {
    const cookieSpy = vi.spyOn(document, 'cookie', 'get').mockReturnValue('');
    const { useSpaceStore, hydrateSpaceStore } = await import('./space');
    cookieSpy.mockRestore();
    hydrateSpaceStore();
    expect(useSpaceStore.getState().activeSpace).toBeNull();
    expect(useSpaceStore.getState()._hydrated).toBe(true);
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
