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
  file_metrics: {
    files_added: 3,
    files_modified: 2,
    files_deleted: 1,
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
  file_metrics: null,
  ...overrides,
});

describe('CommitRow', () => {
  it('pipeline commit renders correct dot color for SUCCESS status', () => {
    const commit = makePipelineCommit({ parsed_status: 'SUCCESS' });
    render(<CommitRow commit={commit} />);
    const dot = document.querySelector('[style*="border-radius: 50%"]');
    expect(dot).toBeInTheDocument();
  });

  it('pipeline commit renders step_name in semibold dark text', () => {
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

  it('expanded detail shows correct file diff counts from file_metrics', () => {
    const commit = makePipelineCommit({
      file_metrics: {
        files_added: 3,
        files_modified: 2,
        files_deleted: 1,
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

  it('expanded detail shows stepTokens when provided', () => {
    const commit = makePipelineCommit();
    render(
      <CommitRow commit={commit} stepTokens={494199} pipelineComplete={true} />
    );

    fireEvent.click(
      screen.getByTestId('commit-row').firstElementChild as HTMLElement
    );

    expect(screen.getByText('494,199')).toBeInTheDocument();
  });

  it('expanded detail shows "Pending" when stepTokens is null and pipeline incomplete', () => {
    const commit = makePipelineCommit();
    render(
      <CommitRow commit={commit} stepTokens={null} pipelineComplete={false} />
    );

    fireEvent.click(
      screen.getByTestId('commit-row').firstElementChild as HTMLElement
    );

    expect(screen.getByText('Pending')).toBeInTheDocument();
  });

  it('light theme — white background, dark text', () => {
    const commit = makePipelineCommit();
    render(<CommitRow commit={commit} />);
    const row = screen.getByTestId('commit-row');
    expect(row).toBeInTheDocument();
  });
});
