import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useBranches } from '../useBranches';

vi.mock('@/api/github', () => ({
  getBranches: vi.fn(),
}));

import { getBranches } from '@/api/github';

const mockGetBranches = vi.mocked(getBranches);

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
};

describe('useBranches', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches branches when enabled', async () => {
    mockGetBranches.mockResolvedValue({
      ok: true,
      status: 200,
      data: ['main', 'develop', 'feature/test'],
      error: null,
      details: null,
    });

    const wrapper = createWrapper();
    const { result } = renderHook(() => useBranches(true), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toHaveLength(3);
  });

  it('does not fetch when disabled', () => {
    const wrapper = createWrapper();
    const { result } = renderHook(() => useBranches(false), { wrapper });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
    expect(mockGetBranches).not.toHaveBeenCalled();
  });

  it('returns branch name array', async () => {
    const branches = ['main', 'develop', 'feature/test'];
    mockGetBranches.mockResolvedValue({
      ok: true,
      status: 200,
      data: branches,
      error: null,
      details: null,
    });

    const wrapper = createWrapper();
    const { result } = renderHook(() => useBranches(true), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toEqual(['main', 'develop', 'feature/test']);
  });

  it('handles error state', async () => {
    mockGetBranches.mockResolvedValue({
      ok: false,
      status: 500,
      data: null,
      error: 'Failed to fetch branches',
      details: null,
    });

    const wrapper = createWrapper();
    const { result } = renderHook(() => useBranches(true), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBeTruthy();
    expect(result.current.data).toBeUndefined();
  });
});
