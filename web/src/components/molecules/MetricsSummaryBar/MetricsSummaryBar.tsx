'use client';

import type { CommitsSummary } from '@/api/github/types';
import { Body, Label } from '@/components/atoms/Typography';

export interface MetricsSummaryBarProps {
  summary: CommitsSummary | null;
  loading?: boolean;
}

const formatNumber = (n: number): string => n.toLocaleString('en-US');

const formatCost = (n: number): string => `$${n.toFixed(2)}`;

interface MetricCardProps {
  label: string;
  value: string | null;
}

const MetricCard = ({ label, value }: MetricCardProps) => (
  <div className="flex flex-col gap-1 min-w-[90px]">
    <span className="text-neutral-500">
      <Label as="span" weight="regular">
        {label}
      </Label>
    </span>
    {value !== null ? (
      <span className="text-neutral-700">
        <Body as="span" weight="semibold">
          {value}
        </Body>
      </span>
    ) : (
      <span className="text-sm text-neutral-400 italic">Pending</span>
    )}
  </div>
);

const SkeletonCard = () => (
  <div
    data-testid="metrics-summary-skeleton"
    className="h-11 w-24 rounded bg-neutral-100 animate-pulse"
  />
);

export const MetricsSummaryBar = ({
  summary,
  loading = false,
}: MetricsSummaryBarProps) => (
  <div
    data-testid="metrics-summary-bar"
    className="flex flex-wrap gap-4 rounded-lg border border-neutral-200 bg-white p-4"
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
