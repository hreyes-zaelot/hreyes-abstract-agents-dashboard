import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PipelineBreakdown } from '../PipelineBreakdown';

vi.mock('@/hooks/queries/useSpecPipeline', () => ({
  useSpecPipeline: vi.fn(),
}));

vi.mock('@/components/molecules/PipelineSummaryRow', () => ({
  PipelineSummaryRow: ({
    pipelineState,
    repositoryFullName,
  }: {
    pipelineState: unknown;
    repositoryFullName: string;
  }) => (
    <div data-testid="pipeline-summary-row" data-repo={repositoryFullName}>
      {JSON.stringify(pipelineState)}
    </div>
  ),
}));

vi.mock('@/components/molecules/PipelineStepsTable', () => ({
  PipelineStepsTable: ({
    steps,
    pipelineStatus,
  }: {
    steps: unknown[];
    pipelineStatus: string;
  }) => (
    <div data-testid="pipeline-steps-table" data-status={pipelineStatus}>
      {steps.length} steps
    </div>
  ),
}));

vi.mock('@/components/molecules/ExecutionReport', () => ({
  ExecutionReport: ({ report }: { report: unknown }) => (
    <div data-testid="execution-report">{JSON.stringify(report)}</div>
  ),
}));

import type { SpecPipelineDetail, StepRowData } from '@/api/github';
import { useSpecPipeline } from '@/hooks/queries/useSpecPipeline';

const mockPipelineState = {
  step: 'plan',
  spec_id: 'sp-01',
  spec_name: 'Feature Spec',
  iteration: 1,
  status: 'in_progress' as const,
  branch_name: 'spec/sp-01-feature',
};

const mockSteps: StepRowData[] = Array.from({ length: 14 }, (_, i) => ({
  number: i + 1,
  name: `step_${i + 1}`,
  status: 'pending' as const,
  inputTokens: null,
  outputTokens: null,
  cost: null,
  error: null,
  isCurrentStep: false,
}));

const mockData: SpecPipelineDetail = {
  pipeline_state: mockPipelineState,
  step_results: {},
  report: null,
};

describe('PipelineBreakdown', () => {
  it('renders loading skeletons when isLoading', () => {
    vi.mocked(useSpecPipeline).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: vi.fn(),
      steps: [],
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(
      <PipelineBreakdown specId="sp-01" repositoryFullName="acme/dashboard" />
    );

    expect(
      screen.queryByTestId('pipeline-summary-row')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('pipeline-steps-table')
    ).not.toBeInTheDocument();
  });

  it('renders error card when isError with retry button', () => {
    vi.mocked(useSpecPipeline).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: vi.fn(),
      steps: [],
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(
      <PipelineBreakdown specId="sp-01" repositoryFullName="acme/dashboard" />
    );

    expect(
      screen.getByText('Could not load pipeline data from GitHub')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Check your connection in Settings or try again later.')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });

  it('clicking retry calls refetch', async () => {
    const user = userEvent.setup();
    const refetch = vi.fn();
    vi.mocked(useSpecPipeline).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch,
      steps: [],
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(
      <PipelineBreakdown specId="sp-01" repositoryFullName="acme/dashboard" />
    );

    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it('renders PipelineSummaryRow and PipelineStepsTable on success', () => {
    vi.mocked(useSpecPipeline).mockReturnValue({
      data: mockData,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      steps: mockSteps,
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(
      <PipelineBreakdown specId="sp-01" repositoryFullName="acme/dashboard" />
    );

    expect(screen.getByTestId('pipeline-summary-row')).toBeInTheDocument();
    expect(screen.getByTestId('pipeline-steps-table')).toBeInTheDocument();
  });

  it('renders ExecutionReport when report data exists', () => {
    const dataWithReport: SpecPipelineDetail = {
      ...mockData,
      report: {
        started_at: '2026-03-20T10:00:00Z',
        completed_at: '2026-03-20T11:00:00Z',
        duration_seconds: 3600,
        status: 'completed',
        files_created: [],
        files_updated: [],
        token_usage: { input: 1000, output: 500, total: 1500 },
        tokens_by_skill: {},
      },
    };
    vi.mocked(useSpecPipeline).mockReturnValue({
      data: dataWithReport,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      steps: mockSteps,
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(
      <PipelineBreakdown specId="sp-01" repositoryFullName="acme/dashboard" />
    );

    expect(screen.getByTestId('execution-report')).toBeInTheDocument();
  });

  it('does not render ExecutionReport when report is null', () => {
    vi.mocked(useSpecPipeline).mockReturnValue({
      data: mockData,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      steps: mockSteps,
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(
      <PipelineBreakdown specId="sp-01" repositoryFullName="acme/dashboard" />
    );

    expect(screen.queryByTestId('execution-report')).not.toBeInTheDocument();
  });

  it('passes correct props to sub-components', () => {
    vi.mocked(useSpecPipeline).mockReturnValue({
      data: mockData,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      steps: mockSteps,
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(
      <PipelineBreakdown specId="sp-01" repositoryFullName="acme/dashboard" />
    );

    const summaryRow = screen.getByTestId('pipeline-summary-row');
    expect(summaryRow).toHaveAttribute('data-repo', 'acme/dashboard');
  });

  it('has correct data-testid', () => {
    vi.mocked(useSpecPipeline).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: vi.fn(),
      steps: [],
    } as unknown as ReturnType<typeof useSpecPipeline>);

    render(
      <PipelineBreakdown specId="sp-01" repositoryFullName="acme/dashboard" />
    );

    expect(screen.getByTestId('pipeline-breakdown')).toBeInTheDocument();
  });
});
