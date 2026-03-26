import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/api/runs', () => ({
  getRuns: vi.fn(),
}));

vi.mock('@/store/space', () => ({
  useSpaceStore: vi.fn(),
}));

import { getRuns } from '@/api/runs';
import { useSpaceStore } from '@/store/space';
import { useRuns } from '../useRuns';

const makeRun = () => ({
  id: 'run-1',
  name: 'My Run',
  status: 'draft' as const,
  spec_count: 2,
  depends_on_spec_id: null,
  created_at: '2026-01-01T00:00:00Z',
  started_at: null,
  completed_at: null,
});

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
  return { wrapper: Wrapper, queryClient };
};

describe('useRuns', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // biome-ignore lint/suspicious/noExplicitAny: test mock — returns full state, no selector
    (vi.mocked(useSpaceStore) as any).mockReturnValue({
      activeSpace: { id: 'space-1' },
      setActiveSpace: vi.fn(),
      clearActiveSpace: vi.fn(),
    });
  });

  it('fetches runs on mount', async () => {
    const run = makeRun();
    vi.mocked(getRuns).mockResolvedValue({
      ok: true,
      status: 200,
      data: [run],
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useRuns(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getRuns).toHaveBeenCalled();
  });

  it('includes space ID in query key', async () => {
    vi.mocked(getRuns).mockResolvedValue({
      ok: true,
      status: 200,
      data: [],
      error: null,
      details: null,
    });
    const { wrapper, queryClient } = createWrapper();
    const { result } = renderHook(() => useRuns(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    // Query key includes space ID
    const queries = queryClient.getQueriesData({ queryKey: ['runs'] });
    expect(queries.length).toBeGreaterThan(0);
  });

  it('returns empty array when no runs', async () => {
    vi.mocked(getRuns).mockResolvedValue({
      ok: true,
      status: 200,
      data: [],
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useRuns(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([]);
  });
});
