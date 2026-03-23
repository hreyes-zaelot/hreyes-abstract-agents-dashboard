import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  BranchCommit,
  BranchCommitsResponse,
  CommitsSummary,
} from '@/api/github/types';
import { BranchCommitsSection } from '../BranchCommitsSection';

vi.mock('@/hooks/queries/useSpecBranchCommits', () => ({
  useSpecBranchCommits: vi.fn(),
}));

import { useSpecBranchCommits } from '@/hooks/queries/useSpecBranchCommits';

const mockUseSpecBranchCommits = vi.mocked(useSpecBranchCommits);

const baseSummary: CommitsSummary = {
  files_added: 5,
  files_modified: 3,
  files_deleted: 1,
  total_tokens: 6559721,
  input_tokens: 5000000,
  output_tokens: 1559721,
  total_cost_usd: 0.25,
  tokens_by_skill: { plan: 494199 },
  report_file: null,
  pipeline_complete: true,
};

const makePipelineCommit = (sha: string): BranchCommit => ({
  sha,
  message: '[SUCCESS] plan - 35 files planned',
  author: 'testuser',
  date: '2026-03-20T10:00:00Z',
  is_pipeline_step: true,
  parsed_status: 'SUCCESS',
  parsed_step_name: 'plan',
  parsed_description: '35 files planned',
  file_metrics: {
    files_added: 2,
    files_modified: 1,
    files_deleted: 0,
  },
});

const makeRegularCommit = (sha: string): BranchCommit => ({
  sha,
  message: 'Initial commit',
  author: 'testuser',
  date: '2026-03-19T09:00:00Z',
  is_pipeline_step: false,
  parsed_status: null,
  parsed_step_name: null,
  parsed_description: null,
  file_metrics: null,
});

