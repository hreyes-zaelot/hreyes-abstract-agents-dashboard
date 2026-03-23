'use client';

import { H2 } from '@/components/atoms/Typography';
import { CommitRow } from '@/components/molecules/CommitRow';
import { MetricsSummaryBar } from '@/components/molecules/MetricsSummaryBar';
import { useSpecBranchCommits } from '@/hooks/queries/useSpecBranchCommits';

export interface BranchCommitsSectionProps {
  specId: string;
  parentBranch?: string | undefined;
}

const SkeletonRow = () => (
  <div
    style={{
      height: '56px',
      borderRadius: '4px',
      backgroundColor: 'var(--color-neutral-100)',
      animation: 'pulse 1.5s ease-in-out infinite',
    }}
  />
);

export const BranchCommitsSection = ({
  specId,
  parentBranch,
}: BranchCommitsSectionProps) => {
  const { data, isLoading, error, refetch } = useSpecBranchCommits(
    specId,
    parentBranch
  );

  return (
    <div
      data-testid="branch-commits-section"
      style={{ color: 'var(--color-neutral-700)' }}
    >
      <H2>Branch Commits</H2>

      {isLoading && (
        <div data-testid="branch-commits-loading" style={{ marginTop: '12px' }}>
          <MetricsSummaryBar summary={null} loading={true} />
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              marginTop: '16px',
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
            marginTop: '12px',
            padding: '16px',
            borderRadius: '8px',
            backgroundColor: 'var(--color-danger-50)',
            border: '1px solid rgba(220, 38, 38, 0.2)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '8px',
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="var(--color-danger-600)"
              aria-hidden="true"
            >
              <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm-.75 3.75a.75.75 0 0 1 1.5 0v3.5a.75.75 0 0 1-1.5 0v-3.5ZM8 11a.875.875 0 1 1 0-1.75A.875.875 0 0 1 8 11Z" />
            </svg>
            <p
              style={{
                color: 'var(--color-danger-600)',
                fontWeight: '600',
                margin: 0,
              }}
            >
              Could not load branch commits from GitHub
            </p>
          </div>
          <p
            style={{
              color: 'var(--color-neutral-500)',
              marginBottom: '12px',
            }}
          >
            {error instanceof Error
              ? error.message
              : 'An unexpected error occurred. Please try again.'}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            style={{
              padding: '8px 16px',
              backgroundColor: 'var(--color-danger-600)',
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
          <div style={{ marginTop: '12px' }}>
            <MetricsSummaryBar summary={data.summary} />
          </div>
          <div style={{ marginTop: '16px' }}>
            {(data.commits ?? []).map(commit => (
              <CommitRow
                key={commit.sha}
                commit={commit}
                stepTokens={
                  data?.summary?.tokens_by_skill?.[
                    commit?.parsed_step_name ?? ''
                  ] ?? null
                }
                pipelineComplete={data?.summary?.pipeline_complete}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
