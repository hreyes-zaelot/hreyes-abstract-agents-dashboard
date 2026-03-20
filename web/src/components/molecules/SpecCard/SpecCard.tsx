'use client';

import type { KeyboardEvent } from 'react';
import type { PipelineStatus, SpecListItem } from '@/api/specs';
import type { ChipProps } from '@/components/atoms/Chip';
import { Chip } from '@/components/atoms/Chip';
import { Body, Label } from '@/components/atoms/Typography';

export interface SpecCardProps {
  spec: SpecListItem;
  isSelected: boolean;
  onCardClick: (specId: string) => void;
  onIdClick: (specId: string) => void;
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
}: SpecCardProps) => {
  const statusKey = (spec.pipeline_status ?? 'backlog') as PipelineStatus;
  const config = statusConfig[statusKey];

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onCardClick(spec.id);
    }
  };

  const selectedClasses = isSelected
    ? 'bg-primary-50 border-l-[3px] border-l-primary-400'
    : 'bg-white border-l-[3px] border-l-transparent';

  return (
    // biome-ignore lint/a11y/useSemanticElements: nested <button> (spec ID) prevents using <button> as outer element
    <div
      data-testid="spec-card"
      role="button"
      tabIndex={0}
      className={`flex items-center gap-4 px-4 py-3 cursor-pointer border-b border-neutral-100 transition-colors duration-150 hover:bg-neutral-50 ${selectedClasses}`}
      onClick={() => onCardClick(spec.id)}
      onKeyDown={handleKeyDown}
    >
      {/* Spec ID */}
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

      {/* Pipeline Status */}
      <div className="shrink-0">
        <Chip status={config.chipStatus}>{config.label}</Chip>
      </div>

      {/* Iteration Count */}
      <Label data-testid="spec-card-iterations">{spec.iteration_count}</Label>

      {/* Inner Steps Count */}
      <Label data-testid="spec-card-steps">{spec.inner_steps_count}</Label>

      {/* Cost */}
      <Label data-testid="spec-card-cost">{formatCurrency(spec.cost)}</Label>

      {/* Creation Date */}
      <Label data-testid="spec-card-date">{formatDate(spec.created_at)}</Label>
    </div>
  );
};
