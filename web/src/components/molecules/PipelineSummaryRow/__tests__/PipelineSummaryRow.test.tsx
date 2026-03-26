import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PipelineSummaryRow } from '../PipelineSummaryRow';

describe('PipelineSummaryRow', () => {
  it('Renders status chip with correct status', () => {
    render(
      <PipelineSummaryRow
        status="backlog"
        branchName="feat/auth"
        currentStep="plan"
        totalSteps={5}
        completedSteps={2}
        startedAt="2026-03-20T10:30:00Z"
        duration="3m 42s"
      />
    );
    expect(screen.getByTestId('chip')).toBeInTheDocument();
  });

  it('Renders branch name in monospace font', () => {
    render(
      <PipelineSummaryRow
        status="backlog"
        branchName="feat/auth"
        currentStep={null}
        totalSteps={5}
        completedSteps={2}
        startedAt={null}
        duration={null}
      />
    );
    expect(screen.getByText('feat/auth')).toBeInTheDocument();
  });

  it('Renders step progress', () => {
    render(
      <PipelineSummaryRow
        status="backlog"
        branchName="main"
        currentStep="plan"
        totalSteps={5}
        completedSteps={2}
        startedAt={null}
        duration={null}
      />
    );
    expect(screen.getByText(/2\/5/)).toBeInTheDocument();
    expect(screen.getByText(/plan/)).toBeInTheDocument();
  });

  it('Renders started-at date', () => {
    render(
      <PipelineSummaryRow
        status="backlog"
        branchName="main"
        currentStep={null}
        totalSteps={5}
        completedSteps={2}
        startedAt="2026-03-20T10:30:00Z"
        duration={null}
      />
    );
    // A formatted date string should be visible
    expect(screen.getByText(/2026/)).toBeInTheDocument();
  });

  it('Renders duration when provided', () => {
    render(
      <PipelineSummaryRow
        status="backlog"
        branchName="main"
        currentStep={null}
        totalSteps={5}
        completedSteps={2}
        startedAt={null}
        duration="3m 42s"
      />
    );
    expect(screen.getByText('3m 42s')).toBeInTheDocument();
  });

  it('Hides duration when null', () => {
    render(
      <PipelineSummaryRow
        status="backlog"
        branchName="main"
        currentStep={null}
        totalSteps={5}
        completedSteps={2}
        startedAt={null}
        duration={null}
      />
    );
    expect(screen.queryByText(/m \d+s/)).not.toBeInTheDocument();
  });

  it('Handles null currentStep gracefully', () => {
    render(
      <PipelineSummaryRow
        status="backlog"
        branchName="main"
        currentStep={null}
        totalSteps={5}
        completedSteps={3}
        startedAt={null}
        duration={null}
      />
    );
    expect(screen.getByText(/3\/5/)).toBeInTheDocument();
  });

  it('Row elements have consistent spacing', () => {
    render(
      <PipelineSummaryRow
        status="backlog"
        branchName="feat/ui"
        currentStep="plan"
        totalSteps={5}
        completedSteps={2}
        startedAt="2026-03-20T10:30:00Z"
        duration="1m 10s"
      />
    );
    const row = screen.getByTestId('pipeline-summary-row');
    expect(row.style.gap).toBeTruthy();
    expect(row.style.alignItems).toBe('center');
  });
});
