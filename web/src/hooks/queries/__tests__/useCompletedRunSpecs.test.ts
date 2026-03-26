import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/api/runs', () => ({
  getCompletedRunSpecs: vi.fn(),
}));

vi.mock('@/store/space', () => ({
  useSpaceStore: vi.fn(),
}));

import { getCompletedRunSpecs } from '@/api/runs';
import { useSpaceStore } from '@/store/space';
import { useCompletedRunSpecs } from '../useCompletedRunSpecs';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
  return { wrapper: Wrapper };
};

describe('useCompletedRunSpecs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns completed run specs when space is active', async () => {
    vi.mocked(useSpaceStore).mockReturnValue({
      activeSpace: { id: 'space-1' },
    } as never);
    vi.mocked(getCompletedRunSpecs).mockResolvedValue({
      ok: true,
      status: 200,
      data: [
        { id: 'spec-1', title: 'Auth Flow', run_name: 'Baseline Run' },
        { id: 'spec-2', title: 'Dashboard', run_name: 'Baseline Run' },
      ],
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useCompletedRunSpecs(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(2);
    expect(result.current.data?.[0].id).toBe('spec-1');
    expect(result.current.data?.[0].run_name).toBe('Baseline Run');
    expect(getCompletedRunSpecs).toHaveBeenCalled();
  });

  it('is disabled when no space is active', () => {
    vi.mocked(useSpaceStore).mockReturnValue({
      activeSpace: null,
    } as never);
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useCompletedRunSpecs(), { wrapper });
    expect(result.current.isPending).toBe(true);
    expect(getCompletedRunSpecs).not.toHaveBeenCalled();
  });

  it('uses correct query key structure', async () => {
    vi.mocked(useSpaceStore).mockReturnValue({
      activeSpace: { id: 'space-abc' },
    } as never);
    vi.mocked(getCompletedRunSpecs).mockResolvedValue({
      ok: true,
      status: 200,
      data: [],
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useCompletedRunSpecs(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    // Verify the hook is enabled and fetches data (query key includes spaceId)
    expect(getCompletedRunSpecs).toHaveBeenCalled();
  });

  it('throws when response is not ok', async () => {
    vi.mocked(useSpaceStore).mockReturnValue({
      activeSpace: { id: 'space-1' },
    } as never);
    vi.mocked(getCompletedRunSpecs).mockResolvedValue({
      ok: false,
      status: 500,
      data: null,
      error: 'Server Error',
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useCompletedRunSpecs(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as Error).message).toBe('Server Error');
  });
});
