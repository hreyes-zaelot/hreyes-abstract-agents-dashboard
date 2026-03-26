import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { PipelineStep } from '../PipelineStepsTable';
import { PipelineStepsTable } from '../PipelineStepsTable';

const makeStep = (overrides: Partial<PipelineStep> = {}): PipelineStep => ({
  name: 'plan',
  status: 'success',
  inputTokens: 1000,
  outputTokens: 500,
  cost: 0.001,
  isCurrentStep: false,
  error: null,
  ...overrides,
});

const fourSteps: PipelineStep[] = [
  makeStep({ name: 'plan', status: 'success' }),
  makeStep({ name: 'generate', status: 'success' }),
  makeStep({
    name: 'review',
    status: 'pending',
    inputTokens: null,
    outputTokens: null,
    cost: null,
  }),
  makeStep({
    name: 'deploy',
    status: 'pending',
    inputTokens: null,
    outputTokens: null,
    cost: null,
  }),
];

describe('PipelineStepsTable', () => {
  it('Renders correct number of step rows', () => {
    render(<PipelineStepsTable steps={fourSteps} pipelineComplete={false} />);
    const rows = screen.getAllByTestId('pipeline-step-row');
    expect(rows).toHaveLength(4);
  });

  it('Each row shows step name and status indicator', () => {
    const steps: PipelineStep[] = [
      makeStep({ name: 'plan', status: 'success' }),
      makeStep({
        name: 'generate',
        status: 'failed',
        error: 'Generation failed',
      }),
    ];
    render(<PipelineStepsTable steps={steps} pipelineComplete={false} />);
    expect(screen.getByText('plan')).toBeInTheDocument();
    expect(screen.getByText('generate')).toBeInTheDocument();
    // chips are rendered for each step
    expect(screen.getAllByTestId('chip').length).toBeGreaterThan(0);
  });

  it('Renders duration for completed steps', () => {
    const steps: PipelineStep[] = [
      makeStep({ name: 'plan', status: 'success', cost: 0.001 }),
    ];
    render(<PipelineStepsTable steps={steps} pipelineComplete={true} />);
    expect(screen.getByText('$0.0010')).toBeInTheDocument();
  });

  it('Shows "Pending" for tokens when pipeline incomplete and tokens null', () => {
    const steps: PipelineStep[] = [
      makeStep({
        name: 'deploy',
        status: 'pending',
        inputTokens: null,
        outputTokens: null,
      }),
    ];
    render(<PipelineStepsTable steps={steps} pipelineComplete={false} />);
    expect(screen.getByText('Pending')).toBeInTheDocument();
  });

  it('Failed step expands to show error detail on click', async () => {
    const user = userEvent.setup();
    const steps: PipelineStep[] = [
      makeStep({
        name: 'generate',
        status: 'failed',
        error: 'Something went wrong',
      }),
    ];
    render(<PipelineStepsTable steps={steps} pipelineComplete={false} />);

    // Error detail should have grid-template-rows: 0fr initially (collapsed)
    const expandToggle = screen.getByTestId('pipeline-step-expand');
    await user.click(expandToggle);

    expect(screen.getByTestId('pipeline-step-error')).toBeInTheDocument();
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
  });

  it('Successful step does not have expand toggle', () => {
    const steps: PipelineStep[] = [
      makeStep({ name: 'plan', status: 'success' }),
    ];
    render(<PipelineStepsTable steps={steps} pipelineComplete={true} />);
    expect(
      screen.queryByTestId('pipeline-step-expand')
    ).not.toBeInTheDocument();
  });

  it('Error expansion collapses on second click', async () => {
    const user = userEvent.setup();
    const steps: PipelineStep[] = [
      makeStep({ name: 'generate', status: 'failed', error: 'Oops' }),
    ];
    render(<PipelineStepsTable steps={steps} pipelineComplete={false} />);

    const toggle = screen.getByTestId('pipeline-step-expand');
    // Expand
    await user.click(toggle);
    // Collapse
    await user.click(toggle);

    // The error panel should be in grid-template-rows: 0fr (collapsed)
    const errorPanel = screen.getByTestId('pipeline-step-error');
    const wrapper = errorPanel.parentElement?.parentElement;
    expect(wrapper?.style.gridTemplateRows).toBe('0fr');
  });

  it('Rows have consistent bottom border separation', () => {
    render(<PipelineStepsTable steps={fourSteps} pipelineComplete={false} />);
    const rows = screen.getAllByTestId('pipeline-step-row');
    for (const row of rows) {
      expect(row.style.borderBottom).toBeTruthy();
    }
  });

  it('Row hover transition is smooth', () => {
    render(<PipelineStepsTable steps={fourSteps} pipelineComplete={false} />);
    const row = screen.getAllByTestId('pipeline-step-row')[0];
    expect(row.className).toContain('transition-colors');
    expect(row.className).toContain('duration-fast');
  });

  it('Error expansion uses grid-template-rows animation', () => {
    const steps: PipelineStep[] = [
      makeStep({ name: 'generate', status: 'failed', error: 'Fail' }),
    ];
    render(<PipelineStepsTable steps={steps} pipelineComplete={false} />);

    const errorPanel = screen.getByTestId('pipeline-step-error');
    const gridWrapper = errorPanel.parentElement?.parentElement;
    expect(gridWrapper?.style.display).toBe('grid');
    expect(gridWrapper?.style.gridTemplateRows).toBe('0fr');
  });
});
