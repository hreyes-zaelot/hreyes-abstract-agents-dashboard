'use client';

import { Chip } from '@/components/atoms/Chip';
import { Body, Label } from '@/components/atoms/Typography';

export interface PipelineSummaryRowProps {
  pipelineState: {
    step: string;
    status: string;
    iteration: number;
    branch_name: string;
  };
  repositoryFullName: string;
}

export const PipelineSummaryRow = ({
  pipelineState,
  repositoryFullName,
}: PipelineSummaryRowProps) => {
  const { step, status, iteration, branch_name } = pipelineState;
  const branchUrl = `https://github.com/${repositoryFullName}/tree/${branch_name}`;
  const truncatedBranch =
    branch_name.length > 20 ? `${branch_name.slice(0, 20)}…` : branch_name;

  return (
    <div
      data-testid="pipeline-summary-row"
      className="flex items-start justify-between rounded-lg border border-neutral-700 bg-neutral-800 p-4"
    >
      {/* Current Step */}
      <div className="flex flex-col gap-1">
        <Label className="text-neutral-400 font-normal">Current Step</Label>
        <Body as="span" className="font-semibold text-white font-mono">
          {step}
        </Body>
      </div>

      {/* Status */}
      <div className="flex flex-col gap-1">
        <Label className="text-neutral-400 font-normal">Status</Label>
        <Chip status={status as Parameters<typeof Chip>[0]['status']}>
          {status}
        </Chip>
      </div>

      {/* Iteration */}
      <div className="flex flex-col gap-1">
        <Label className="text-neutral-400 font-normal">Iteration</Label>
        <Body as="span" className="font-semibold text-white">
          {iteration}
        </Body>
      </div>

      {/* Branch */}
      <div className="flex flex-col gap-1">
        <Label className="text-neutral-400 font-normal">Branch</Label>
        <a
          href={branchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-primary-400 overflow-hidden text-ellipsis whitespace-nowrap"
          style={{ maxWidth: '160px' }}
          title={branch_name}
        >
          <Body
            as="span"
            className="font-semibold overflow-hidden text-ellipsis whitespace-nowrap"
          >
            {truncatedBranch}
          </Body>
          <svg
            aria-hidden="true"
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            className="shrink-0"
          >
            <path
              d="M2 10L10 2M10 2H4M10 2V8"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </a>
      </div>
    </div>
  );
};
