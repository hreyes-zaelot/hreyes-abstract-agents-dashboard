import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/api/specs', () => ({
  updateSpec: vi.fn(),
}));

import { updateSpec } from '@/api/specs';
import { useUpdateSpec } from '../useUpdateSpec';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
  return { wrapper: Wrapper, queryClient };
};

const mockSpec = {
  id: 'spec-123',
  title: 'Updated',
  content: 'Content',
  pipeline_status: null,
  iteration_count: 0,
  inner_steps_count: 0,
  cost: 0,
  created_at: '2026-03-20T10:00:00Z',
  owner_id: 'owner-001',
  branch_name: null,
  space_id: null,
  run_id: null,
  figma: null,
  sort: null,
  depends_on: null,
  is_editable: true,
};

describe('useUpdateSpec', () => {
  beforeEach(() => vi.clearAllMocks());

  it('calls updateSpec API with correct id and data', async () => {
    vi.mocked(updateSpec).mockResolvedValue({
      ok: true,
      status: 200,
      data: mockSpec,
      error: null,
      details: null,
    });

    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useUpdateSpec(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: 'spec-123',
        data: { title: 'Updated' },
      });
    });

    expect(updateSpec).toHaveBeenCalledWith('spec-123', { title: 'Updated' });
  });

  it("invalidates ['specs'] query key on success", async () => {
    vi.mocked(updateSpec).mockResolvedValue({
      ok: true,
      status: 200,
      data: mockSpec,
      error: null,
      details: null,
    });

    const { wrapper, queryClient } = createWrapper();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useUpdateSpec(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: 'spec-123',
        data: { title: 'Updated' },
      });
    });

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: ['specs'] })
      );
    });
  });

  it("invalidates ['spec', id] query key on success", async () => {
    vi.mocked(updateSpec).mockResolvedValue({
      ok: true,
      status: 200,
      data: mockSpec,
      error: null,
      details: null,
    });

    const { wrapper, queryClient } = createWrapper();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useUpdateSpec(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: 'spec-123',
        data: { title: 'Updated' },
      });
    });

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: ['spec', 'spec-123'] })
      );
    });
  });

  it('returns isPending=true while mutation is in progress', async () => {
    let resolveUpdate!: (value: unknown) => void;
    vi.mocked(updateSpec).mockReturnValue(
      new Promise(resolve => {
        resolveUpdate = resolve;
      }) as ReturnType<typeof updateSpec>
    );

    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useUpdateSpec(), { wrapper });

    act(() => {
      result.current.mutate({ id: 'spec-123', data: { title: 'Updated' } });
    });

    await waitFor(() => expect(result.current.isPending).toBe(true));

    act(() => {
      resolveUpdate({
        ok: true,
        status: 200,
        data: mockSpec,
        error: null,
        details: null,
      });
    });

    await waitFor(() => expect(result.current.isPending).toBe(false));
  });

  it('throws when response is not ok', async () => {
    vi.mocked(updateSpec).mockResolvedValue({
      ok: false,
      status: 400,
      data: null,
      error: 'Cannot edit spec',
      details: null,
    });

    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useUpdateSpec(), { wrapper });

    await act(async () => {
      await expect(
        result.current.mutateAsync({ id: 'spec-123', data: { title: 'Fail' } })
      ).rejects.toThrow('Cannot edit spec');
    });
  });
});
