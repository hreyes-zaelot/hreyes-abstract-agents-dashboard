'use client';

import { useState } from 'react';
import type { BranchCommit } from '@/api/github/types';

export interface CommitRowProps {
  commit: BranchCommit;
  stepTokens?: number | null;
  pipelineComplete?: boolean;
}

const formatDate = (dateStr: string): string => {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
};

const formatNumber = (n: number): string => n.toLocaleString('en-US');

const statusDotColor = (status: string | null): string => {
  if (status === 'SUCCESS') return '#22c55e';
  if (status === 'FAILURE' || status === 'FAILED') return '#ef4444';
  return '#f59e0b';
};

const rowContentStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '8px',
} as const;

const secondLineStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  marginTop: '4px',
} as const;

interface RowContentProps {
  commit: BranchCommit;
  dotColor: string;
  dateDisplay: string;
}

const RowContent = ({ commit, dotColor, dateDisplay }: RowContentProps) => (
  <>
    <div style={rowContentStyle}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span
          style={{
            display: 'inline-block',
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: dotColor,
            flexShrink: 0,
          }}
          aria-hidden="true"
        />
        {commit.is_pipeline_step ? (
          <span
            style={{
              fontWeight: '600',
              color: 'var(--color-neutral-700)',
            }}
          >
            {commit.parsed_step_name}
          </span>
        ) : (
          <span style={{ color: 'var(--color-neutral-500)' }}>
            {commit.message}
          </span>
        )}
      </div>
      <span
        style={{
          color: 'var(--color-neutral-400)',
          fontSize: 'var(--font-size-caption, 13px)',
          flexShrink: 0,
        }}
      >
        {dateDisplay}
      </span>
    </div>
    <div style={secondLineStyle}>
      <span
        style={{
          fontFamily: 'monospace',
          color: 'var(--color-neutral-500)',
          fontSize: '12px',
        }}
      >
        {commit.sha.slice(0, 7)}
      </span>
      <span style={{ color: 'var(--color-neutral-500)' }}>·</span>
      <span style={{ color: 'var(--color-neutral-400)' }}>{commit.author}</span>
    </div>
  </>
);

const stepTokensDisplay = (
  stepTokens: number | null | undefined,
  pipelineComplete: boolean
): string => {
  if (typeof stepTokens === 'number') {
    return formatNumber(stepTokens);
  }
  if (!pipelineComplete) {
    return 'Pending';
  }
  return '—';
};

export const CommitRow = ({
  commit,
  stepTokens,
  pipelineComplete = false,
}: CommitRowProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const dotColor = commit.is_pipeline_step
    ? statusDotColor(commit.parsed_status)
    : 'var(--color-neutral-300)';

  const dateDisplay = formatDate(commit.date);

  const innerPaddingStyle = {
    paddingTop: '12px',
    paddingBottom: '12px',
    paddingLeft: '16px',
    paddingRight: '16px',
    borderBottom: '1px solid var(--color-neutral-200)',
    backgroundColor: '#ffffff',
  } as const;

  return (
    <div data-testid="commit-row">
      {commit.is_pipeline_step ? (
        <button
          type="button"
          onClick={() => setIsExpanded(prev => !prev)}
          className="hover:bg-neutral-50"
          style={{
            all: 'unset',
            display: 'block',
            width: '100%',
            boxSizing: 'border-box',
            cursor: 'pointer',
            ...innerPaddingStyle,
          }}
        >
          <RowContent
            commit={commit}
            dotColor={dotColor}
            dateDisplay={dateDisplay}
          />
        </button>
      ) : (
        <div style={{ ...innerPaddingStyle, cursor: 'default' }}>
          <RowContent
            commit={commit}
            dotColor={dotColor}
            dateDisplay={dateDisplay}
          />
        </div>
      )}

      {commit.is_pipeline_step && isExpanded && (
        <div
          data-testid="commit-row-detail"
          style={{
            backgroundColor: 'var(--color-neutral-50)',
            border: '1px solid var(--color-neutral-200)',
            borderRadius: '6px',
            padding: '12px',
            margin: '0 16px 12px',
          }}
        >
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            {commit.file_metrics && (
              <span>
                <span style={{ color: '#22c55e' }}>
                  +{commit.file_metrics.files_added}
                </span>{' '}
                <span style={{ color: '#f59e0b' }}>
                  ~{commit.file_metrics.files_modified}
                </span>{' '}
                <span style={{ color: '#ef4444' }}>
                  -{commit.file_metrics.files_deleted}
                </span>
              </span>
            )}
            <span style={{ color: 'var(--color-neutral-700)' }}>
              Step Tokens:{' '}
              <strong>{stepTokensDisplay(stepTokens, pipelineComplete)}</strong>
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
