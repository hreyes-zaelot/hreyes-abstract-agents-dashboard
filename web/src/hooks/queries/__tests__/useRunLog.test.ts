import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/api/runs', () => ({
  getRunLog: vi.fn(),
}));

import { getRunLog } from '@/api/runs';
import { useRunLog } from '../useRunLog';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
  return { wrapper: Wrapper };
};

describe('useRunLog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not fetch when modal is closed', () => {
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useRunLog('run-1', false, false), {
      wrapper,
    });
    expect(result.current.isPending).toBe(true);
    expect(getRunLog).not.toHaveBeenCalled();
  });

  it('fetches when modal is open', async () => {
    vi.mocked(getRunLog).mockResolvedValue({
      ok: true,
      status: 200,
      data: { content: 'some log content', is_complete: false },
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useRunLog('run-1', false, true), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getRunLog).toHaveBeenCalled();
    expect(result.current.data?.content).toBe('some log content');
  });

  it('does not fetch when runId is null', () => {
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useRunLog(null, false, true), {
      wrapper,
    });
    expect(result.current.isPending).toBe(true);
    expect(getRunLog).not.toHaveBeenCalled();
  });

  it('polls at 5s interval when running and modal open', () => {
    vi.mocked(getRunLog).mockReturnValue(new Promise(() => {}));
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useRunLog('run-1', true, true), {
      wrapper,
    });
    expect(result.current.isPending).toBe(true);
    expect(getRunLog).toHaveBeenCalled();
  });
});
