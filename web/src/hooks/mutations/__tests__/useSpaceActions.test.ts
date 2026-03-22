import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/api/spaces', () => ({
  createSpace: vi.fn(),
  updateSpace: vi.fn(),
}));

import { createSpace, updateSpace } from '@/api/spaces';
import { useCreateSpace, useUpdateSpace } from '../useSpaceActions';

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
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
  return { wrapper: Wrapper, queryClient };
};

describe('useCreateSpace', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls createSpace API', async () => {
    const space = makeSpace();
    vi.mocked(createSpace).mockResolvedValue({
      ok: true,
      status: 201,
      data: space,
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useCreateSpace(), { wrapper });
    result.current.mutate({ name: 'Test' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(createSpace).toHaveBeenCalledWith({ name: 'Test' });
  });

  it('invalidates spaces query on success', async () => {
    const space = makeSpace();
    vi.mocked(createSpace).mockResolvedValue({
      ok: true,
      status: 201,
      data: space,
      error: null,
      details: null,
    });
    const { wrapper, queryClient } = createWrapper();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useCreateSpace(), { wrapper });
    result.current.mutate({ name: 'Test' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['spaces'] });
  });
});

describe('useUpdateSpace', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls updateSpace API', async () => {
    const space = makeSpace();
    vi.mocked(updateSpace).mockResolvedValue({
      ok: true,
      status: 200,
      data: space,
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useUpdateSpace(), { wrapper });
    result.current.mutate({ id: '123', body: { name: 'New Name' } });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(updateSpace).toHaveBeenCalledWith('123', { name: 'New Name' });
  });

  it('invalidates spaces query on success', async () => {
    const space = makeSpace();
    vi.mocked(updateSpace).mockResolvedValue({
      ok: true,
      status: 200,
      data: space,
      error: null,
      details: null,
    });
    const { wrapper, queryClient } = createWrapper();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useUpdateSpace(), { wrapper });
    result.current.mutate({ id: '123', body: { name: 'New Name' } });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['spaces'] });
  });
});
