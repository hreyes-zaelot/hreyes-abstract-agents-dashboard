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

const statusDotColorClass = (status: string | null): string => {
  if (status === 'SUCCESS') return 'bg-green-500';
  if (status === 'FAILURE' || status === 'FAILED') return 'bg-red-500';
  return 'bg-yellow-500';
};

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
  return '\u2014';
};

export const CommitRow = ({
  commit,
  stepTokens,
  pipelineComplete = false,
}: CommitRowProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const dotColorClass = commit.is_pipeline_step
    ? statusDotColorClass(commit.parsed_status)
    : 'bg-neutral-300';

  const dateDisplay = formatDate(commit.date);

  const rowContent = (
    <>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-block h-2 w-2 shrink-0 rounded-full ${dotColorClass}`}
            aria-hidden="true"
          />
          {commit.is_pipeline_step ? (
            <span className="font-semibold text-neutral-700 text-sm">
              {commit.parsed_step_name}
            </span>
          ) : (
            <span className="text-neutral-500 text-sm">{commit.message}</span>
          )}
        </div>
        <span className="shrink-0 text-caption text-neutral-400">
          {dateDisplay}
        </span>
      </div>
      <div className="mt-1 flex items-center gap-1.5">
        <span className="font-mono text-xs text-neutral-500">
          {commit.sha.slice(0, 7)}
        </span>
        <span className="text-neutral-400 text-xs">·</span>
        <span className="text-neutral-400 text-xs">{commit.author}</span>
      </div>
    </>
  );

  return (
    <div data-testid="commit-row">
      {commit.is_pipeline_step ? (
        <button
          type="button"
          onClick={() => setIsExpanded(prev => !prev)}
          className="w-full text-left bg-white px-4 py-3 border-b border-neutral-200 cursor-pointer transition-colors duration-fast ease-out-quart hover:bg-neutral-50"
        >
          {rowContent}
        </button>
      ) : (
        <div className="bg-white px-4 py-3 border-b border-neutral-200 cursor-default">
          {rowContent}
        </div>
      )}

      {commit.is_pipeline_step && (
        <div
          className="grid transition-all duration-normal ease-out-quart"
          style={{ gridTemplateRows: isExpanded ? '1fr' : '0fr' }}
        >
          <div className="overflow-hidden">
            {isExpanded && (
              <div
                data-testid="commit-row-detail"
                className="mx-4 mb-3 rounded-md border border-neutral-200 bg-neutral-50 p-3"
              >
                <div className="flex flex-wrap gap-4">
                  {commit.file_metrics && (
                    <span className="text-sm">
                      <span className="text-green-500">
                        +{commit.file_metrics.files_added}
                      </span>{' '}
                      <span className="text-yellow-500">
                        ~{commit.file_metrics.files_modified}
                      </span>{' '}
                      <span className="text-red-500">
                        -{commit.file_metrics.files_deleted}
                      </span>
                    </span>
                  )}
                  <span className="text-sm text-neutral-700">
                    Step Tokens:{' '}
                    <strong>
                      {stepTokensDisplay(stepTokens, pipelineComplete)}
                    </strong>
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
