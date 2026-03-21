'use client';

import { useState } from 'react';
import type { BranchCommit } from '@/api/github/types';

export interface CommitRowProps {
  commit: BranchCommit;
}

const formatDate = (dateStr: string): string => {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
};

const formatNumber = (n: number | null | undefined): string =>
  n != null ? n.toLocaleString('en-US') : '0';

const formatCost = (n: number | null | undefined): string =>
  `$${(n ?? 0).toFixed(2)}`;

const statusDotColor = (status: string | null): string => {
  if (status === 'SUCCESS') return 'var(--color-success, #22c55e)';
  if (status === 'FAILURE' || status === 'FAILED')
    return 'var(--color-error, #ef4444)';
  return 'var(--color-warning, #f59e0b)';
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
          <span style={{ fontWeight: 'var(--font-weight-semibold, 600)' }}>
            {commit.parsed_step_name}
          </span>
        ) : (
          <span style={{ color: 'var(--color-neutral-400, #a1a1aa)' }}>
            {commit.message}
          </span>
        )}
      </div>
      <span
        style={{
          color: 'var(--color-neutral-400, #a1a1aa)',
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
          color: 'var(--color-neutral-500, #71717a)',
          fontSize: '12px',
        }}
      >
        {commit.sha.slice(0, 7)}
      </span>
      <span style={{ color: 'var(--color-neutral-500, #71717a)' }}>·</span>
      <span style={{ color: 'var(--color-neutral-400, #a1a1aa)' }}>
        {commit.author}
      </span>
    </div>
  </>
);

export const CommitRow = ({ commit }: CommitRowProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const dotColor = commit.is_pipeline_step
    ? statusDotColor(commit.parsed_status)
    : 'var(--color-neutral-600, #52525b)';

  const dateDisplay = formatDate(commit.date);

  const innerPaddingStyle = {
    paddingTop: 'var(--spacing-3, 12px)',
    paddingBottom: 'var(--spacing-3, 12px)',
    paddingLeft: 'var(--spacing-4, 16px)',
    paddingRight: 'var(--spacing-4, 16px)',
    borderBottom: '1px solid var(--color-neutral-800, #27272a)',
  } as const;

  return (
    <div data-testid="commit-row">
      {commit.is_pipeline_step ? (
        <button
          type="button"
          onClick={() => setIsExpanded(prev => !prev)}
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

      {commit.is_pipeline_step && isExpanded && commit.metrics && (
        <div
          data-testid="commit-row-detail"
          style={{
            backgroundColor: 'var(--color-neutral-900, #18181b)',
            border: '1px solid var(--color-neutral-700, #3f3f46)',
            borderRadius: 'var(--radius-md, 6px)',
            padding: 'var(--spacing-3, 12px)',
            margin: '0 var(--spacing-4, 16px) var(--spacing-3, 12px)',
          }}
        >
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            <span>
              <span style={{ color: 'var(--color-success, #22c55e)' }}>
                +{commit.metrics.files_added}
              </span>{' '}
              <span style={{ color: 'var(--color-warning, #f59e0b)' }}>
                ~{commit.metrics.files_modified}
              </span>{' '}
              <span style={{ color: 'var(--color-error, #ef4444)' }}>
                -{commit.metrics.files_deleted}
              </span>
            </span>
            <span>
              Tokens In:{' '}
              <strong>{formatNumber(commit.metrics.input_tokens)}</strong>
            </span>
            <span>
              Tokens Out:{' '}
              <strong>{formatNumber(commit.metrics.output_tokens)}</strong>
            </span>
            <span>
              Cost: <strong>{formatCost(commit.metrics.total_cost_usd)}</strong>
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
