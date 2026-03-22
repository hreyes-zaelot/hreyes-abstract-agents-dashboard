import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/api/spaces', () => ({
  getSpaces: vi.fn(),
}));

vi.mock('@/store/auth', () => ({
  useAuthStore: vi.fn(),
}));

import { getSpaces } from '@/api/spaces';
import { useAuthStore } from '@/store/auth';
import { useSpaces } from '../useSpaces';

const makeSpace = () => ({
  id: 'space-1',
  name: 'Test Space',
  solution_directory: null,
  pipeline_entry_point: null,
  environment_activation_command: 'source venv/bin/activate',
  selected_repository: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
});

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
  return { wrapper: Wrapper, queryClient };
};

describe('useSpaces', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // biome-ignore lint/suspicious/noExplicitAny: test mock — only partial state needed
    vi.mocked(useAuthStore).mockImplementation((selector: any) =>
      selector({ token: 'test-token' })
    );
  });

  it('returns spaces on successful fetch', async () => {
    const space = makeSpace();
    vi.mocked(getSpaces).mockResolvedValue({
      ok: true,
      status: 200,
      data: [space],
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useSpaces(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([space]);
  });

  it('shows loading state initially', async () => {
    // Never-resolving promise simulates pending state
    vi.mocked(getSpaces).mockReturnValue(new Promise(() => {}));
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useSpaces(), { wrapper });
    expect(result.current.isPending).toBe(true);
  });

  it('shows error state on failure', async () => {
    vi.mocked(getSpaces).mockResolvedValue({
      ok: false,
      status: 500,
      data: null,
      error: 'Server error',
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useSpaces(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('is disabled when not authenticated', async () => {
    // biome-ignore lint/suspicious/noExplicitAny: test mock — only partial state needed
    vi.mocked(useAuthStore).mockImplementation((selector: any) =>
      selector({ token: null })
    );
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useSpaces(), { wrapper });
    // Query should not execute when token is null
    expect(result.current.isPending).toBe(true);
    expect(getSpaces).not.toHaveBeenCalled();
  });
});
