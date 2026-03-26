import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ExecutionSummary } from '../ExecutionReport';
import { ExecutionReport } from '../ExecutionReport';

const mockSummary: ExecutionSummary = {
  totalDuration: '5m 30s',
  status: 'completed',
  stepsCompleted: 10,
  totalSteps: 14,
};

const mockTokensByStep: Record<string, number> = {
  plan: 100000,
  generate: 250000,
};

describe('ExecutionReport', () => {
  it('Renders all three section headings', () => {
    render(
      <ExecutionReport
        summary={mockSummary}
        tokensByStep={mockTokensByStep}
        totalCost={4.69}
      />
    );
    expect(screen.getByText('Execution Summary')).toBeInTheDocument();
    expect(screen.getByText('Token Usage')).toBeInTheDocument();
    expect(screen.getByText('Cost')).toBeInTheDocument();
  });

  it('Renders summary key-value pairs', () => {
    render(
      <ExecutionReport
        summary={mockSummary}
        tokensByStep={mockTokensByStep}
        totalCost={4.69}
      />
    );
    const summarySection = screen.getByTestId('execution-report-summary');
    expect(summarySection).toHaveTextContent('5m 30s');
    expect(summarySection).toHaveTextContent('completed');
    expect(summarySection).toHaveTextContent('10/14');
  });

  it('Renders token breakdown by step', () => {
    render(
      <ExecutionReport
        summary={mockSummary}
        tokensByStep={mockTokensByStep}
        totalCost={4.69}
      />
    );
    const tokensSection = screen.getByTestId('execution-report-tokens');
    expect(tokensSection).toHaveTextContent('plan');
    expect(tokensSection).toHaveTextContent('100,000');
    expect(tokensSection).toHaveTextContent('generate');
    expect(tokensSection).toHaveTextContent('250,000');
  });

  it('Renders total token row with emphasis', () => {
    render(
      <ExecutionReport
        summary={mockSummary}
        tokensByStep={mockTokensByStep}
        totalCost={4.69}
      />
    );
    const tokensSection = screen.getByTestId('execution-report-tokens');
    // Total row should show sum: 350,000
    expect(tokensSection).toHaveTextContent('350,000');
    // The total row has a top border separator
    const totalRow = tokensSection.querySelector('[style*="border-top"]');
    expect(totalRow).not.toBeNull();
  });

  it('Formats cost as currency', () => {
    render(
      <ExecutionReport
        summary={mockSummary}
        tokensByStep={mockTokensByStep}
        totalCost={4.69}
      />
    );
    const costSection = screen.getByTestId('execution-report-cost');
    expect(costSection).toHaveTextContent('$4.69');
  });

  it('Shows "Pending" when summary is null', () => {
    render(
      <ExecutionReport
        summary={null}
        tokensByStep={mockTokensByStep}
        totalCost={4.69}
      />
    );
    const summarySection = screen.getByTestId('execution-report-summary');
    expect(summarySection).toHaveTextContent('Pending');
  });

  it('Shows "Pending" when tokensByStep is null', () => {
    render(
      <ExecutionReport
        summary={mockSummary}
        tokensByStep={null}
        totalCost={4.69}
      />
    );
    const tokensSection = screen.getByTestId('execution-report-tokens');
    expect(tokensSection).toHaveTextContent('Pending');
  });

  it('Shows "Pending" when totalCost is null', () => {
    render(
      <ExecutionReport
        summary={mockSummary}
        tokensByStep={mockTokensByStep}
        totalCost={null}
      />
    );
    const costSection = screen.getByTestId('execution-report-cost');
    expect(costSection).toHaveTextContent('Pending');
  });

  it('Renders skeletons when loading', () => {
    render(
      <ExecutionReport
        summary={null}
        tokensByStep={null}
        totalCost={null}
        loading={true}
      />
    );
    // Skeletons are present (animate-pulse divs)
    const report = screen.getByTestId('execution-report');
    const skeletons = report.querySelectorAll('.animate-pulse');
    expect(skeletons.length).toBeGreaterThan(0);
    // Real content headings should not be present
    expect(screen.queryByText('Execution Summary')).not.toBeInTheDocument();
  });

  it('Section headings have clear typographic hierarchy', () => {
    render(
      <ExecutionReport
        summary={mockSummary}
        tokensByStep={mockTokensByStep}
        totalCost={4.69}
      />
    );
    // Section headings use semibold weight class
    const headings = screen
      .getByTestId('execution-report')
      .querySelectorAll('.font-semibold');
    expect(headings.length).toBeGreaterThan(0);
  });

  it('Consistent spacing between sections', () => {
    render(
      <ExecutionReport
        summary={mockSummary}
        tokensByStep={mockTokensByStep}
        totalCost={4.69}
      />
    );
    const report = screen.getByTestId('execution-report');
    expect(report.style.gap).toBeTruthy();
  });
});
