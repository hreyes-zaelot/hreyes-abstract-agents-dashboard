import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/api/runs', () => ({
  getRunProgress: vi.fn(),
}));

import { getRunProgress } from '@/api/runs';
import { useRunProgress } from '../useRunProgress';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
  return { wrapper: Wrapper };
};

describe('useRunProgress', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('polls when run status is running', () => {
    vi.mocked(getRunProgress).mockReturnValue(new Promise(() => {}));
    const { wrapper } = createWrapper();
    // Verify the hook is enabled and would poll at 60s interval
    const { result } = renderHook(() => useRunProgress('run-1', 'running'), {
      wrapper,
    });
    expect(result.current.isPending).toBe(true);
    expect(getRunProgress).toHaveBeenCalled();
  });

  it('stops polling when completed', () => {
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useRunProgress('run-1', 'completed'), {
      wrapper,
    });
    // enabled=false when not running, so no API call
    expect(result.current.isPending).toBe(true);
    expect(getRunProgress).not.toHaveBeenCalled();
  });

  it('stops polling when failed', () => {
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useRunProgress('run-1', 'failed'), {
      wrapper,
    });
    expect(result.current.isPending).toBe(true);
    expect(getRunProgress).not.toHaveBeenCalled();
  });

  it('returns per-spec statuses', async () => {
    vi.mocked(getRunProgress).mockResolvedValue({
      ok: true,
      status: 200,
      data: {
        run_status: 'running',
        specs: [
          { spec_id: 'spec-1', status: 'completed' },
          { spec_id: 'spec-2', status: 'active' },
          { spec_id: 'spec-3', status: 'pending' },
        ],
      },
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useRunProgress('run-1', 'running'), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.specs[0].status).toBe('completed');
    expect(result.current.data?.specs[1].status).toBe('active');
    expect(result.current.data?.specs[2].status).toBe('pending');
  });

  it('handles all specs pending when no branches exist yet', async () => {
    vi.mocked(getRunProgress).mockResolvedValue({
      ok: true,
      status: 200,
      data: {
        run_status: 'running',
        specs: [
          { spec_id: 'spec-1', status: 'pending' },
          { spec_id: 'spec-2', status: 'pending' },
        ],
      },
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useRunProgress('run-1', 'running'), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.run_status).toBe('running');
    expect(result.current.data?.specs.every(s => s.status === 'pending')).toBe(
      true
    );
  });

  it('correctly maps mixed spec statuses', async () => {
    vi.mocked(getRunProgress).mockResolvedValue({
      ok: true,
      status: 200,
      data: {
        run_status: 'running',
        specs: [
          { spec_id: 'spec-1', status: 'completed' },
          { spec_id: 'spec-2', status: 'active' },
          { spec_id: 'spec-3', status: 'failed' },
          { spec_id: 'spec-4', status: 'pending' },
        ],
      },
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useRunProgress('run-1', 'running'), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.specs[2].status).toBe('failed');
    expect(result.current.data?.specs[3].status).toBe('pending');
  });
});
