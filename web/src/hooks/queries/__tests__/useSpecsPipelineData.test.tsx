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

    const { result } = renderHook(
      () => useSpecsPipelineData(true, 'space-abc'),
      {
        wrapper: createWrapper(),
      }
    );

    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBeUndefined();
  });

  it('returns pipeline data map on success with token and cost fields', async () => {
    const mockData = {
      'sp-01': {
        step: 'plan',
        status: 'success',
        iteration: 1,
        total_tokens: 6559721,
        total_cost_usd: 4.69,
      },
      'sp-02': {
        step: 'load_state',
        status: 'in_progress',
        iteration: 2,
        total_tokens: null,
        total_cost_usd: null,
      },
    };
    vi.mocked(getSpecsPipelineData).mockResolvedValue({
      ok: true,
      status: 200,
      error: null,
      details: null,
      data: mockData,
    });

    const { result } = renderHook(
      () => useSpecsPipelineData(true, 'space-abc'),
      {
        wrapper: createWrapper(),
      }
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data?.['sp-01']).toBeDefined();
    expect(result.current.data?.['sp-02']).toBeDefined();
    expect(result.current.data?.['sp-01'].step).toBe('plan');
    expect(result.current.data?.['sp-01'].total_tokens).toBe(6559721);
    expect(result.current.data?.['sp-01'].total_cost_usd).toBe(4.69);
    expect(result.current.data?.['sp-02'].total_tokens).toBeNull();
    expect(result.current.data?.['sp-02'].total_cost_usd).toBeNull();
  });

  it('disabled when enabled is false', async () => {
    const { result } = renderHook(
      () => useSpecsPipelineData(false, 'space-abc'),
      {
        wrapper: createWrapper(),
      }
    );

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isFetching).toBe(false);
    expect(result.current.data).toBeUndefined();
  });

  it('data is keyed by spec_id', async () => {
    const mockData = {
      'sp-01': {
        step: 'plan',
        status: 'success',
        iteration: 1,
        total_tokens: 100,
        total_cost_usd: 0.1,
      },
      'sp-03': {
        step: 'initialize',
        status: 'success',
        iteration: 1,
        total_tokens: null,
        total_cost_usd: null,
      },
      'sp-07': {
        step: 'lint_code',
        status: 'in_progress',
        iteration: 3,
        total_tokens: null,
        total_cost_usd: null,
      },
    };
    vi.mocked(getSpecsPipelineData).mockResolvedValue({
      ok: true,
      status: 200,
      error: null,
      details: null,
      data: mockData,
    });

    const { result } = renderHook(
      () => useSpecsPipelineData(true, 'space-abc'),
      {
        wrapper: createWrapper(),
      }
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    const keys = Object.keys(result.current.data ?? {});
    expect(keys).toContain('sp-01');
    expect(keys).toContain('sp-03');
    expect(keys).toContain('sp-07');
    expect(keys).toHaveLength(3);
  });

  it('query key includes spaceId', () => {
    vi.mocked(getSpecsPipelineData).mockImplementation(
      () => new Promise(() => {})
    );

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    renderHook(() => useSpecsPipelineData(true, 'space-abc'), { wrapper });

    const cache = queryClient.getQueryCache().findAll();
    const query = cache.find(
      q =>
        JSON.stringify(q.queryKey) ===
        JSON.stringify(['github', 'pipeline', 'specs', 'space-abc'])
    );
    expect(query).toBeDefined();
  });

  it('query key includes undefined when spaceId is undefined', () => {
    vi.mocked(getSpecsPipelineData).mockImplementation(
      () => new Promise(() => {})
    );

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    renderHook(() => useSpecsPipelineData(true, undefined), { wrapper });

    const cache = queryClient.getQueryCache().findAll();
    const query = cache.find(
      q =>
        JSON.stringify(q.queryKey) ===
        JSON.stringify(['github', 'pipeline', 'specs', undefined])
    );
    expect(query).toBeDefined();
  });
});
