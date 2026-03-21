import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useSpecsPipelineData } from '../useSpecsPipelineData';

vi.mock('@/api/github', () => ({
  getSpecsPipelineData: vi.fn(),
}));

import { getSpecsPipelineData } from '@/api/github';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useSpecsPipelineData', () => {
  it('returns loading state initially', async () => {
    vi.mocked(getSpecsPipelineData).mockImplementation(
      () => new Promise(() => {})
    );

    const { result } = renderHook(() => useSpecsPipelineData(true), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBeUndefined();
  });

  it('returns pipeline data map on success', async () => {
    const mockData = {
      'sp-01': { step: 'plan', status: 'success', iteration: 1 },
      'sp-02': { step: 'load_state', status: 'in_progress', iteration: 2 },
    };
    vi.mocked(getSpecsPipelineData).mockResolvedValue({
      ok: true,
      status: 200,
      error: null,
      details: null,
      data: mockData,
    });

    const { result } = renderHook(() => useSpecsPipelineData(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data?.['sp-01']).toBeDefined();
    expect(result.current.data?.['sp-02']).toBeDefined();
    expect(result.current.data?.['sp-01'].step).toBe('plan');
    expect(result.current.data?.['sp-02'].iteration).toBe(2);
  });

  it('disabled when enabled is false', async () => {
    const { result } = renderHook(() => useSpecsPipelineData(false), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isFetching).toBe(false);
    expect(result.current.data).toBeUndefined();
  });

  it('data is keyed by spec_id', async () => {
    const mockData = {
      'sp-01': { step: 'plan', status: 'success', iteration: 1 },
      'sp-03': { step: 'initialize', status: 'success', iteration: 1 },
      'sp-07': { step: 'lint_code', status: 'in_progress', iteration: 3 },
    };
    vi.mocked(getSpecsPipelineData).mockResolvedValue({
      ok: true,
      status: 200,
      error: null,
      details: null,
      data: mockData,
    });

    const { result } = renderHook(() => useSpecsPipelineData(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    const keys = Object.keys(result.current.data ?? {});
    expect(keys).toContain('sp-01');
    expect(keys).toContain('sp-03');
    expect(keys).toContain('sp-07');
    expect(keys).toHaveLength(3);
  });
});
