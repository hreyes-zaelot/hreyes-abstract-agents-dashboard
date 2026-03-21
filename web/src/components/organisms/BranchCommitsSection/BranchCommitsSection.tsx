'use client';

import { H2 } from '@/components/atoms/Typography';
import { CommitRow } from '@/components/molecules/CommitRow';
import { MetricsSummaryBar } from '@/components/molecules/MetricsSummaryBar';
import { useSpecBranchCommits } from '@/hooks/queries/useSpecBranchCommits';

export interface BranchCommitsSectionProps {
  specId: string;
}

const SkeletonRow = () => (
  <div
    style={{
      height: '56px',
      borderRadius: '4px',
      backgroundColor: 'var(--color-neutral-800, #27272a)',
      animation: 'pulse 1.5s ease-in-out infinite',
    }}
  />
);

export const BranchCommitsSection = ({ specId }: BranchCommitsSectionProps) => {
  const { data, isLoading, error, refetch } = useSpecBranchCommits(specId);

  return (
    <div data-testid="branch-commits-section">
      <H2>Branch Commits</H2>

      {isLoading && (
        <div
          data-testid="branch-commits-loading"
          style={{ marginTop: 'var(--spacing-3, 12px)' }}
        >
          <MetricsSummaryBar
            summary={{
              files_added: 0,
              files_modified: 0,
              files_deleted: 0,
              total_input_tokens: 0,
              total_output_tokens: 0,
              total_cost_usd: 0,
            }}
            loading={true}
          />
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--spacing-2, 8px)',
              marginTop: 'var(--spacing-4, 16px)',
            }}
          >
            {Array.from({ length: 8 }, (_, i) => `skeleton-${i}`).map(key => (
              <SkeletonRow key={key} />
            ))}
          </div>
        </div>
      )}

      {!isLoading && error && (
        <div
          data-testid="branch-commits-error"
          style={{
            marginTop: 'var(--spacing-3, 12px)',
            padding: 'var(--spacing-4, 16px)',
            borderRadius: 'var(--radius-md, 6px)',
            backgroundColor: 'var(--color-neutral-800, #27272a)',
            border: '1px solid var(--color-neutral-700, #3f3f46)',
          }}
        >
          <p style={{ color: '#ffffff', fontWeight: 600, marginBottom: '8px' }}>
            Could not load branch commits from GitHub
          </p>
          <p
            style={{
              color: 'var(--color-neutral-400, #a1a1aa)',
              marginBottom: '12px',
            }}
          >
            {error.message ?? 'An unexpected error occurred. Please try again.'}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            style={{
              padding: '8px 16px',
              backgroundColor: 'var(--color-neutral-700, #3f3f46)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            Retry
          </button>
        </div>
      )}

      {!isLoading && !error && data && (
        <>
          <div style={{ marginTop: 'var(--spacing-3, 12px)' }}>
            <MetricsSummaryBar summary={data.summary} />
          </div>
          <div style={{ marginTop: 'var(--spacing-4, 16px)' }}>
            {data.commits.map(commit => (
              <CommitRow key={commit.sha} commit={commit} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
