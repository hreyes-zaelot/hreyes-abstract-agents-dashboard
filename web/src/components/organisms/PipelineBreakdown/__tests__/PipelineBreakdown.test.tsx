import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PipelineBreakdown } from '../PipelineBreakdown';

vi.mock('@/hooks/queries/useSpecPipeline', () => ({
  useSpecPipeline: vi.fn(),
}));

import { useSpecPipeline } from '@/hooks/queries/useSpecPipeline';

const mockUseSpecPipeline = vi.mocked(useSpecPipeline);

const makeSteps = (count: number, overrides?: Partial<{ status: string }>) =>
  Array.from({ length: count }, (_, i) => ({
    name: `step_${i}`,
    status: overrides?.status ?? 'success',
    inputTokens: 1000,
    outputTokens: 500,
    cost: 0.05,
    isCurrentStep: false,
  }));

const makePendingSteps = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    name: `pending_step_${i}`,
    status: 'pending',
    inputTokens: null,
    outputTokens: null,
    cost: null,
    isCurrentStep: false,
  }));

describe('PipelineBreakdown', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading skeletons while fetching', () => {
    mockUseSpecPipeline.mockReturnValue({
      steps: [],
      data: undefined,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(<PipelineBreakdown specId="sp-01" />);

    expect(
      screen.getByTestId('pipeline-breakdown-loading')
    ).toBeInTheDocument();
  });

  it('renders error state with retry option', () => {
    const mockRefetch = vi.fn();
    mockUseSpecPipeline.mockReturnValue({
      steps: [],
      data: undefined,
      isLoading: false,
      error: new Error('Network error'),
      refetch: mockRefetch,
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(<PipelineBreakdown specId="sp-01" />);

    expect(screen.getByTestId('pipeline-breakdown-error')).toBeInTheDocument();
    const retryBtn = screen.getByRole('button', { name: /retry/i });
    expect(retryBtn).toBeInTheDocument();
    fireEvent.click(retryBtn);
    expect(mockRefetch).toHaveBeenCalledOnce();
  });

  it('renders summary row and steps table on success', () => {
    const steps = makeSteps(14);
    mockUseSpecPipeline.mockReturnValue({
      steps,
      data: {
        pipeline_state: {
          step: 'plan',
          spec_id: 'sp-01',
          spec_name: 'Test',
          iteration: 1,
          status: 'completed',
          branch_name: 'main',
        },
        step_results: {},
        report: null,
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(<PipelineBreakdown specId="sp-01" />);

    expect(
      screen.getByTestId('pipeline-breakdown-summary')
    ).toBeInTheDocument();
    expect(screen.getByTestId('pipeline-breakdown-steps')).toBeInTheDocument();
    expect(screen.getAllByTestId('pipeline-step-row')).toHaveLength(14);
  });

  it('does not crash when pipeline data is null', () => {
    mockUseSpecPipeline.mockReturnValue({
      steps: [],
      data: undefined,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(<PipelineBreakdown specId="sp-01" />);

    expect(screen.getByTestId('pipeline-breakdown')).toBeInTheDocument();
  });

  it('handles empty steps array without crashing', () => {
    mockUseSpecPipeline.mockReturnValue({
      steps: [],
      data: {
        pipeline_state: null,
        step_results: {},
        report: null,
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(<PipelineBreakdown specId="sp-01" />);

    expect(
      screen.getByTestId('pipeline-breakdown-summary')
    ).toBeInTheDocument();
    expect(screen.queryByTestId('pipeline-step-row')).not.toBeInTheDocument();
  });

  it('handles partial data with completed, in-progress, and pending steps', () => {
    const completedSteps = makeSteps(5);
    const inProgressStep = {
      name: 'translate_ab_to_code',
      status: 'in_progress',
      inputTokens: 500,
      outputTokens: null,
      cost: null,
      isCurrentStep: true,
    };
    const pendingSteps = makePendingSteps(8);

    mockUseSpecPipeline.mockReturnValue({
      steps: [...completedSteps, inProgressStep, ...pendingSteps],
      data: {
        pipeline_state: {
          step: 'translate_ab_to_code',
          spec_id: 'sp-01',
          spec_name: 'Test',
          iteration: 1,
          status: 'in_progress',
          branch_name: 'main',
        },
        step_results: {},
        report: null,
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(<PipelineBreakdown specId="sp-01" />);

    expect(screen.getAllByTestId('pipeline-step-row')).toHaveLength(14);
  });

  it('failed step shows error indicator', () => {
    const failedStep = {
      name: 'lint_code',
      status: 'failed',
      inputTokens: 2000,
      outputTokens: 1000,
      cost: 0.1,
      isCurrentStep: false,
    };

    mockUseSpecPipeline.mockReturnValue({
      steps: [failedStep],
      data: {
        pipeline_state: null,
        step_results: {},
        report: null,
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(<PipelineBreakdown specId="sp-01" />);

    expect(screen.getAllByTestId('pipeline-step-row')).toHaveLength(1);
    expect(screen.getByText('Failed')).toBeInTheDocument();
  });

  it('execution report shows fallback when report data is missing', () => {
    mockUseSpecPipeline.mockReturnValue({
      steps: [],
      data: {
        pipeline_state: null,
        step_results: {},
        report: null,
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(<PipelineBreakdown specId="sp-01" />);

    expect(
      screen.getByText('No execution report available')
    ).toBeInTheDocument();
  });

  it('execution report renders when report data is available', () => {
    mockUseSpecPipeline.mockReturnValue({
      steps: [],
      data: {
        pipeline_state: null,
        step_results: {},
        report: 'Pipeline completed successfully',
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(<PipelineBreakdown specId="sp-01" />);

    expect(
      screen.getByText('Pipeline completed successfully')
    ).toBeInTheDocument();
  });

  it('summary row uses fallback values for null fields', () => {
    mockUseSpecPipeline.mockReturnValue({
      steps: makePendingSteps(3),
      data: {
        pipeline_state: null,
        step_results: {},
        report: null,
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(<PipelineBreakdown specId="sp-01" />);

    const summary = screen.getByTestId('pipeline-breakdown-summary');
    expect(summary).toBeInTheDocument();
    expect(summary.textContent).toContain('Pending');
  });

  it('shows empty state when specId is null', () => {
    mockUseSpecPipeline.mockReturnValue({
      steps: [],
      data: undefined,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(<PipelineBreakdown specId={null} />);

    expect(screen.getByTestId('pipeline-breakdown-empty')).toBeInTheDocument();
  });
});
