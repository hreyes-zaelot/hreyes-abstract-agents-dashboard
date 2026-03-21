import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CommitsSummary } from '@/api/github/types';
import { MetricsSummaryBar } from '../MetricsSummaryBar';

const baseSummary: CommitsSummary = {
  files_added: 0,
  files_modified: 0,
  files_deleted: 0,
  total_input_tokens: 0,
  total_output_tokens: 0,
  total_cost_usd: 0,
};

describe('MetricsSummaryBar', () => {
  it('renders all 6 metric labels', () => {
    render(<MetricsSummaryBar summary={baseSummary} />);

    expect(screen.getByText('Files Added')).toBeInTheDocument();
    expect(screen.getByText('Files Modified')).toBeInTheDocument();
    expect(screen.getByText('Files Deleted')).toBeInTheDocument();
    expect(screen.getByText('Input Tokens')).toBeInTheDocument();
    expect(screen.getByText('Output Tokens')).toBeInTheDocument();
    expect(screen.getByText('Total Cost')).toBeInTheDocument();
  });

  it('formats numbers with commas', () => {
    const summary: CommitsSummary = {
      ...baseSummary,
      total_input_tokens: 1234567,
    };
    render(<MetricsSummaryBar summary={summary} />);
    expect(screen.getByText('1,234,567')).toBeInTheDocument();
  });

  it('formats cost with dollar sign', () => {
    const summary: CommitsSummary = {
      ...baseSummary,
      total_cost_usd: 15.5,
    };
    render(<MetricsSummaryBar summary={summary} />);
    expect(screen.getByText('$15.50')).toBeInTheDocument();
  });

  it('renders skeletons when loading', () => {
    render(<MetricsSummaryBar summary={baseSummary} loading={true} />);
    const skeletons = screen.getAllByTestId('metrics-summary-skeleton');
    expect(skeletons).toHaveLength(6);
    expect(screen.queryByText('Files Added')).not.toBeInTheDocument();
  });
});
