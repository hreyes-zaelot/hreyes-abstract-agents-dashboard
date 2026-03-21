'use client';

import type { CommitsSummary } from '@/api/github/types';

export interface MetricsSummaryBarProps {
  summary: CommitsSummary;
  loading?: boolean;
}

const formatNumber = (n: number): string => n.toLocaleString('en-US');

const formatCost = (n: number): string => `$${n.toFixed(2)}`;

interface MetricCardProps {
  label: string;
  value: string;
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
        color: 'var(--color-neutral-400, #a1a1aa)',
        fontSize: 'var(--font-size-caption, 13px)',
      }}
    >
      {label}
    </span>
    <span
      style={{
        color: '#ffffff',
        fontWeight: 'var(--font-weight-semibold, 600)',
        fontSize: '14px',
      }}
    >
      {value}
    </span>
  </div>
);

const SkeletonCard = () => (
  <div
    data-testid="metrics-summary-skeleton"
    style={{
      width: '90px',
      height: '44px',
      borderRadius: '4px',
      backgroundColor: 'var(--color-neutral-700, #3f3f46)',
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
      backgroundColor: 'var(--color-neutral-800, #27272a)',
      border: '1px solid var(--color-neutral-700, #3f3f46)',
      borderRadius: 'var(--radius-lg, 8px)',
      padding: 'var(--spacing-4, 16px)',
      display: 'flex',
      flexWrap: 'wrap',
      gap: 'var(--spacing-4, 16px)',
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
          value={formatNumber(summary.files_added)}
        />
        <MetricCard
          label="Files Modified"
          value={formatNumber(summary.files_modified)}
        />
        <MetricCard
          label="Files Deleted"
          value={formatNumber(summary.files_deleted)}
        />
        <MetricCard
          label="Input Tokens"
          value={formatNumber(summary.total_input_tokens)}
        />
        <MetricCard
          label="Output Tokens"
          value={formatNumber(summary.total_output_tokens)}
        />
        <MetricCard
          label="Total Cost"
          value={formatCost(summary.total_cost_usd)}
        />
      </>
    )}
  </div>
);
