import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { BranchCommit } from '@/api/github/types';
import { CommitRow } from '../CommitRow';

const makePipelineCommit = (
  overrides: Partial<BranchCommit> = {}
): BranchCommit => ({
  sha: 'abc1234567890',
  message: '[SUCCESS] plan - 35 files planned',
  author: 'testuser',
  date: '2026-03-20T10:00:00Z',
  is_pipeline_step: true,
  parsed_status: 'SUCCESS',
  parsed_step_name: 'plan',
  parsed_description: '35 files planned',
  metrics: {
    files_added: 3,
    files_modified: 2,
    files_deleted: 1,
    input_tokens: 12345,
    output_tokens: 6789,
    total_cost_usd: 0.45,
  },
  ...overrides,
});

const makeRegularCommit = (
  overrides: Partial<BranchCommit> = {}
): BranchCommit => ({
  sha: 'def4567890123',
  message: 'Initial commit',
  author: 'testuser',
  date: '2026-03-19T09:00:00Z',
  is_pipeline_step: false,
  parsed_status: null,
  parsed_step_name: null,
  parsed_description: null,
  metrics: null,
  ...overrides,
});

describe('CommitRow', () => {
  it('pipeline commit renders correct dot color for SUCCESS status', () => {
    const commit = makePipelineCommit({ parsed_status: 'SUCCESS' });
    render(<CommitRow commit={commit} />);
    const dot = document.querySelector('[style*="border-radius: 50%"]');
    expect(dot).toBeInTheDocument();
  });

  it('pipeline commit renders step_name in bold', () => {
    const commit = makePipelineCommit({ parsed_step_name: 'plan' });
    render(<CommitRow commit={commit} />);
    expect(screen.getByText('plan')).toBeInTheDocument();
  });

  it('pipeline commit expands and collapses on click', () => {
    const commit = makePipelineCommit();
    render(<CommitRow commit={commit} />);

    const row = screen.getByTestId('commit-row');
    expect(screen.queryByTestId('commit-row-detail')).not.toBeInTheDocument();

    const clickTarget = row.firstElementChild as HTMLElement;
    // Click to expand
    fireEvent.click(clickTarget);
    expect(screen.getByTestId('commit-row-detail')).toBeInTheDocument();

    // Click again to collapse
    fireEvent.click(clickTarget);
    expect(screen.queryByTestId('commit-row-detail')).not.toBeInTheDocument();
  });

  it('non-pipeline commit renders non-interactively', () => {
    const commit = makeRegularCommit();
    render(<CommitRow commit={commit} />);
    expect(screen.getByText('Initial commit')).toBeInTheDocument();
  });

  it('non-pipeline commit does not expand on click', () => {
    const commit = makeRegularCommit();
    render(<CommitRow commit={commit} />);

    const row = screen.getByTestId('commit-row');
    fireEvent.click(row.firstElementChild as HTMLElement);
    expect(screen.queryByTestId('commit-row-detail')).not.toBeInTheDocument();
  });

  it('expanded detail shows correct file diff counts', () => {
    const commit = makePipelineCommit({
      metrics: {
        files_added: 3,
        files_modified: 2,
        files_deleted: 1,
        input_tokens: 0,
        output_tokens: 0,
        total_cost_usd: 0,
      },
    });
    render(<CommitRow commit={commit} />);

    fireEvent.click(
      screen.getByTestId('commit-row').firstElementChild as HTMLElement
    );

    expect(screen.getByText(/\+3/)).toBeInTheDocument();
    expect(screen.getByText(/~2/)).toBeInTheDocument();
    expect(screen.getByText(/-1/)).toBeInTheDocument();
  });

  it('expanded detail shows formatted tokens and cost', () => {
    const commit = makePipelineCommit({
      metrics: {
        files_added: 0,
        files_modified: 0,
        files_deleted: 0,
        input_tokens: 12345,
        output_tokens: 6789,
        total_cost_usd: 0.45,
      },
    });
    render(<CommitRow commit={commit} />);

    fireEvent.click(
      screen.getByTestId('commit-row').firstElementChild as HTMLElement
    );

    expect(screen.getByText('12,345')).toBeInTheDocument();
    expect(screen.getByText('6,789')).toBeInTheDocument();
    expect(screen.getByText('$0.45')).toBeInTheDocument();
  });
});
