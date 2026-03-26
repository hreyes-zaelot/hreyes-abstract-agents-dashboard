import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/api/runs', () => ({
  createRun: vi.fn(),
  updateRun: vi.fn(),
  deleteRun: vi.fn(),
  executeRun: vi.fn(),
}));

import { createRun, deleteRun, executeRun, updateRun } from '@/api/runs';
import {
  useCreateRun,
  useDeleteRun,
  useExecuteRun,
  useUpdateRun,
} from '../useRunActions';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
  return { wrapper: Wrapper, queryClient };
};

describe('useCreateRun', () => {
  beforeEach(() => vi.clearAllMocks());

  it('calls createRun and resolves on success', async () => {
    vi.mocked(createRun).mockResolvedValue({
      ok: true,
      status: 201,
      data: {
        id: 'run-1',
        name: 'My Run',
        status: 'draft',
        specs: [],
        spec_count: 0,
        depends_on_spec_id: null,
        started_at: null,
        completed_at: null,
        created_at: '',
      },
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useCreateRun(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        name: 'My Run',
        spec_ids: [],
        depends_on_spec_id: null,
      });
    });
    expect(createRun).toHaveBeenCalledWith({
      name: 'My Run',
      spec_ids: [],
      depends_on_spec_id: null,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it('includes depends_on_spec_id in payload', async () => {
    vi.mocked(createRun).mockResolvedValue({
      ok: true,
      status: 201,
      data: {
        id: 'run-1',
        name: 'Run X',
        status: 'draft',
        specs: [],
        spec_count: 0,
        depends_on_spec_id: 'completed-spec-1',
        started_at: null,
        completed_at: null,
        created_at: '',
      },
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useCreateRun(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        name: 'Run X',
        spec_ids: ['s1', 's2'],
        depends_on_spec_id: 'completed-spec-1',
      });
    });
    expect(createRun).toHaveBeenCalledWith({
      name: 'Run X',
      spec_ids: ['s1', 's2'],
      depends_on_spec_id: 'completed-spec-1',
    });
  });

  it('invalidates completed-run-specs query on success', async () => {
    vi.mocked(createRun).mockResolvedValue({
      ok: true,
      status: 201,
      data: {
        id: 'run-1',
        name: 'My Run',
        status: 'draft',
        specs: [],
        spec_count: 0,
        depends_on_spec_id: null,
        started_at: null,
        completed_at: null,
        created_at: '',
      },
      error: null,
      details: null,
    });
    const { wrapper, queryClient } = createWrapper();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useCreateRun(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        name: 'My Run',
        spec_ids: [],
        depends_on_spec_id: null,
      });
    });
    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: ['completed-run-specs'] })
      );
    });
  });

  it('throws when response is not ok', async () => {
    vi.mocked(createRun).mockResolvedValue({
      ok: false,
      status: 400,
      data: null,
      error: 'Bad Request',
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useCreateRun(), { wrapper });
    await act(async () => {
      await expect(
        result.current.mutateAsync({
          name: '',
          spec_ids: [],
          depends_on_spec_id: null,
        })
      ).rejects.toThrow('Bad Request');
    });
  });
});

describe('useUpdateRun', () => {
  beforeEach(() => vi.clearAllMocks());

  it('calls updateRun with id and body', async () => {
    vi.mocked(updateRun).mockResolvedValue({
      ok: true,
      status: 200,
      data: {
        id: 'run-1',
        name: 'Updated',
        status: 'draft',
        specs: [],
        spec_count: 0,
        depends_on_spec_id: null,
        started_at: null,
        completed_at: null,
        created_at: '',
      },
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useUpdateRun(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        id: 'run-1',
        body: { name: 'Updated' },
      });
    });
    expect(updateRun).toHaveBeenCalledWith('run-1', { name: 'Updated' });
  });

  it('includes depends_on_spec_id in update payload', async () => {
    vi.mocked(updateRun).mockResolvedValue({
      ok: true,
      status: 200,
      data: {
        id: 'run-1',
        name: 'Updated',
        status: 'draft',
        specs: [],
        spec_count: 0,
        depends_on_spec_id: 'completed-spec-2',
        started_at: null,
        completed_at: null,
        created_at: '',
      },
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useUpdateRun(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        id: 'run-1',
        body: { depends_on_spec_id: 'completed-spec-2' },
      });
    });
    expect(updateRun).toHaveBeenCalledWith('run-1', {
      depends_on_spec_id: 'completed-spec-2',
    });
  });

  it('invalidates completed-run-specs query on success', async () => {
    vi.mocked(updateRun).mockResolvedValue({
      ok: true,
      status: 200,
      data: {
        id: 'run-1',
        name: 'Updated',
        status: 'draft',
        specs: [],
        spec_count: 0,
        depends_on_spec_id: null,
        started_at: null,
        completed_at: null,
        created_at: '',
      },
      error: null,
      details: null,
    });
    const { wrapper, queryClient } = createWrapper();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useUpdateRun(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ id: 'run-1', body: {} });
    });
    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: ['completed-run-specs'] })
      );
    });
  });
});

describe('useDeleteRun', () => {
  beforeEach(() => vi.clearAllMocks());

  it('calls deleteRun with id', async () => {
    vi.mocked(deleteRun).mockResolvedValue({
      ok: true,
      status: 204,
      data: null,
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useDeleteRun(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync('run-1');
    });
    expect(deleteRun).toHaveBeenCalledWith('run-1');
  });
});

describe('useExecuteRun', () => {
  beforeEach(() => vi.clearAllMocks());

  it('calls executeRun with id', async () => {
    vi.mocked(executeRun).mockResolvedValue({
      ok: true,
      status: 200,
      data: null,
      error: null,
      details: null,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useExecuteRun(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync('run-1');
    });
    expect(executeRun).toHaveBeenCalledWith('run-1');
  });
});
