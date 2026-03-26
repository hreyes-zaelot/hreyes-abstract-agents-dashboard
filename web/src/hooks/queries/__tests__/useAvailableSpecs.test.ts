import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/api/runs', () => ({
  getAvailableSpecs: vi.fn(),
}));

vi.mock('@/store/space', () => ({
  useSpaceStore: vi.fn(),
}));

import { getAvailableSpecs } from '@/api/runs';
import { useSpaceStore } from '@/store/space';
import { useAvailableSpecs } from '../useAvailableSpecs';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
  return { wrapper: Wrapper };
};

describe('useAvailableSpecs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches available specs for active space', async () => {
    vi.mocked(useSpaceStore).mockReturnValue({
      activeSpace: { id: 'space-1' },
    } as never);
    vi.mocked(getAvailableSpecs).mockResolvedValue({
      ok: true,
      status: 200,
      data: [
        { id: 'spec-1', title: 'Spec One' },
        { id: 'spec-2', title: 'Spec Two' },
      ],
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useAvailableSpecs(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(2);
    expect(result.current.data?.[0].id).toBe('spec-1');
  });

  it('throws when response is not ok', async () => {
    vi.mocked(useSpaceStore).mockReturnValue({
      activeSpace: { id: 'space-1' },
    } as never);
    vi.mocked(getAvailableSpecs).mockResolvedValue({
      ok: false,
      status: 500,
      data: null,
      error: 'Internal Server Error',
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useAvailableSpecs(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as Error).message).toBe(
      'Internal Server Error'
    );
  });

  it('passes currentRunId to the API function', async () => {
    vi.mocked(useSpaceStore).mockReturnValue({
      activeSpace: { id: 'space-1' },
    } as never);
    vi.mocked(getAvailableSpecs).mockResolvedValue({
      ok: true,
      status: 200,
      data: [{ id: 'spec-1', title: 'Spec One' }],
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useAvailableSpecs('run-42'), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getAvailableSpecs).toHaveBeenCalledWith('run-42');
  });

  it('includes current run own specs when currentRunId provided', async () => {
    vi.mocked(useSpaceStore).mockReturnValue({
      activeSpace: { id: 'space-1' },
    } as never);
    // API returns specs including those from current run (backend logic)
    vi.mocked(getAvailableSpecs).mockResolvedValue({
      ok: true,
      status: 200,
      data: [
        { id: 'spec-a', title: 'Spec A' },
        { id: 'spec-b', title: 'Spec B' },
      ],
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useAvailableSpecs('run-42'), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(2);
  });
});
