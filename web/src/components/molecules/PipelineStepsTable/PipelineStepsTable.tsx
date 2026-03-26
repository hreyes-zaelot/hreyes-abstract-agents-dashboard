'use client';

import { useState } from 'react';
import type { ChipProps } from '@/components/atoms/Chip';
import { Chip } from '@/components/atoms/Chip';
import { Body, Label } from '@/components/atoms/Typography';

export interface PipelineStep {
  name: string;
  status: string;
  inputTokens: number | null;
  outputTokens: number | null;
  cost: number | null;
  isCurrentStep: boolean;
  error?: string | null;
}

export interface PipelineStepsTableProps {
  steps: PipelineStep[];
  pipelineComplete: boolean;
}

const STEP_STATUS_CHIP_MAP: Record<string, ChipProps['status']> = {
  success: 'success',
  failed: 'failure',
  skipped: 'skip',
  in_progress: 'in_progress',
  pending: 'pending',
  completed: 'completed',
};

const formatTokens = (n: number): string => n.toLocaleString('en-US');

export const PipelineStepsTable = ({
  steps,
  pipelineComplete,
}: PipelineStepsTableProps) => {
  const [expandedSteps, setExpandedSteps] = useState<Set<string>>(new Set());

  const toggleExpand = (stepName: string) => {
    setExpandedSteps(prev => {
      const next = new Set(prev);
      if (next.has(stepName)) {
        next.delete(stepName);
      } else {
        next.add(stepName);
      }
      return next;
    });
  };

  return (
    <div data-testid="pipeline-steps-table">
      {steps.map(step => {
        const chipStatus = STEP_STATUS_CHIP_MAP[step.status] ?? 'pending';
        const totalTokens =
          step.inputTokens !== null && step.outputTokens !== null
            ? step.inputTokens + step.outputTokens
            : null;
        const isFailed = step.status === 'failed';
        const isExpanded = expandedSteps.has(step.name);

        return (
          <div key={step.name}>
            {/* Step row */}
            <div
              data-testid="pipeline-step-row"
              className="transition-colors duration-fast ease-out-quart hover:bg-neutral-50"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--spacing-3)',
                padding: '10px 16px',
                borderBottom: '1px solid var(--color-neutral-100)',
              }}
            >
              {/* Status Indicator */}
              <Chip status={chipStatus}>{step.status}</Chip>

              {/* Step Name */}
              <div style={{ flex: 1, color: 'var(--color-neutral-700)' }}>
                <Body weight="semibold">{step.name}</Body>
              </div>

              {/* Cost / Duration */}
              {step.cost !== null && (
                <Label style={{ color: 'var(--color-neutral-400)' }}>
                  ${step.cost.toFixed(4)}
                </Label>
              )}

              {/* Tokens */}
              <Label style={{ color: 'var(--color-neutral-400)' }}>
                {totalTokens !== null
                  ? formatTokens(totalTokens)
                  : !pipelineComplete
                    ? 'Pending'
                    : '—'}
              </Label>

              {/* Expand toggle for failed steps */}
              {isFailed && (
                <button
                  type="button"
                  aria-label={isExpanded ? 'Collapse error' : 'Expand error'}
                  data-testid="pipeline-step-expand"
                  onClick={() => toggleExpand(step.name)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '2px 4px',
                    color: 'var(--color-neutral-400)',
                    transition: 'transform 0.15s',
                    transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                  }}
                >
                  <svg
                    aria-hidden="true"
                    className="h-4 w-4"
                    viewBox="0 0 16 16"
                    fill="currentColor"
                  >
                    <path d="M6 4l4 4-4 4V4z" />
                  </svg>
                </button>
              )}
            </div>

            {/* Error detail expansion */}
            {isFailed && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateRows: isExpanded ? '1fr' : '0fr',
                  transition: `grid-template-rows var(--duration-normal, 250ms) ease-out`,
                }}
              >
                <div style={{ overflow: 'hidden' }}>
                  <div
                    data-testid="pipeline-step-error"
                    className="rounded"
                    style={{
                      margin: '4px 16px 8px',
                      padding: '12px 16px',
                      backgroundColor: 'var(--color-danger-50)',
                      border: '1px solid var(--color-neutral-200)',
                      color: 'var(--color-danger-600)',
                    }}
                  >
                    <Body as="p">
                      {step.error ?? 'An error occurred during this step.'}
                    </Body>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
