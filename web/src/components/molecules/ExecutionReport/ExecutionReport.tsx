'use client';

import { Body, Label } from '@/components/atoms/Typography';

export interface ExecutionSummary {
  totalDuration: string;
  status: string;
  stepsCompleted: number;
  totalSteps: number;
}

export interface ExecutionReportProps {
  summary: ExecutionSummary | null;
  tokensByStep: Record<string, number> | null;
  totalCost: number | null;
  loading?: boolean;
}

const formatTokens = (n: number): string => n.toLocaleString('en-US');
const formatCost = (n: number): string =>
  `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const SkeletonBlock = ({
  width = '100%',
  height = '16px',
}: {
  width?: string;
  height?: string;
}) => (
  <div
    className="animate-pulse bg-neutral-100 rounded"
    style={{ width, height }}
    aria-hidden="true"
  />
);

export const ExecutionReport = ({
  summary,
  tokensByStep,
  totalCost,
  loading = false,
}: ExecutionReportProps) => {
  if (loading) {
    return (
      <div
        data-testid="execution-report"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--spacing-6)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--spacing-3)',
          }}
        >
          <SkeletonBlock width="140px" height="20px" />
          <SkeletonBlock height="14px" />
          <SkeletonBlock height="14px" />
          <SkeletonBlock height="14px" />
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--spacing-3)',
          }}
        >
          <SkeletonBlock width="100px" height="20px" />
          <SkeletonBlock height="14px" />
          <SkeletonBlock height="14px" />
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--spacing-3)',
          }}
        >
          <SkeletonBlock width="60px" height="20px" />
          <SkeletonBlock height="14px" />
        </div>
      </div>
    );
  }

  const totalTokens = tokensByStep
    ? Object.values(tokensByStep).reduce((sum, n) => sum + n, 0)
    : null;

  return (
    <div
      data-testid="execution-report"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--spacing-6)',
      }}
    >
      {/* Summary Section */}
      <div data-testid="execution-report-summary">
        <div style={{ marginBottom: 'var(--spacing-3)' }}>
          <Body weight="semibold" as="h3">
            Execution Summary
          </Body>
        </div>
        {summary !== null ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--spacing-2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Label style={{ color: 'var(--color-neutral-400)' }}>
                Duration
              </Label>
              <span style={{ color: 'var(--color-neutral-700)' }}>
                <Body as="span">{summary.totalDuration}</Body>
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Label style={{ color: 'var(--color-neutral-400)' }}>
                Status
              </Label>
              <span style={{ color: 'var(--color-neutral-700)' }}>
                <Body as="span">{summary.status}</Body>
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Label style={{ color: 'var(--color-neutral-400)' }}>
                Steps Completed
              </Label>
              <span style={{ color: 'var(--color-neutral-700)' }}>
                <Body as="span">
                  {summary.stepsCompleted}/{summary.totalSteps}
                </Body>
              </span>
            </div>
          </div>
        ) : (
          <Body as="p" weight="regular">
            <span
              style={{ color: 'var(--color-neutral-400)', fontStyle: 'italic' }}
            >
              Pending
            </span>
          </Body>
        )}
      </div>

      {/* Token Breakdown Section */}
      <div data-testid="execution-report-tokens">
        <div style={{ marginBottom: 'var(--spacing-3)' }}>
          <Body weight="semibold" as="h3">
            Token Usage
          </Body>
        </div>
        {tokensByStep !== null ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--spacing-2)',
            }}
          >
            {Object.entries(tokensByStep).map(([step, tokens]) => (
              <div
                key={step}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Body weight="semibold" as="span">
                  {step}
                </Body>
                <span className="text-neutral-700">
                  <Body weight="regular" as="span">
                    {formatTokens(tokens)}
                  </Body>
                </span>
              </div>
            ))}
            {totalTokens !== null && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: 'var(--spacing-2)',
                  borderTop: '1px solid var(--color-neutral-200)',
                  marginTop: 'var(--spacing-1)',
                }}
              >
                <Body weight="semibold" as="span">
                  Total
                </Body>
                <Body weight="semibold" as="span">
                  {formatTokens(totalTokens)}
                </Body>
              </div>
            )}
          </div>
        ) : (
          <Body as="p" weight="regular">
            <span
              style={{ color: 'var(--color-neutral-400)', fontStyle: 'italic' }}
            >
              Pending
            </span>
          </Body>
        )}
      </div>

      {/* Cost Section */}
      <div data-testid="execution-report-cost">
        <div style={{ marginBottom: 'var(--spacing-3)' }}>
          <Body weight="semibold" as="h3">
            Cost
          </Body>
        </div>
        {totalCost !== null ? (
          <Body weight="bold" as="p">
            {formatCost(totalCost)}
          </Body>
        ) : (
          <Body as="p" weight="regular">
            <span
              style={{ color: 'var(--color-neutral-400)', fontStyle: 'italic' }}
            >
              Pending
            </span>
          </Body>
        )}
      </div>
    </div>
  );
};
