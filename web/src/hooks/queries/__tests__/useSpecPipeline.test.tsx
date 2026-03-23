import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useSpecPipeline } from '../useSpecPipeline';

vi.mock('@/api/github', () => ({
  getSpecPipeline: vi.fn(),
}));

import { getSpecPipeline } from '@/api/github';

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

const mockPipelineState = {
  step: 'initialize',
  spec_id: 'sp-01',
  spec_name: 'Feature Spec',
  iteration: 1,
  status: 'completed' as const,
  branch_name: 'spec/sp-01-feature_sp-01-feature',
};

describe('useSpecPipeline', () => {
  it('returns loading state initially', async () => {
    vi.mocked(getSpecPipeline).mockImplementation(() => new Promise(() => {}));

    const { result } = renderHook(() => useSpecPipeline('sp-01'), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBeUndefined();
  });

  it('returns pipeline detail on success', async () => {
    const mockDetail = {
      pipeline_state: mockPipelineState,
      step_results: {
        initialize: {
          status: 'success' as const,
          next_step: 'load_specs',
          data: {},
          error: null,
          actual_tokens: 300,
          input_tokens: 100,
          output_tokens: 200,
          total_cost_usd: 0.05,
        },
      },
      report: null,
    };
    vi.mocked(getSpecPipeline).mockResolvedValue({
      ok: true,
      status: 200,
      error: null,
      details: null,
      data: mockDetail,
    });

    const { result } = renderHook(() => useSpecPipeline('sp-01'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data?.pipeline_state).toEqual(mockPipelineState);
    expect(result.current.data?.step_results).toBeDefined();
  });

  it('derived steps array has 14 entries in canonical order', async () => {
    vi.mocked(getSpecPipeline).mockResolvedValue({
      ok: true,
      status: 200,
      error: null,
      details: null,
      data: {
        pipeline_state: mockPipelineState,
        step_results: {},
        report: null,
      },
    });

    const { result } = renderHook(() => useSpecPipeline('sp-01'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.steps).toHaveLength(14);
    expect(result.current.steps[0].name).toBe('initialize');
    expect(result.current.steps[13].name).toBe('e2e_test_and_fix');
  });

  it('completed steps have status, tokens, and cost from step_results', async () => {
    vi.mocked(getSpecPipeline).mockResolvedValue({
      ok: true,
      status: 200,
      error: null,
      details: null,
      data: {
        pipeline_state: { ...mockPipelineState, step: 'load_specs' },
        step_results: {
          initialize: {
            status: 'success' as const,
            next_step: 'load_specs',
            data: {},
            error: null,
            actual_tokens: 300,
            input_tokens: 100,
            output_tokens: 200,
            total_cost_usd: 0.05,
          },
        },
        report: null,
      },
    });

    const { result } = renderHook(() => useSpecPipeline('sp-01'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    const initStep = result.current.steps[0];
    expect(initStep.status).toBe('success');
    expect(initStep.inputTokens).toBe(100);
    expect(initStep.outputTokens).toBe(200);
    expect(initStep.cost).toBe(0.05);
  });

  it('pending steps have null values', async () => {
    vi.mocked(getSpecPipeline).mockResolvedValue({
      ok: true,
      status: 200,
      error: null,
      details: null,
      data: {
        pipeline_state: {
          ...mockPipelineState,
          step: 'plan',
          status: 'in_progress' as const,
        },
        step_results: {},
        report: null,
      },
    });

    const { result } = renderHook(() => useSpecPipeline('sp-01'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    const e2eStep = result.current.steps[13];
    expect(e2eStep.status).toBe('pending');
    expect(e2eStep.inputTokens).toBeNull();
    expect(e2eStep.outputTokens).toBeNull();
    expect(e2eStep.cost).toBeNull();
    expect(e2eStep.isCurrentStep).toBe(false);
  });

  it('currently executing step is correctly identified when pipeline status is in_progress', async () => {
    vi.mocked(getSpecPipeline).mockResolvedValue({
      ok: true,
      status: 200,
      error: null,
      details: null,
      data: {
        pipeline_state: {
          ...mockPipelineState,
          step: 'plan',
          status: 'in_progress' as const,
        },
        step_results: {},
        report: null,
      },
    });

    const { result } = renderHook(() => useSpecPipeline('sp-01'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    const planStep = result.current.steps.find(s => s.name === 'plan');
    expect(planStep?.status).toBe('in_progress');
    expect(planStep?.isCurrentStep).toBe(true);

    const otherSteps = result.current.steps.filter(s => s.name !== 'plan');
    for (const step of otherSteps) {
      expect(step.isCurrentStep).toBe(false);
    }
  });

  it('disabled when specId is null', async () => {
    const { result } = renderHook(() => useSpecPipeline(null), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isFetching).toBe(false);
    expect(result.current.data).toBeUndefined();
  });
});
