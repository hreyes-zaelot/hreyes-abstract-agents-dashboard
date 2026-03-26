import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SpecFileFromBranch } from '@/api/github/types';
import { useSpecBranchFile } from '../useSpecBranchFile';

vi.mock('@/api/github', () => ({
  getSpecFileFromBranch: vi.fn(),
}));

import { getSpecFileFromBranch } from '@/api/github';

const mockGetSpecFileFromBranch = vi.mocked(getSpecFileFromBranch);

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
};

const mockFoundResponse: SpecFileFromBranch = {
  found: true,
  file_path: 'specs/sp-15-auth-flow.spec',
  title: 'Auth Flow Spec',
  content: '# Auth Flow\n\nAs a user...',
  figmas: [{ name: 'Overview', url: 'https://figma.com/design/abc' }],
};

const mockNotFoundResponse: SpecFileFromBranch = {
  found: false,
  file_path: null,
  title: null,
  content: null,
  figmas: null,
};

describe('useSpecBranchFile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches spec file when branchName is provided', async () => {
    mockGetSpecFileFromBranch.mockResolvedValue({
      ok: true,
      status: 200,
      data: mockFoundResponse,
      error: null,
      details: null,
    });

    const wrapper = createWrapper();
    const { result } = renderHook(
      () => useSpecBranchFile('spec/sp-15-auth-flow_sp-15-auth-flow'),
      { wrapper }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.found).toBe(true);
    expect(result.current.data?.title).toBe('Auth Flow Spec');
    expect(result.current.data?.content).toBe('# Auth Flow\n\nAs a user...');
  });

  it('does not fetch when branchName is null', () => {
    const wrapper = createWrapper();
    const { result } = renderHook(() => useSpecBranchFile(null), { wrapper });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
    expect(mockGetSpecFileFromBranch).not.toHaveBeenCalled();
  });

  it('returns found=false when spec file not present on branch', async () => {
    mockGetSpecFileFromBranch.mockResolvedValue({
      ok: true,
      status: 404,
      data: mockNotFoundResponse,
      error: null,
      details: null,
    });

    const wrapper = createWrapper();
    const { result } = renderHook(
      () => useSpecBranchFile('spec/sp-15-auth-flow_sp-15-auth-flow'),
      { wrapper }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.found).toBe(false);
    expect(result.current.data?.title).toBeNull();
  });

  it('returns error state on API failure', async () => {
    mockGetSpecFileFromBranch.mockResolvedValue({
      ok: false,
      status: 500,
      data: null,
      error: 'Network error',
      details: null,
    });

    const wrapper = createWrapper();
    const { result } = renderHook(
      () => useSpecBranchFile('spec/sp-15-auth-flow_sp-15-auth-flow'),
      { wrapper }
    );

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBeTruthy();
    expect(result.current.data).toBeUndefined();
  });

  it('returns loading state initially', () => {
    mockGetSpecFileFromBranch.mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    const wrapper = createWrapper();
    const { result } = renderHook(
      () => useSpecBranchFile('spec/sp-15-auth-flow_sp-15-auth-flow'),
      { wrapper }
    );

    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBeUndefined();
  });

  it('returns figmas array when spec file has figma references', async () => {
    mockGetSpecFileFromBranch.mockResolvedValue({
      ok: true,
      status: 200,
      data: mockFoundResponse,
      error: null,
      details: null,
    });

    const wrapper = createWrapper();
    const { result } = renderHook(
      () => useSpecBranchFile('spec/sp-15-auth-flow_sp-15-auth-flow'),
      { wrapper }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.figmas).toHaveLength(1);
    expect(result.current.data?.figmas?.[0].name).toBe('Overview');
  });
});
