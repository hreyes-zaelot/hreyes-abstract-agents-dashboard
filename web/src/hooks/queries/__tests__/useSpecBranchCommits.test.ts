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
      file_metrics: {
        files_added: 5,
        files_modified: 2,
        files_deleted: 1,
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
      file_metrics: null,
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
      file_metrics: {
        files_added: 34,
        files_modified: 0,
        files_deleted: 0,
      },
    },
  ],
  summary: {
    files_added: 39,
    files_modified: 2,
    files_deleted: 1,
    total_tokens: 6559721,
    input_tokens: 5000000,
    output_tokens: 1559721,
    total_cost_usd: 4.69,
    tokens_by_skill: { plan: 494199, generate_ab_files: 686578 },
    report_file: null,
    pipeline_complete: true,
  },
};

describe('useSpecBranchCommits', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches commits when specId is provided', async () => {
    mockGetSpecBranchCommits.mockResolvedValue({
      ok: true,
      status: 200,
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
      status: 500,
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

  it('returns commits with file_metrics and summary with tokens_by_skill', async () => {
    mockGetSpecBranchCommits.mockResolvedValue({
      ok: true,
      status: 200,
      data: mockCommitsResponse,
      error: null,
      details: null,
    });

    const wrapper = createWrapper();
    const { result } = renderHook(() => useSpecBranchCommits('sp-01'), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.commits).toHaveLength(3);
    const pipelineCommit = result.current.data?.commits[0];
    expect(pipelineCommit?.file_metrics).toBeDefined();
    expect(pipelineCommit?.file_metrics?.files_added).toBe(5);
    expect(result.current.data?.summary.total_tokens).toBe(6559721);
    expect(result.current.data?.summary.tokens_by_skill?.plan).toBe(494199);
    expect(result.current.data?.summary.pipeline_complete).toBe(true);
  });

  it('passes parent_branch param when parentBranch is provided', async () => {
    mockGetSpecBranchCommits.mockResolvedValue({
      ok: true,
      status: 200,
      data: mockCommitsResponse,
      error: null,
      details: null,
    });

    const wrapper = createWrapper();
    const { result } = renderHook(() => useSpecBranchCommits('sp-01', 'main'), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockGetSpecBranchCommits).toHaveBeenCalledWith('sp-01', {
      parent_branch: 'main',
    });
  });

  it('does not pass parent_branch when parentBranch is undefined', async () => {
    mockGetSpecBranchCommits.mockResolvedValue({
      ok: true,
      status: 200,
      data: mockCommitsResponse,
      error: null,
      details: null,
    });

    const wrapper = createWrapper();
    const { result } = renderHook(() => useSpecBranchCommits('sp-01'), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockGetSpecBranchCommits).toHaveBeenCalledWith('sp-01');
  });

  it('returns null token fields when pipeline incomplete', async () => {
    const incompleteResponse: BranchCommitsResponse = {
      ...mockCommitsResponse,
      summary: {
        ...mockCommitsResponse.summary,
        pipeline_complete: false,
        total_tokens: null,
        input_tokens: null,
        output_tokens: null,
        total_cost_usd: null,
        tokens_by_skill: null,
      },
    };

    mockGetSpecBranchCommits.mockResolvedValue({
      ok: true,
      status: 200,
      data: incompleteResponse,
      error: null,
      details: null,
    });

    const wrapper = createWrapper();
    const { result } = renderHook(() => useSpecBranchCommits('sp-01'), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.summary.pipeline_complete).toBe(false);
    expect(result.current.data?.summary.total_tokens).toBeNull();
    expect(result.current.data?.summary.tokens_by_skill).toBeNull();
  });
});
