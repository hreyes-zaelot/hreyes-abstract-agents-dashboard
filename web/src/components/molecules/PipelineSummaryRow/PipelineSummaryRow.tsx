'use client';

import type { DisplayPipelineStatus } from '@/api/specs';
import type { ChipProps } from '@/components/atoms/Chip';
import { Chip } from '@/components/atoms/Chip';
import { Body, Label } from '@/components/atoms/Typography';

export interface PipelineSummaryRowProps {
  status: DisplayPipelineStatus;
  branchName: string;
  currentStep: string | null;
  totalSteps: number;
  completedSteps: number;
  startedAt: string | null;
  duration: string | null;
}

const STATUS_CHIP_MAP: Record<DisplayPipelineStatus, ChipProps['status']> = {
  backlog: 'backlog',
  done: 'done',
};

const formatDate = (isoString: string): string =>
  new Date(isoString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const PipelineSummaryRow = ({
  status,
  branchName,
  currentStep,
  totalSteps,
  completedSteps,
  startedAt,
  duration,
}: PipelineSummaryRowProps) => {
  const chipStatus = STATUS_CHIP_MAP[status] ?? 'backlog';
  const stepLabel = currentStep
    ? `Step ${completedSteps}/${totalSteps} — ${currentStep}`
    : `Step ${completedSteps}/${totalSteps}`;

  return (
    <div
      data-testid="pipeline-summary-row"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--spacing-4)',
        paddingTop: 'var(--spacing-2)',
        paddingBottom: 'var(--spacing-2)',
      }}
    >
      {/* Status Chip */}
      <Chip status={chipStatus}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Chip>

      {/* Branch Name */}
      <span
        style={{ fontFamily: 'monospace', color: 'var(--color-neutral-700)' }}
      >
        <Body as="span">{branchName}</Body>
      </span>

      {/* Step Progress */}
      <Label style={{ color: 'var(--color-neutral-600)' }}>{stepLabel}</Label>

      {/* Started At */}
      {startedAt && (
        <Label style={{ color: 'var(--color-neutral-400)' }}>
          {formatDate(startedAt)}
        </Label>
      )}

      {/* Duration */}
      {duration !== null && (
        <Label style={{ color: 'var(--color-neutral-400)' }}>{duration}</Label>
      )}
    </div>
  );
};
