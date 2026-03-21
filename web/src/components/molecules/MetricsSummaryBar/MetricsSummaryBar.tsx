'use client';

import type { CommitsSummary } from '@/api/github/types';

export interface MetricsSummaryBarProps {
  summary: CommitsSummary | null;
  loading?: boolean;
}

const formatNumber = (n: number): string => n.toLocaleString('en-US');

const formatCost = (n: number): string => `$${n.toFixed(2)}`;

const pendingStyle = {
  color: 'var(--color-neutral-400)',
  fontStyle: 'italic',
};

interface MetricCardProps {
  label: string;
  value: string | null;
}

const MetricCard = ({ label, value }: MetricCardProps) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '4px',
      minWidth: '90px',
    }}
  >
    <span
      style={{
        color: 'var(--color-neutral-500)',
        fontSize: 'var(--font-size-caption, 13px)',
      }}
    >
      {label}
    </span>
    {value !== null ? (
      <span
        style={{
          color: 'var(--color-neutral-700)',
          fontWeight: '600',
          fontSize: '14px',
        }}
      >
        {value}
      </span>
    ) : (
      <span style={{ ...pendingStyle, fontSize: '14px' }}>Pending</span>
    )}
  </div>
);

const SkeletonCard = () => (
  <div
    data-testid="metrics-summary-skeleton"
    style={{
      width: '90px',
      height: '44px',
      borderRadius: '4px',
      backgroundColor: 'var(--color-neutral-100)',
      animation: 'pulse 1.5s ease-in-out infinite',
    }}
  />
);

export const MetricsSummaryBar = ({
  summary,
  loading = false,
}: MetricsSummaryBarProps) => (
  <div
    data-testid="metrics-summary-bar"
    style={{
      backgroundColor: '#ffffff',
      border: '1px solid var(--color-neutral-200)',
      borderRadius: '8px',
      padding: '16px',
      display: 'flex',
      flexWrap: 'wrap',
      gap: '16px',
    }}
  >
    {loading ? (
      <>
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </>
    ) : (
      <>
        <MetricCard
          label="Files Added"
          value={summary !== null ? formatNumber(summary.files_added) : null}
        />
        <MetricCard
          label="Files Modified"
          value={summary !== null ? formatNumber(summary.files_modified) : null}
        />
        <MetricCard
          label="Files Deleted"
          value={summary !== null ? formatNumber(summary.files_deleted) : null}
        />
        <MetricCard
          label="Input Tokens"
          value={
            summary !== null && summary.input_tokens !== null
              ? formatNumber(summary.input_tokens)
              : null
          }
        />
        <MetricCard
          label="Output Tokens"
          value={
            summary !== null && summary.output_tokens !== null
              ? formatNumber(summary.output_tokens)
              : null
          }
        />
        <MetricCard
          label="Total Cost"
          value={
            summary !== null && summary.total_cost_usd !== null
              ? formatCost(summary.total_cost_usd)
              : null
          }
        />
      </>
    )}
  </div>
);
