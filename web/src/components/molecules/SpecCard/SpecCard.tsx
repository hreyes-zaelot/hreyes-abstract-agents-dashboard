'use client';

import type { DisplayPipelineStatus, MergedSpecListItem } from '@/api/specs';
import type { ChipProps } from '@/components/atoms/Chip';
import { Chip } from '@/components/atoms/Chip';
import { Body, Label } from '@/components/atoms/Typography';

export interface SpecCardProps {
  spec: MergedSpecListItem;
  onIdClick: (specId: string) => void;
}

interface StatusConfig {
  chipStatus: ChipProps['status'];
  label: string;
}

const statusConfig: Record<DisplayPipelineStatus, StatusConfig> = {
  backlog: { chipStatus: 'backlog', label: 'Backlog' },
  done: { chipStatus: 'done', label: 'Done' },
};

const formatDate = (isoString: string): string =>
  new Date(isoString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

export const SpecCard = ({ spec, onIdClick }: SpecCardProps) => {
  const isDb = spec.source === 'db';
  const config = statusConfig[spec.pipeline_status ?? 'backlog'];

  return (
    <div
      data-testid="spec-card"
      data-source={!isDb ? 'folder-only' : undefined}
      className="group transition-colors duration-fast ease-out-quart hover:bg-neutral-50"
      style={{
        display: 'grid',
        gridTemplateColumns: '80px 1fr 120px 120px',
        alignItems: 'center',
        padding: '12px 16px',
        backgroundColor: '#ffffff',
        borderBottom: '1px solid var(--color-neutral-100)',
        borderLeft: '2px solid transparent',
        transition:
          'background-color 80ms ease-out, border-left-color 80ms ease-out',
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLDivElement).style.borderLeftColor =
          'var(--color-primary-300)';
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLDivElement).style.borderLeftColor =
          'transparent';
      }}
    >
      {/* Spec ID */}
      {isDb ? (
        <button
          type="button"
          data-testid="spec-card-id"
          className="hover:underline"
          style={{
            color: 'var(--color-primary-400)',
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
          onClick={() => onIdClick(spec.id)}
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
          color: 'var(--color-neutral-800)',
          fontWeight: 500,
        }}
      >
        <Body as="span">{spec?.title ?? ''}</Body>
      </div>

      {/* Status */}
      <div>
        <Chip status={config.chipStatus}>{config.label}</Chip>
      </div>

      {/* Date */}
      <div data-testid="spec-card-date">
        <Label style={{ color: 'var(--color-neutral-500)' }}>
          {spec.created_at !== null ? formatDate(spec.created_at) : '\u2014'}
        </Label>
      </div>
    </div>
  );
};
