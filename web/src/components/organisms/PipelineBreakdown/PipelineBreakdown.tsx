'use client';

import { Button } from '@/components/atoms/Button';
import { ExecutionReport } from '@/components/molecules/ExecutionReport';
import { PipelineStepsTable } from '@/components/molecules/PipelineStepsTable';
import { PipelineSummaryRow } from '@/components/molecules/PipelineSummaryRow';
import { useSpecPipeline } from '@/hooks/queries/useSpecPipeline';

export interface PipelineBreakdownProps {
  specId: string;
  repositoryFullName: string;
}

export const PipelineBreakdown = ({
  specId,
  repositoryFullName,
}: PipelineBreakdownProps) => {
  const { data, isLoading, isError, refetch, steps } = useSpecPipeline(specId);

  if (isLoading) {
    return (
      <div data-testid="pipeline-breakdown" className="flex flex-col gap-4">
        {/* Summary row skeleton */}
        <div className="flex gap-4">
          {[1, 2, 3, 4].map(i => (
            <div
              key={i}
              className="h-12 flex-1 rounded-lg bg-neutral-800 animate-pulse"
            />
          ))}
        </div>
        {/* Steps table skeleton */}
        <div className="flex flex-col gap-2">
          {[
            'initialize',
            'load_specs',
            'load_state',
            'load_external_context',
            'plan',
            'generate_ab_files',
            'translate_ab_to_code',
            'validate_mapping',
            'lint_code',
            'fix_compilation_errors',
            'review_code',
            'test_and_fix',
            'install_and_start',
            'e2e_test_and_fix',
          ].map(step => (
            <div
              key={step}
              className="h-10 w-full rounded bg-neutral-800 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div data-testid="pipeline-breakdown">
        <div className="flex flex-col items-center gap-4 rounded-lg border border-neutral-700 bg-neutral-800 p-5 text-center">
          <svg
            aria-hidden="true"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            className="text-amber-500"
          >
            <path
              d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div>
            <p className="font-semibold text-white">
              Could not load pipeline data from GitHub
            </p>
            <p className="mt-1 text-neutral-400 text-xs">
              Check your connection in Settings or try again later.
            </p>
          </div>
          <Button variant="secondary" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { pipeline_state, report } = data;
  const pipelineStatus =
    pipeline_state.status === 'in_progress' ? 'in_progress' : 'completed';

  const tableSteps = steps.map(s => ({
    step_number: s.number,
    step_name: s.name,
    status: s.status,
    input_tokens: s.inputTokens,
    output_tokens: s.outputTokens,
    cost: s.cost,
    error: s.error,
    isCurrentStep: s.isCurrentStep,
  }));

  return (
    <div data-testid="pipeline-breakdown" className="flex flex-col gap-4">
      <PipelineSummaryRow
        pipelineState={pipeline_state}
        repositoryFullName={repositoryFullName}
      />
      <PipelineStepsTable steps={tableSteps} pipelineStatus={pipelineStatus} />
      {report && (
        <ExecutionReport
          report={{
            started_at: report.started_at,
            completed_at: report.completed_at,
            duration_seconds: report.duration_seconds,
            status: report.status,
            files_created: report.files_created.length,
            files_updated: report.files_updated.length,
            tokens_by_skill: report.tokens_by_skill,
          }}
        />
      )}
    </div>
  );
};
