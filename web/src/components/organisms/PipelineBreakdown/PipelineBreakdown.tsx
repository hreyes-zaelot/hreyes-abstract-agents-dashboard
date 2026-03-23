'use client';

import type { ChipProps } from '@/components/atoms/Chip';
import { Chip } from '@/components/atoms/Chip';
import { Body, H2, Label } from '@/components/atoms/Typography';
import { useSpecPipeline } from '@/hooks/queries/useSpecPipeline';

export interface PipelineBreakdownProps {
  specId: string | null;
}

const stepStatusToChip: Record<string, ChipProps['status']> = {
  success: 'success',
  failed: 'failure',
  skipped: 'skip',
  in_progress: 'in_progress',
  pending: 'pending',
};

const formatTokens = (n: number | null): string => {
  if (n === null) return '\u2014';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
};

const formatCurrency = (value: number | null): string => {
  if (value === null) return '\u2014';
  return `$${value.toFixed(2)}`;
};

const formatStepName = (name: string): string =>
  name
    .split('_')
    .map(w => `${w.charAt(0).toUpperCase()}${w.slice(1)}`)
    .join(' ');

export const PipelineBreakdown = ({ specId }: PipelineBreakdownProps) => {
  const { steps, data, isLoading, error, refetch } = useSpecPipeline(specId);

  if (!specId) {
    return (
      <div
        data-testid="pipeline-breakdown-empty"
        style={{ color: 'var(--color-neutral-400)', padding: '16px' }}
      >
        <Body>No pipeline data available.</Body>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div data-testid="pipeline-breakdown" style={{ padding: '16px' }}>
        <div
          data-testid="pipeline-breakdown-loading"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          {Array.from({ length: 4 }, (_, i) => `skel-${i}`).map(key => (
            <div
              key={key}
              style={{
                height: '24px',
                borderRadius: '4px',
                backgroundColor: 'var(--color-neutral-100)',
                animation: 'pulse 1.5s ease-in-out infinite',
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div data-testid="pipeline-breakdown" style={{ padding: '16px' }}>
        <div
          data-testid="pipeline-breakdown-error"
          style={{
            padding: '16px',
            borderRadius: '8px',
            backgroundColor: 'var(--color-danger-50)',
            border: '1px solid rgba(220, 38, 38, 0.2)',
          }}
        >
          <p
            style={{
              color: 'var(--color-danger-600)',
              fontWeight: '600',
              margin: 0,
              marginBottom: '12px',
            }}
          >
            Failed to load pipeline data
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
      </div>
    );
  }

  const safeSteps = steps ?? [];
  const pipelineState = data?.pipeline_state;
  const report = data?.report;

  const totalTokens = safeSteps.reduce(
    (sum, s) => sum + (s?.inputTokens ?? 0) + (s?.outputTokens ?? 0),
    0
  );
  const totalCost = safeSteps.reduce((sum, s) => sum + (s?.cost ?? 0), 0);
  const overallStatus = pipelineState?.status ?? 'pending';

  return (
    <div
      data-testid="pipeline-breakdown"
      style={{ color: 'var(--color-neutral-700)' }}
    >
      <H2>Pipeline Breakdown</H2>

      {/* Summary Row */}
      <div
        data-testid="pipeline-breakdown-summary"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          padding: '12px 16px',
          marginTop: '12px',
          backgroundColor: 'var(--color-neutral-50)',
          borderRadius: '8px',
        }}
      >
        <Label style={{ color: 'var(--color-neutral-500)' }}>
          {`Total Tokens: ${totalTokens > 0 ? formatTokens(totalTokens) : 'Pending'}`}
        </Label>
        <Label style={{ color: 'var(--color-neutral-500)' }}>
          {`Total Cost: ${totalCost > 0 ? formatCurrency(totalCost) : 'Pending'}`}
        </Label>
        <Chip status={stepStatusToChip[overallStatus] ?? 'pending'}>
          {formatStepName(overallStatus)}
        </Chip>
      </div>

      {/* Steps Table */}
      <div data-testid="pipeline-breakdown-steps" style={{ marginTop: '16px' }}>
        {safeSteps.map(step => (
          <div
            key={step.name}
            data-testid="pipeline-step-row"
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 100px 100px 100px 80px',
              alignItems: 'center',
              padding: '8px 16px',
              borderBottom: '1px solid var(--color-neutral-100)',
              backgroundColor: step.isCurrentStep
                ? 'var(--color-primary-50, #eff6ff)'
                : 'transparent',
            }}
          >
            <Label style={{ color: 'var(--color-neutral-700)' }}>
              {formatStepName(step.name)}
            </Label>
            <Chip
              status={stepStatusToChip[step?.status ?? 'pending'] ?? 'pending'}
            >
              {formatStepName(step?.status ?? 'pending')}
            </Chip>
            <Label style={{ color: 'var(--color-neutral-500)' }}>
              {formatTokens(step?.inputTokens ?? null)}
            </Label>
            <Label style={{ color: 'var(--color-neutral-500)' }}>
              {formatTokens(step?.outputTokens ?? null)}
            </Label>
            <Label style={{ color: 'var(--color-neutral-500)' }}>
              {formatCurrency(step?.cost ?? null)}
            </Label>
          </div>
        ))}
      </div>

      {/* Execution Report */}
      <div
        data-testid="pipeline-breakdown-report"
        style={{ marginTop: '24px' }}
      >
        <H2>Execution Report</H2>
        {report ? (
          <Body>
            {typeof report === 'string'
              ? report
              : JSON.stringify(report, null, 2)}
          </Body>
        ) : (
          <p style={{ color: 'var(--color-neutral-400)', marginTop: '8px' }}>
            No execution report available
          </p>
        )}
      </div>
    </div>
  );
};
