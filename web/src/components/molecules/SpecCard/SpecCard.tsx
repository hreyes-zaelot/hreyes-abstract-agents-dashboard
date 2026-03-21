'use client';

import type { KeyboardEvent } from 'react';
import type { PipelineListData } from '@/api/github';
import type { DisplayPipelineStatus, MergedSpecListItem } from '@/api/specs';
import type { ChipProps } from '@/components/atoms/Chip';
import { Chip } from '@/components/atoms/Chip';
import { Body, Label } from '@/components/atoms/Typography';

export interface SpecCardProps {
  spec: MergedSpecListItem;
  isSelected: boolean;
  onCardClick: (specId: string) => void;
  onIdClick: (specId: string) => void;
  pipelineData?: PipelineListData | undefined;
}

interface StatusConfig {
  chipStatus: ChipProps['status'];
  label: string;
}

const statusConfig: Record<DisplayPipelineStatus, StatusConfig> = {
  backlog: { chipStatus: 'backlog', label: 'Backlog' },
  done: { chipStatus: 'done', label: 'Done' },
};

const formatCurrency = (value: number): string => `$${value.toFixed(2)}`;

const formatDate = (isoString: string): string =>
  new Date(isoString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

const formatTokensCompact = (n: number): string => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
};

export const SpecCard = ({
  spec,
  isSelected,
  onCardClick,
  onIdClick,
  pipelineData,
}: SpecCardProps) => {
  const isDb = spec.source === 'db';
  const config = statusConfig[spec.pipeline_status];

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onCardClick(spec.id);
    }
  };

  const selectedStyle =
    isSelected && isDb
      ? {
          backgroundColor: 'var(--color-primary-50)',
          borderLeft: '3px solid var(--color-primary-400)',
        }
      : {
          backgroundColor: '#ffffff',
          borderLeft: '3px solid transparent',
        };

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
      style={{
        display: 'grid',
        gridTemplateColumns: '80px 1fr 100px 100px 80px 100px',
        alignItems: 'center',
        padding: '12px 16px',
        borderBottom: '1px solid var(--color-neutral-100)',
        transition: 'background-color 150ms ease',
        cursor: isDb ? 'pointer' : 'default',
        ...selectedStyle,
      }}
      className={isDb ? 'hover:bg-neutral-50' : ''}
      {...cardProps}
    >
      {/* Spec ID */}
      {isDb ? (
        <button
          type="button"
          data-testid="spec-card-id"
          style={{
            color: 'var(--color-primary-500)',
            cursor: 'pointer',
            fontFamily: 'monospace',
            background: 'none',
            border: 'none',
            padding: 0,
            textAlign: 'left',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
          onClick={e => {
            e.stopPropagation();
            onIdClick(spec.id);
          }}
        >
          <Body as="span">{spec.id.slice(0, 8)}</Body>
        </button>
      ) : (
        <span
          data-testid="spec-card-id"
          style={{
            color: 'var(--color-neutral-500)',
            fontFamily: 'monospace',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          <Body as="span">{spec.id.slice(0, 8)}</Body>
        </span>
      )}

      {/* Title */}
      <div
        data-testid="spec-card-title"
        style={{
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          textOverflow: 'ellipsis',
          color: 'var(--color-neutral-700)',
        }}
      >
        <Body as="span">{spec.title}</Body>
      </div>

      {/* Status */}
      <div>
        <Chip status={config.chipStatus}>{config.label}</Chip>
      </div>

      {/* Tokens */}
      <div data-testid="spec-card-tokens">
        {pipelineData !== undefined ? (
          pipelineData.total_tokens !== null ? (
            <Label style={{ color: 'var(--color-neutral-700)' }}>
              {formatTokensCompact(pipelineData.total_tokens)}
            </Label>
          ) : (
            <Label
              style={{
                color: 'var(--color-neutral-400)',
                fontStyle: 'italic',
              }}
            >
              Pending
            </Label>
          )
        ) : (
          <Label style={{ color: 'var(--color-neutral-400)' }}>—</Label>
        )}
      </div>

      {/* Cost */}
      <div data-testid="spec-card-cost">
        {pipelineData !== undefined ? (
          pipelineData.total_cost_usd !== null ? (
            <Label style={{ color: 'var(--color-neutral-700)' }}>
              {formatCurrency(pipelineData.total_cost_usd)}
            </Label>
          ) : (
            <Label
              style={{
                color: 'var(--color-neutral-400)',
                fontStyle: 'italic',
              }}
            >
              Pending
            </Label>
          )
        ) : (
          <Label style={{ color: 'var(--color-neutral-400)' }}>—</Label>
        )}
      </div>

      {/* Date */}
      <div data-testid="spec-card-date">
        <Label
          style={{
            color: 'var(--color-neutral-700)',
          }}
        >
          {spec.created_at !== null ? formatDate(spec.created_at) : '—'}
        </Label>
      </div>
    </div>
  );
};
