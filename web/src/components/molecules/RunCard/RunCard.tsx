'use client';

import { useEffect, useState } from 'react';
import type { RunListItem, RunStatus } from '@/api/runs';
import { Button } from '@/components/atoms/Button';
import type { ChipProps } from '@/components/atoms/Chip';
import { Chip } from '@/components/atoms/Chip';
import { Body, Label } from '@/components/atoms/Typography';

export interface RunCardProps {
  run: RunListItem;
  onCardClick: (runId: string) => void;
  onPlay: (runId: string) => void;
  isPlayDisabled: boolean;
  disabledTooltip?: string;
}

const STATUS_CHIP_MAP: Record<RunStatus, ChipProps['status']> = {
  draft: 'backlog',
  queued: 'pending',
  running: 'in_progress',
  completed: 'done',
  failed: 'failure',
};

const STATUS_LABEL_MAP: Record<RunStatus, string> = {
  draft: 'Draft',
  queued: 'Queued',
  running: 'Running',
  completed: 'Completed',
  failed: 'Failed',
};

const formatDate = (isoString: string): string =>
  new Date(isoString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

const formatDuration = (startedAt: string, endedAt: string | null): string => {
  const start = new Date(startedAt).getTime();
  const end = endedAt ? new Date(endedAt).getTime() : Date.now();
  const totalSeconds = Math.floor((end - start) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
};

const LiveDuration = ({ startedAt }: { startedAt: string }) => {
  const [duration, setDuration] = useState(() =>
    formatDuration(startedAt, null)
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setDuration(formatDuration(startedAt, null));
    }, 1000);
    return () => clearInterval(interval);
  }, [startedAt]);

  return (
    <Label style={{ color: 'var(--color-neutral-500)' }}>{duration}</Label>
  );
};

export const RunCard = ({
  run,
  onCardClick,
  onPlay,
  isPlayDisabled,
  disabledTooltip,
}: RunCardProps) => {
  const status = run?.status ?? 'draft';
  const showPlay = status === 'draft' || status === 'failed';
  const showActive = status === 'running';
  const chipStatus = STATUS_CHIP_MAP[status] ?? 'backlog';
  const chipLabel = STATUS_LABEL_MAP[status] ?? status;

  const handleCardClick = () => onCardClick(run.id);
  const handlePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    onPlay(run.id);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      data-testid="run-card"
      onClick={handleCardClick}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') handleCardClick();
      }}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 'var(--spacing-4)',
        backgroundColor: '#ffffff',
        border: '1px solid var(--color-neutral-200)',
        borderRadius: 'var(--radius-lg)',
        cursor: 'pointer',
        transition: 'border-color 0.15s',
        width: '100%',
        textAlign: 'left',
      }}
      onMouseEnter={e =>
        ((e.currentTarget as HTMLDivElement).style.borderColor =
          'var(--color-neutral-300)')
      }
      onMouseLeave={e =>
        ((e.currentTarget as HTMLDivElement).style.borderColor =
          'var(--color-neutral-200)')
      }
    >
      {/* Left section */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--spacing-2)',
          flex: 1,
          minWidth: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--spacing-3)',
          }}
        >
          <span style={{ color: 'var(--color-neutral-700)' }}>
            <Body weight="medium">{run?.name ?? ''}</Body>
          </span>
          <Chip status={chipStatus}>{chipLabel}</Chip>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--spacing-3)',
          }}
        >
          <Label style={{ color: 'var(--color-neutral-500)' }}>
            {run?.spec_count ?? 0}{' '}
            {(run?.spec_count ?? 0) === 1 ? 'spec' : 'specs'}
          </Label>
          <Label style={{ color: 'var(--color-neutral-400)' }}>
            {run?.created_at ? formatDate(run.created_at) : ''}
          </Label>
          {run?.started_at && status === 'running' && (
            <LiveDuration startedAt={run.started_at} />
          )}
          {run?.started_at && status !== 'running' && (
            <Label style={{ color: 'var(--color-neutral-500)' }}>
              {formatDuration(run.started_at, run?.completed_at ?? null)}
            </Label>
          )}
        </div>
      </div>

      {/* Right section */}
      <div style={{ marginLeft: 'var(--spacing-4)', flexShrink: 0 }}>
        {showPlay && (
          <div title={isPlayDisabled ? disabledTooltip : undefined}>
            <Button
              variant="icon"
              onClick={handlePlay}
              disabled={isPlayDisabled}
              aria-label="Execute run"
              data-testid="run-card-play-button"
            >
              <svg
                aria-hidden="true"
                className="h-4 w-4"
                viewBox="0 0 16 16"
                fill="currentColor"
              >
                <path d="M5 3.5l8 4.5-8 4.5V3.5z" />
              </svg>
            </Button>
          </div>
        )}
        {showActive && (
          <div
            data-testid="run-card-active-indicator"
            style={{
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              backgroundColor: 'var(--color-primary-400)',
              animation: 'pulse 1.5s ease-in-out infinite',
            }}
            aria-hidden="true"
          />
        )}
      </div>
    </div>
  );
};
