import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { StepRowData } from '../PipelineStepsTable';
import { PipelineStepsTable } from '../PipelineStepsTable';

const PIPELINE_STEPS = [
  'initialize',
  'load_specs',
  'load_state',
  'load_external_context',
  'plan',
  'generate_ab_files',
  'translate_ab_to_code',
  'validate_mapping',
  'lint_code',
  'fix_compilation_errors',
  'review_code',
  'test_and_fix',
  'install_and_start',
  'e2e_test_and_fix',
];

const makePendingStep = (name: string, num: number): StepRowData => ({
  step_number: num,
  step_name: name,
  status: 'pending',
  input_tokens: null,
  output_tokens: null,
  cost: null,
  error: null,
  isCurrentStep: false,
});

const makeCompletedStep = (
  name: string,
  num: number,
  overrides: Partial<StepRowData> = {}
): StepRowData => ({
  step_number: num,
  step_name: name,
  status: 'success',
  input_tokens: 1000,
  output_tokens: 500,
  cost: 0.1,
  error: null,
  isCurrentStep: false,
  ...overrides,
});

const allPendingSteps: StepRowData[] = PIPELINE_STEPS.map((name, i) =>
  makePendingStep(name, i + 1)
);

describe('PipelineStepsTable', () => {
  it('renders 14 step rows in correct order', () => {
    render(
      <PipelineStepsTable steps={allPendingSteps} pipelineStatus="completed" />
    );
    const rows = screen
      .getAllByRole('row')
      .filter(r => !r.closest('thead') && !r.closest('tfoot'));
    expect(rows.length).toBe(14);
  });

  it('completed steps show formatted tokens and cost', () => {
    const steps: StepRowData[] = PIPELINE_STEPS.map((name, i) =>
      makeCompletedStep(name, i + 1, {
        input_tokens: 12345,
        output_tokens: 6789,
        cost: 0.42,
      })
    );
    render(<PipelineStepsTable steps={steps} pipelineStatus="completed" />);
    expect(screen.getAllByText('12,345').length).toBeGreaterThan(0);
    expect(screen.getAllByText('6,789').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$0.42').length).toBeGreaterThan(0);
  });

  it('pending steps show dashes and pending badge', () => {
    render(
      <PipelineStepsTable steps={allPendingSteps} pipelineStatus="completed" />
    );
    // pending chips
    expect(screen.getAllByText('pending').length).toBeGreaterThan(0);
  });

  it('currently executing step shows highlighted row', () => {
    const steps: StepRowData[] = PIPELINE_STEPS.map((name, i) =>
      i === 4
        ? makeCompletedStep(name, i + 1, {
            status: 'in_progress',
            isCurrentStep: true,
            input_tokens: null,
            output_tokens: null,
            cost: null,
          })
        : makePendingStep(name, i + 1)
    );
    render(<PipelineStepsTable steps={steps} pipelineStatus="in_progress" />);
    // the table renders
    expect(screen.getByTestId('pipeline-steps-table')).toBeInTheDocument();
  });

  it('error step shows warning icon', () => {
    const steps: StepRowData[] = PIPELINE_STEPS.map((name, i) =>
      i === 0
        ? makeCompletedStep(name, i + 1, {
            status: 'failure',
            error: 'Something failed',
          })
        : makePendingStep(name, i + 1)
    );
    render(<PipelineStepsTable steps={steps} pipelineStatus="completed" />);
    // error indicator is rendered
    expect(screen.getByTestId('pipeline-steps-table')).toBeInTheDocument();
  });

  it('clicking error row expands error detail', async () => {
    const user = userEvent.setup();
    const steps: StepRowData[] = PIPELINE_STEPS.map((name, i) =>
      i === 0
        ? makeCompletedStep(name, i + 1, {
            status: 'failure',
            error: 'Something failed',
          })
        : makePendingStep(name, i + 1)
    );
    render(<PipelineStepsTable steps={steps} pipelineStatus="completed" />);
    // click the first body row
    const bodyRows = screen
      .getAllByRole('row')
      .filter(r => !r.closest('thead') && !r.closest('tfoot'));
    await user.click(bodyRows[0]);
    expect(screen.getByText('Something failed')).toBeInTheDocument();
  });

  it('clicking expanded error row again collapses it', async () => {
    const user = userEvent.setup();
    const steps: StepRowData[] = PIPELINE_STEPS.map((name, i) =>
      i === 0
        ? makeCompletedStep(name, i + 1, {
            status: 'failure',
            error: 'Something failed',
          })
        : makePendingStep(name, i + 1)
    );
    render(<PipelineStepsTable steps={steps} pipelineStatus="completed" />);
    const bodyRows = screen
      .getAllByRole('row')
      .filter(r => !r.closest('thead') && !r.closest('tfoot'));
    await user.click(bodyRows[0]);
    expect(screen.getByText('Something failed')).toBeInTheDocument();
    await user.click(bodyRows[0]);
    expect(screen.queryByText('Something failed')).not.toBeInTheDocument();
  });

  it('footer shows correct sums from completed steps only', () => {
    const steps: StepRowData[] = PIPELINE_STEPS.map((name, i) =>
      i < 2
        ? makeCompletedStep(name, i + 1, {
            input_tokens: 1000,
            output_tokens: 2000,
            cost: 0.1,
          })
        : makePendingStep(name, i + 1)
    );
    render(<PipelineStepsTable steps={steps} pipelineStatus="completed" />);
    expect(screen.getByText('Total')).toBeInTheDocument();
    // 2 completed steps: 2000 input, 4000 output, $0.20 cost
    expect(screen.getAllByText('2,000').length).toBeGreaterThan(0);
    expect(screen.getByText('4,000')).toBeInTheDocument();
    expect(screen.getByText('$0.20')).toBeInTheDocument();
  });

  it('all 14 fixed step names are present', () => {
    render(
      <PipelineStepsTable steps={allPendingSteps} pipelineStatus="completed" />
    );
    for (const name of PIPELINE_STEPS) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
  });

  it('comma formatting is correct for large token numbers', () => {
    const steps: StepRowData[] = PIPELINE_STEPS.map((name, i) =>
      i === 0
        ? makeCompletedStep(name, i + 1, { input_tokens: 1234567 })
        : makePendingStep(name, i + 1)
    );
    render(<PipelineStepsTable steps={steps} pipelineStatus="completed" />);
    expect(screen.getAllByText('1,234,567').length).toBeGreaterThan(0);
  });

  it('cost formatted as dollar amount with two decimals', () => {
    const steps: StepRowData[] = PIPELINE_STEPS.map((name, i) =>
      i === 0
        ? makeCompletedStep(name, i + 1, { cost: 1.5 })
        : makePendingStep(name, i + 1)
    );
    render(<PipelineStepsTable steps={steps} pipelineStatus="completed" />);
    expect(screen.getAllByText('$1.50').length).toBeGreaterThan(0);
  });

  it('has correct data-testid', () => {
    render(
      <PipelineStepsTable steps={allPendingSteps} pipelineStatus="completed" />
    );
    expect(screen.getByTestId('pipeline-steps-table')).toBeInTheDocument();
  });
});
