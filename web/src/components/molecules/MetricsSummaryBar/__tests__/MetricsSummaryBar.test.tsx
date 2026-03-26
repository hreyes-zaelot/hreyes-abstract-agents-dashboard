import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CommitsSummary } from '@/api/github/types';
import { MetricsSummaryBar } from '../MetricsSummaryBar';

const baseSummary: CommitsSummary = {
  files_added: 0,
  files_modified: 0,
  files_deleted: 0,
  total_tokens: 0,
  input_tokens: 0,
  output_tokens: 0,
  total_cost_usd: 0,
  tokens_by_skill: null,
  report_file: null,
  pipeline_complete: true,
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
      input_tokens: 1234567,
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

  it('shows "Pending" for null token fields when pipeline incomplete', () => {
    const summary: CommitsSummary = {
      ...baseSummary,
      files_added: 3,
      files_modified: 2,
      files_deleted: 1,
      input_tokens: null,
      output_tokens: null,
      total_cost_usd: null,
      total_tokens: null,
      pipeline_complete: false,
    };
    render(<MetricsSummaryBar summary={summary} />);
    const pendingElements = screen.getAllByText('Pending');
    expect(pendingElements.length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('shows "Pending" for all fields when summary is null', () => {
    render(<MetricsSummaryBar summary={null} />);
    const pendingElements = screen.getAllByText('Pending');
    expect(pendingElements).toHaveLength(6);
  });

  it('renders skeletons when loading', () => {
    render(<MetricsSummaryBar summary={baseSummary} loading={true} />);
    const skeletons = screen.getAllByTestId('metrics-summary-skeleton');
    expect(skeletons).toHaveLength(6);
    expect(screen.queryByText('Files Added')).not.toBeInTheDocument();
  });

  it('uses light theme styling', () => {
    render(<MetricsSummaryBar summary={baseSummary} />);
    const bar = screen.getByTestId('metrics-summary-bar');
    expect(bar.className).toContain('bg-white');
    expect(bar.className).toContain('border-neutral-200');
  });

  it('metric cards have consistent spacing and alignment', () => {
    render(<MetricsSummaryBar summary={baseSummary} />);
    const bar = screen.getByTestId('metrics-summary-bar');
    expect(bar.className).toContain('flex');
    expect(bar.className).toContain('gap-4');
  });

  it('typography hierarchy within each card is clear', () => {
    render(<MetricsSummaryBar summary={baseSummary} />);
    // Labels use text-label (caption size) via the Label atom
    const labels = screen.getAllByText(
      /(Files Added|Files Modified|Files Deleted|Input Tokens|Output Tokens|Total Cost)/
    );
    expect(labels.length).toBeGreaterThan(0);
    for (const label of labels) {
      // Label atom applies text-label class
      expect(label.className).toContain('text-label');
    }
  });
});