describe('BranchCommitsSection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading skeletons while fetching', () => {
    mockUseSpecBranchCommits.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecBranchCommits>);

    render(<BranchCommitsSection specId="sp-01" />);

    expect(screen.getByTestId('branch-commits-loading')).toBeInTheDocument();
    expect(screen.getByTestId('metrics-summary-bar')).toBeInTheDocument();
  });

  it('renders error card with semantic colors and retry button', () => {
    const mockRefetch = vi.fn();
    mockUseSpecBranchCommits.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('Network error'),
      refetch: mockRefetch,
    } as unknown as ReturnType<typeof useSpecBranchCommits>);

    render(<BranchCommitsSection specId="sp-01" />);

    expect(screen.getByTestId('branch-commits-error')).toBeInTheDocument();
    expect(
      screen.getByText('Could not load branch commits from GitHub')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });

  it('renders metrics bar and commit rows on success', () => {
    const commits = [
      makePipelineCommit('sha1'),
      makePipelineCommit('sha2'),
      makeRegularCommit('sha3'),
    ];

    mockUseSpecBranchCommits.mockReturnValue({
      data: { commits, summary: baseSummary } satisfies BranchCommitsResponse,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecBranchCommits>);

    render(<BranchCommitsSection specId="sp-01" />);

    expect(screen.getByTestId('metrics-summary-bar')).toBeInTheDocument();
    expect(screen.getAllByTestId('commit-row')).toHaveLength(3);
  });

  it('passes stepTokens from tokens_by_skill to CommitRow', () => {
    const commit = makePipelineCommit('sha-plan');

    mockUseSpecBranchCommits.mockReturnValue({
      data: {
        commits: [commit],
        summary: baseSummary,
      } satisfies BranchCommitsResponse,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecBranchCommits>);

    render(<BranchCommitsSection specId="sp-01" />);

    // Expand the commit to see tokens
    const row = screen.getByTestId('commit-row');
    fireEvent.click(row.firstElementChild as HTMLElement);
    expect(screen.getByText('494,199')).toBeInTheDocument();
  });

  it('passes pipelineComplete to CommitRow — shows Pending when incomplete', () => {
    const incompleteSummary: CommitsSummary = {
      ...baseSummary,
      pipeline_complete: false,
      tokens_by_skill: null,
    };
    const commit = makePipelineCommit('sha-plan');

    mockUseSpecBranchCommits.mockReturnValue({
      data: {
        commits: [commit],
        summary: incompleteSummary,
      } satisfies BranchCommitsResponse,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecBranchCommits>);

    render(<BranchCommitsSection specId="sp-01" />);

    const row = screen.getByTestId('commit-row');
    fireEvent.click(row.firstElementChild as HTMLElement);
    expect(screen.getByText('Pending')).toBeInTheDocument();
  });

  it('retry button calls refetch', () => {
    const mockRefetch = vi.fn();
    mockUseSpecBranchCommits.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('Network error'),
      refetch: mockRefetch,
    } as unknown as ReturnType<typeof useSpecBranchCommits>);

    render(<BranchCommitsSection specId="sp-01" />);

    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(mockRefetch).toHaveBeenCalledOnce();
  });

  it('pipeline commits are expandable', () => {
    const commit = makePipelineCommit('sha-pipeline');

    mockUseSpecBranchCommits.mockReturnValue({
      data: {
        commits: [commit],
        summary: baseSummary,
      } satisfies BranchCommitsResponse,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecBranchCommits>);

    render(<BranchCommitsSection specId="sp-01" />);

    const row = screen.getByTestId('commit-row');
    fireEvent.click(row.firstElementChild as HTMLElement);
    expect(screen.getByTestId('commit-row-detail')).toBeInTheDocument();
  });

  it('passes parentBranch to useSpecBranchCommits when provided', () => {
    mockUseSpecBranchCommits.mockReturnValue({
      data: { commits: [], summary: baseSummary } as BranchCommitsResponse,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecBranchCommits>);

    render(<BranchCommitsSection specId="sp-01" parentBranch="main" />);

    expect(mockUseSpecBranchCommits).toHaveBeenCalledWith('sp-01', 'main');
  });

  it('non-pipeline commits are not expandable', () => {
    const commit = makeRegularCommit('sha-regular');

    mockUseSpecBranchCommits.mockReturnValue({
      data: {
        commits: [commit],
        summary: baseSummary,
      } satisfies BranchCommitsResponse,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecBranchCommits>);

    render(<BranchCommitsSection specId="sp-01" />);

    const row = screen.getByTestId('commit-row');
    fireEvent.click(row.firstElementChild as HTMLElement);
    expect(screen.queryByTestId('commit-row-detail')).not.toBeInTheDocument();
  });

  it('works without parentBranch (backward compatibility)', () => {
    mockUseSpecBranchCommits.mockReturnValue({
      data: {
        commits: [makePipelineCommit('sha1')],
        summary: baseSummary,
      } as BranchCommitsResponse,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecBranchCommits>);

    render(<BranchCommitsSection specId="sp-01" />);

    expect(mockUseSpecBranchCommits).toHaveBeenCalledWith('sp-01', undefined);
    expect(screen.getAllByTestId('commit-row')).toHaveLength(1);
  });

  it('renders correctly with scoped commits when parentBranch is provided', () => {
    mockUseSpecBranchCommits.mockReturnValue({
      data: {
        commits: [makePipelineCommit('sha1'), makeRegularCommit('sha2')],
        summary: baseSummary,
      } as BranchCommitsResponse,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecBranchCommits>);

    render(
      <BranchCommitsSection
        specId="sp-02"
        parentBranch="spec/sp-01-auth-flow"
      />
    );

    expect(screen.getByTestId('metrics-summary-bar')).toBeInTheDocument();
    expect(screen.getAllByTestId('commit-row')).toHaveLength(2);
  });

  it('does not crash when commits data is null', () => {
    mockUseSpecBranchCommits.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecBranchCommits>);

    render(<BranchCommitsSection specId="sp-01" />);

    expect(screen.getByTestId('branch-commits-section')).toBeInTheDocument();
  });

  it('handles empty commits array', () => {
    mockUseSpecBranchCommits.mockReturnValue({
      data: {
        commits: [],
        summary: baseSummary,
      } as BranchCommitsResponse,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecBranchCommits>);

    render(<BranchCommitsSection specId="sp-01" />);

    expect(screen.getByTestId('metrics-summary-bar')).toBeInTheDocument();
    expect(screen.queryByTestId('commit-row')).not.toBeInTheDocument();
  });

  it('handles normal data with commits', () => {
    const commits = [
      makePipelineCommit('sha1'),
      makePipelineCommit('sha2'),
      makeRegularCommit('sha3'),
    ];

    mockUseSpecBranchCommits.mockReturnValue({
      data: {
        commits,
        summary: baseSummary,
      } satisfies BranchCommitsResponse,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecBranchCommits>);

    render(<BranchCommitsSection specId="sp-01" />);

    expect(screen.getByTestId('metrics-summary-bar')).toBeInTheDocument();
    expect(screen.getAllByTestId('commit-row')).toHaveLength(3);
  });

  it('metrics handle missing data without crashing', () => {
    const nullSummary: CommitsSummary = {
      ...baseSummary,
      total_tokens: null,
      input_tokens: null,
      output_tokens: null,
      total_cost_usd: null,
      tokens_by_skill: null,
    };

    mockUseSpecBranchCommits.mockReturnValue({
      data: {
        commits: [makePipelineCommit('sha1')],
        summary: nullSummary,
      } satisfies BranchCommitsResponse,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useSpecBranchCommits>);

    render(<BranchCommitsSection specId="sp-01" />);

    expect(screen.getByTestId('metrics-summary-bar')).toBeInTheDocument();
  });
});
