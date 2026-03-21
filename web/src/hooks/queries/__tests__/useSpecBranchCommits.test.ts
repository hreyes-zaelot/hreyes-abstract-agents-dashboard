import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BranchCommitsResponse } from '@/api/github/types';
import { useSpecBranchCommits } from '../useSpecBranchCommits';

vi.mock('@/api/github', () => ({
  getSpecBranchCommits: vi.fn(),
}));

import { getSpecBranchCommits } from '@/api/github';

const mockGetSpecBranchCommits = vi.mocked(getSpecBranchCommits);

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
};

const mockCommitsResponse: BranchCommitsResponse = {
  commits: [
    {
      sha: 'abc1',
      message: '[SUCCESS] plan - 35 files',
      author: 'testuser',
      date: '2026-03-20T10:00:00Z',
      is_pipeline_step: true,
      parsed_status: 'SUCCESS',
      parsed_step_name: 'plan',
      parsed_description: '35 files',
      metrics: {
        files_added: 5,
        files_modified: 2,
        files_deleted: 1,
        input_tokens: 1000,
        output_tokens: 500,
        total_cost_usd: 0.015,
      },
    },
    {
      sha: 'abc2',
      message: 'Initial commit',
      author: 'testuser',
      date: '2026-03-19T09:00:00Z',
      is_pipeline_step: false,
      parsed_status: null,
      parsed_step_name: null,
      parsed_description: null,
      metrics: null,
    },
    {
      sha: 'abc3',
      message: '[SUCCESS] generate_ab_files - 34 ab files generated',
      author: 'testuser',
      date: '2026-03-18T08:00:00Z',
      is_pipeline_step: true,
      parsed_status: 'SUCCESS',
      parsed_step_name: 'generate_ab_files',
      parsed_description: '34 ab files generated',
      metrics: {
        files_added: 34,
        files_modified: 0,
        files_deleted: 0,
        input_tokens: 2000,
        output_tokens: 1000,
        total_cost_usd: 0.03,
      },
    },
  ],
  summary: {
    files_added: 5,
    files_modified: 2,
    files_deleted: 1,
    total_input_tokens: 3000,
    total_output_tokens: 1500,
    total_cost_usd: 1.23,
  },
};

describe('useSpecBranchCommits', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches commits when specId is provided', async () => {
    mockGetSpecBranchCommits.mockResolvedValue({
      ok: true,
      data: mockCommitsResponse,
      error: null,
      details: null,
    });

    const wrapper = createWrapper();
    const { result } = renderHook(() => useSpecBranchCommits('sp-01'), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.commits).toBeDefined();
    expect(result.current.data?.summary).toBeDefined();
  });

  it('does not fetch when specId is null', () => {
    const wrapper = createWrapper();
    const { result } = renderHook(() => useSpecBranchCommits(null), {
      wrapper,
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
    expect(mockGetSpecBranchCommits).not.toHaveBeenCalled();
  });

  it('returns loading state initially', () => {
    mockGetSpecBranchCommits.mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    const wrapper = createWrapper();
    const { result } = renderHook(() => useSpecBranchCommits('sp-01'), {
      wrapper,
    });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBeUndefined();
  });

  it('returns error state on failure', async () => {
    mockGetSpecBranchCommits.mockResolvedValue({
      ok: false,
      data: null,
      error: 'Network error',
      details: null,
    });

    const wrapper = createWrapper();
    const { result } = renderHook(() => useSpecBranchCommits('sp-01'), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBeTruthy();
    expect(result.current.data).toBeUndefined();
  });

  it('returns commits and summary on success', async () => {
    const response: BranchCommitsResponse = {
      ...mockCommitsResponse,
      summary: {
        ...mockCommitsResponse.summary,
        files_added: 5,
        total_cost_usd: 1.23,
      },
    };

    mockGetSpecBranchCommits.mockResolvedValue({
      ok: true,
      data: response,
      error: null,
      details: null,
    });

    const wrapper = createWrapper();
    const { result } = renderHook(() => useSpecBranchCommits('sp-01'), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.commits).toHaveLength(3);
    expect(result.current.data?.summary.files_added).toBe(5);
    expect(result.current.data?.summary.total_cost_usd).toBe(1.23);
  });
});
