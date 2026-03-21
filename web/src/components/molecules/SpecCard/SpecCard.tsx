'use client';

import type { KeyboardEvent } from 'react';
import type { PipelineListData } from '@/api/github';
import type { MergedSpecListItem, PipelineStatus } from '@/api/specs';
import type { ChipProps } from '@/components/atoms/Chip';
import { Chip } from '@/components/atoms/Chip';
import { Body, Label } from '@/components/atoms/Typography';

export interface SpecCardProps {
  spec: MergedSpecListItem;
  isSelected: boolean;
  onCardClick: (specId: string) => void;
  onIdClick: (specId: string) => void;
  showPipelineColumns?: boolean;
  pipelineData?: PipelineListData | undefined;
}

interface StatusConfig {
  chipStatus: ChipProps['status'];
  label: string;
}

const statusConfig: Record<PipelineStatus, StatusConfig> = {
  backlog: { chipStatus: 'backlog', label: 'Backlog' },
  in_progress: { chipStatus: 'in-progress', label: 'In Progress' },
  ready: { chipStatus: 'ready-for-review', label: 'Ready' },
  done: { chipStatus: 'done', label: 'Done' },
  failed: { chipStatus: 'need-attention', label: 'Failed' },
};

const formatCurrency = (value: number): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(
    value
  );

const formatDate = (isoString: string): string =>
  new Date(isoString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

export const SpecCard = ({
  spec,
  isSelected,
  onCardClick,
  onIdClick,
  showPipelineColumns = false,
  pipelineData,
}: SpecCardProps) => {
  const isDb = spec.source === 'db';
  const config = statusConfig[spec.pipeline_status as PipelineStatus];

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onCardClick(spec.id);
    }
  };

  const selectedClasses =
    isSelected && isDb
      ? 'bg-primary-50 border-l-[3px] border-l-primary-400'
      : 'bg-white border-l-[3px] border-l-transparent';

  const cardProps = isDb
    ? {
        role: 'button' as const,
        tabIndex: 0,
        onClick: () => onCardClick(spec.id),
        onKeyDown: handleKeyDown,
      }
    : {};

  return (
    <div
      data-testid="spec-card"
      data-source={!isDb ? 'folder-only' : undefined}
      className={`flex items-center gap-4 px-4 py-3 border-b border-neutral-100 transition-colors duration-150 ${isDb ? 'cursor-pointer hover:bg-neutral-50' : ''} ${selectedClasses}`}
      {...cardProps}
    >
      {/* Spec ID */}
      {isDb ? (
        <button
          type="button"
          data-testid="spec-card-id"
          className="text-primary-500 cursor-pointer shrink-0"
          onClick={e => {
            e.stopPropagation();
            onIdClick(spec.id);
          }}
        >
          <Body as="span">{spec.id.slice(0, 8)}</Body>
        </button>
      ) : (
        <span data-testid="spec-card-id" className="text-neutral-500 shrink-0">
          <Body as="span">{spec.id.slice(0, 8)}</Body>
        </span>
      )}

      {/* Pipeline Status */}
      <div className="shrink-0">
        <Chip status={config.chipStatus}>{config.label}</Chip>
      </div>

      {/* Iteration Count */}
      <Label data-testid="spec-card-iterations">
        {spec.iteration_count !== null ? spec.iteration_count : '—'}
      </Label>

      {/* Inner Steps Count */}
      <Label data-testid="spec-card-steps">
        {spec.inner_steps_count !== null ? spec.inner_steps_count : '—'}
      </Label>

      {/* Cost */}
      <Label data-testid="spec-card-cost">
        {spec.cost !== null ? formatCurrency(spec.cost) : '—'}
      </Label>

      {/* Creation Date */}
      <Label data-testid="spec-card-date">
        {spec.created_at !== null ? formatDate(spec.created_at) : '—'}
      </Label>

      {/* Pipeline Columns (conditional) */}
      {showPipelineColumns && (
        <>
          {/* Pipeline Step */}
          <div
            data-testid="spec-card-pipeline-step"
            style={{ minWidth: '140px' }}
            className="overflow-hidden"
          >
            {pipelineData ? (
              <span
                className="font-mono text-sm text-white overflow-hidden text-ellipsis whitespace-nowrap block"
                title={pipelineData.step}
              >
                {pipelineData.step}
              </span>
            ) : (
              <span className="text-neutral-500">—</span>
            )}
          </div>

          {/* Step Status */}
          <div
            data-testid="spec-card-step-status"
            style={{ width: '100px' }}
            className="flex justify-center"
          >
            {pipelineData ? (
              <Chip status={pipelineData.status as ChipProps['status']}>
                {pipelineData.status}
              </Chip>
            ) : (
              <Chip status="backlog">backlog</Chip>
            )}
          </div>

          {/* Pipeline Iteration */}
          <div
            data-testid="spec-card-pipeline-iteration"
            style={{ width: '60px' }}
            className="text-center"
          >
            {pipelineData ? (
              <Label>{pipelineData.iteration}</Label>
            ) : (
              <span className="text-neutral-500">—</span>
            )}
          </div>
        </>
      )}
    </div>
  );
};
