import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FolderSpec, SpecListItem } from '@/api/specs';
import { useSpaceStore } from '@/store/space';
import { useCompletedSpecs } from '../useCompletedSpecs';
import { useMergedSpecs } from '../useMergedSpecs';
import { useSpecs } from '../useSpecs';
import { useSpecsFolder } from '../useSpecsFolder';

vi.mock('../useSpecs');
vi.mock('../useSpecsFolder');
vi.mock('../useCompletedSpecs');
vi.mock('@/store/space');

const makeWrapper = () => {
  const queryClient = new QueryClient();
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

const makeDbSpec = (
  id: string,
  overrides: Partial<SpecListItem> = {}
): SpecListItem => ({
  id,
  title: `Spec ${id}`,
  pipeline_status: null,
  iteration_count: 5,
  inner_steps_count: 3,
  cost: 1.5,
  created_at: '2026-03-20T10:00:00Z',
  owner_id: 'owner-001',
  branch_name: null,
  space_id: null,
  run_id: null,
  ...overrides,
});

const makeFolderSpec = (
  id: string,
  title = `Folder ${id}`,
  sort: number | null = null
): FolderSpec => ({ id, title, sort });

const mockUseSpecs = (pages: SpecListItem[][], overrides = {}) =>
  vi.mocked(useSpecs).mockReturnValue({
    data: { pages, pageParams: [] },
    isLoading: false,
    isError: false,
    error: null,
    fetchNextPage: vi.fn(),
    hasNextPage: false,
    isFetchingNextPage: false,
    ...overrides,
  } as unknown as ReturnType<typeof useSpecs>);

const mockUseSpecsFolder = (data: FolderSpec[] | undefined, overrides = {}) =>
  vi.mocked(useSpecsFolder).mockReturnValue({
    data,
    isLoading: false,
    isError: false,
    error: null,
    ...overrides,
  } as unknown as ReturnType<typeof useSpecsFolder>);

const mockUseCompletedSpecs = (data: string[] | undefined, overrides = {}) =>
  vi.mocked(useCompletedSpecs).mockReturnValue({
    data,
    isLoading: false,
    isError: false,
    error: null,
    ...overrides,
  } as unknown as ReturnType<typeof useCompletedSpecs>);

const mockUseSpaceStore = (spaceId: string | undefined) =>
  vi.mocked(useSpaceStore).mockReturnValue({
    activeSpace: spaceId
      ? {
          id: spaceId,
          name: 'Test Space',
          solution_directory: null,
          pipeline_entry_point: null,
          environment_activation_command: null,
          selected_repository: null,
          created_at: '',
          updated_at: '',
        }
      : null,
    _hydrated: true,
    setActiveSpace: vi.fn(),
    clearActiveSpace: vi.fn(),
  } as unknown as ReturnType<typeof useSpaceStore>);

describe('useMergedSpecs', () => {
  beforeEach(() => {
    mockUseSpecs([]);
    mockUseSpecsFolder([]);
    mockUseCompletedSpecs([]);
    mockUseSpaceStore('space-abc');
  });

  it('merges DB and folder specs, deduplicating by ID', () => {
    mockUseSpecs([[makeDbSpec('s1'), makeDbSpec('s2')]]);
    mockUseSpecsFolder([makeFolderSpec('s2'), makeFolderSpec('s3')]);

    const { result } = renderHook(() => useMergedSpecs(), {
      wrapper: makeWrapper(),
    });

    const dbIds = result.current.dbSpecPages.flat().map(s => s.id);
    expect(dbIds).toContain('s1');
    expect(dbIds).toContain('s2');
    expect(result.current.folderOnlySpecs).toHaveLength(1);
    expect(result.current.folderOnlySpecs[0].id).toBe('s3');
  });

  it('DB specs retain cost field', () => {
    mockUseSpecs([
      [
        makeDbSpec('s1', {
          cost: 1.5,
        }),
      ],
    ]);

    const { result } = renderHook(() => useMergedSpecs(), {
      wrapper: makeWrapper(),
    });

    const spec = result.current.dbSpecPages.flat()[0];
    expect(spec.source).toBe('db');
  });

  it('MergedSpecListItem does not include iteration_count or inner_steps_count', () => {
    mockUseSpecs([
      [
        makeDbSpec('s1', {
          iteration_count: 5,
          inner_steps_count: 3,
        }),
      ],
    ]);

    const { result } = renderHook(() => useMergedSpecs(), {
      wrapper: makeWrapper(),
    });

    const spec = result.current.dbSpecPages.flat()[0];
    expect(spec).not.toHaveProperty('iteration_count');
    expect(spec).not.toHaveProperty('inner_steps_count');
  });

  it('folder-only specs have null for DB-only fields', () => {
    mockUseSpecsFolder([makeFolderSpec('f1', 'Folder 1')]);

    const { result } = renderHook(() => useMergedSpecs(), {
      wrapper: makeWrapper(),
    });

    const spec = result.current.folderOnlySpecs[0];
    expect(spec.created_at).toBeNull();
    expect(spec.owner_id).toBeNull();
  });

  it('specs in completed set get pipeline_status done', () => {
    mockUseSpecs([[makeDbSpec('s1')]]);
    mockUseSpecsFolder([makeFolderSpec('s3')]);
    mockUseCompletedSpecs(['s1', 's3']);

    const { result } = renderHook(() => useMergedSpecs(), {
      wrapper: makeWrapper(),
    });

    expect(result.current.dbSpecPages.flat()[0].pipeline_status).toBe('done');
    expect(result.current.folderOnlySpecs[0].pipeline_status).toBe('done');
  });

  it('specs NOT in completed set get pipeline_status backlog', () => {
    mockUseSpecs([[makeDbSpec('s1'), makeDbSpec('s2')]]);
    mockUseCompletedSpecs(['s1']);

    const { result } = renderHook(() => useMergedSpecs(), {
      wrapper: makeWrapper(),
    });

    const flat = result.current.dbSpecPages.flat();
    expect(flat.find(s => s.id === 's1')?.pipeline_status).toBe('done');
    expect(flat.find(s => s.id === 's2')?.pipeline_status).toBe('backlog');
  });

  it('sorts folder-only specs by sort ascending, nulls last, then alphabetically by title', () => {
    mockUseSpecsFolder([
      makeFolderSpec('a', 'Zeta', 2),
      makeFolderSpec('b', 'Alpha', null),
      makeFolderSpec('c', 'Beta', 1),
      makeFolderSpec('d', 'Alpha', null),
    ]);

    const { result } = renderHook(() => useMergedSpecs(), {
      wrapper: makeWrapper(),
    });

    const ids = result.current.folderOnlySpecs.map(s => s.id);
    expect(ids[0]).toBe('c');
    expect(ids[1]).toBe('a');
    expect(ids.indexOf('b')).toBeLessThan(ids.indexOf('d'));
  });

  it('folder query failure returns empty folderOnlySpecs and no error', () => {
    mockUseSpecs([[makeDbSpec('s1')]]);
    mockUseSpecsFolder(undefined, { isError: true });

    const { result } = renderHook(() => useMergedSpecs(), {
      wrapper: makeWrapper(),
    });

    expect(result.current.folderOnlySpecs).toHaveLength(0);
    expect(result.current.dbSpecPages.flat()).toHaveLength(1);
    expect(result.current.isError).toBe(false);
  });

  it('completed query failure defaults all specs to backlog', () => {
    mockUseSpecs([[makeDbSpec('s1')]]);
    mockUseSpecsFolder([makeFolderSpec('f1')]);
    mockUseCompletedSpecs(undefined, { isError: true });

    const { result } = renderHook(() => useMergedSpecs(), {
      wrapper: makeWrapper(),
    });

    expect(result.current.dbSpecPages.flat()[0].pipeline_status).toBe(
      'backlog'
    );
    expect(result.current.folderOnlySpecs[0].pipeline_status).toBe('backlog');
  });

  it('DB query failure propagates error', () => {
    const error = new Error('DB failed');
    mockUseSpecs([], { isError: true, error });

    const { result } = renderHook(() => useMergedSpecs(), {
      wrapper: makeWrapper(),
    });

    expect(result.current.isError).toBe(true);
    expect(result.current.error).toBe(error);
  });

  it('DB specs have source db', () => {
    mockUseSpecs([[makeDbSpec('s1')]]);

    const { result } = renderHook(() => useMergedSpecs(), {
      wrapper: makeWrapper(),
    });

    expect(result.current.dbSpecPages.flat()[0].source).toBe('db');
  });

  it('folder-only specs have source folder-only', () => {
    mockUseSpecsFolder([makeFolderSpec('f1')]);

    const { result } = renderHook(() => useMergedSpecs(), {
      wrapper: makeWrapper(),
    });

    expect(result.current.folderOnlySpecs[0].source).toBe('folder-only');
  });

  it('isLoading is true while DB query is loading', () => {
    mockUseSpecs([], { isLoading: true });

    const { result } = renderHook(() => useMergedSpecs(), {
      wrapper: makeWrapper(),
    });

    expect(result.current.isLoading).toBe(true);
  });

  it('handles one query pending while others resolved', () => {
    mockUseSpecs([[makeDbSpec('s1')]]);
    mockUseSpecsFolder(undefined, { isLoading: true });
    mockUseCompletedSpecs(['s1']);

    const { result } = renderHook(() => useMergedSpecs(), {
      wrapper: makeWrapper(),
    });

    expect(result.current.dbSpecPages.flat()).toHaveLength(1);
    expect(result.current.dbSpecPages.flat()[0].pipeline_status).toBe('done');
    expect(result.current.folderOnlySpecs).toEqual([]);
    expect(result.current.isError).toBe(false);
  });

  it('handles all queries returning empty or undefined data', () => {
    mockUseSpecs([], { data: { pages: [], pageParams: [] } });
    mockUseSpecsFolder(undefined);
    mockUseCompletedSpecs(undefined);

    const { result } = renderHook(() => useMergedSpecs(), {
      wrapper: makeWrapper(),
    });

    expect(result.current.dbSpecPages).toEqual([]);
    expect(result.current.folderOnlySpecs).toEqual([]);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.isError).toBe(false);
  });

  it('handles partial matches between DB specs and folder specs', () => {
    mockUseSpecs([[makeDbSpec('s1'), makeDbSpec('s2')]]);
    mockUseSpecsFolder([
      makeFolderSpec('s2', 'Folder s2'),
      makeFolderSpec('s3', 'Folder s3'),
      makeFolderSpec('s4', 'Folder s4'),
    ]);

    const { result } = renderHook(() => useMergedSpecs(), {
      wrapper: makeWrapper(),
    });

    const dbIds = result.current.dbSpecPages.flat().map(s => s.id);
    expect(dbIds).toContain('s1');
    expect(dbIds).toContain('s2');
    const folderIds = result.current.folderOnlySpecs.map(s => s.id);
    expect(folderIds).toContain('s3');
    expect(folderIds).toContain('s4');
    expect(folderIds).not.toContain('s2');
  });

  it('empty states produce empty arrays and no loading or error', () => {
    const { result } = renderHook(() => useMergedSpecs(), {
      wrapper: makeWrapper(),
    });

    expect(result.current.dbSpecPages).toEqual([]);
    expect(result.current.folderOnlySpecs).toHaveLength(0);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.isError).toBe(false);
  });

  it('reads activeSpace from space store and passes spaceId to sub-hooks', () => {
    mockUseSpaceStore('space-abc');

    renderHook(() => useMergedSpecs(), { wrapper: makeWrapper() });

    expect(vi.mocked(useSpecs)).toHaveBeenCalledWith('space-abc');
    expect(vi.mocked(useSpecsFolder)).toHaveBeenCalledWith('space-abc');
    expect(vi.mocked(useCompletedSpecs)).toHaveBeenCalledWith('space-abc');
  });

  it('passes undefined spaceId when activeSpace is null', () => {
    mockUseSpaceStore(undefined);

    renderHook(() => useMergedSpecs(), { wrapper: makeWrapper() });

    expect(vi.mocked(useSpecs)).toHaveBeenCalledWith(undefined);
    expect(vi.mocked(useSpecsFolder)).toHaveBeenCalledWith(undefined);
    expect(vi.mocked(useCompletedSpecs)).toHaveBeenCalledWith(undefined);
  });

  it('when activeSpace changes sub-hooks receive the new spaceId', () => {
    mockUseSpaceStore('space-abc');

    const { rerender } = renderHook(() => useMergedSpecs(), {
      wrapper: makeWrapper(),
    });

    expect(vi.mocked(useSpecs)).toHaveBeenCalledWith('space-abc');

    mockUseSpaceStore('space-xyz');
    rerender();

    expect(vi.mocked(useSpecs)).toHaveBeenCalledWith('space-xyz');
    expect(vi.mocked(useSpecsFolder)).toHaveBeenCalledWith('space-xyz');
    expect(vi.mocked(useCompletedSpecs)).toHaveBeenCalledWith('space-xyz');
  });
});
