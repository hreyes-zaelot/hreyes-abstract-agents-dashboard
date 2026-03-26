import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/api/runs', () => ({
  getRun: vi.fn(),
}));

import { getRun } from '@/api/runs';
import { useRun } from '../useRun';

const makeRunDetail = () => ({
  id: 'run-1',
  name: 'My Run',
  status: 'draft' as const,
  spec_count: 2,
  depends_on_spec_id: null,
  created_at: '2026-01-01T00:00:00Z',
  started_at: null,
  completed_at: null,
  specs: [
    {
      spec_id: 'spec-1',
      spec_title: 'Spec Alpha',
      position: 1,
      depends_on_spec_id: null,
      depends_on_spec_title: null,
      status: null,
    },
    {
      spec_id: 'spec-2',
      spec_title: 'Spec Beta',
      position: 2,
      depends_on_spec_id: 'spec-1',
      depends_on_spec_title: 'Spec Alpha',
      status: null,
    },
  ],
});

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
  return { wrapper: Wrapper };
};

describe('useRun', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches run detail when runId is provided', async () => {
    const run = makeRunDetail();
    vi.mocked(getRun).mockResolvedValue({
      ok: true,
      status: 200,
      data: run,
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useRun('run-1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getRun).toHaveBeenCalledWith('run-1');
  });

  it('is disabled when no runId', () => {
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useRun(null), { wrapper });
    expect(result.current.isPending).toBe(true);
    expect(getRun).not.toHaveBeenCalled();
  });

  it('returns specs in order', async () => {
    const run = makeRunDetail();
    vi.mocked(getRun).mockResolvedValue({
      ok: true,
      status: 200,
      data: run,
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useRun('run-1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.specs[0].position).toBe(1);
    expect(result.current.data?.specs[1].position).toBe(2);
  });
});
