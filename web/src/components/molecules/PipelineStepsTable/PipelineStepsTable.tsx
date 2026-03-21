'use client';

import { useState } from 'react';
import { Chip } from '@/components/atoms/Chip';
import { Label } from '@/components/atoms/Typography';

export interface StepRowData {
  step_number: number;
  step_name: string;
  status: string;
  input_tokens: number | null;
  output_tokens: number | null;
  cost: number | null;
  error: string | null;
  isCurrentStep?: boolean;
}

export interface PipelineStepsTableProps {
  steps: StepRowData[];
  pipelineStatus: 'in_progress' | 'completed';
}

const formatNumber = (n: number) => n.toLocaleString('en-US');
const formatCost = (n: number) => `$${n.toFixed(2)}`;

const isCompletedStatus = (status: string) =>
  status !== 'pending' && status !== 'in_progress';

export const PipelineStepsTable = ({
  steps,
  pipelineStatus,
}: PipelineStepsTableProps) => {
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

  const toggleRow = (num: number) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(num)) {
        next.delete(num);
      } else {
        next.add(num);
      }
      return next;
    });
  };

  const completedSteps = steps.filter(s => isCompletedStatus(s.status));
  const totalInput = completedSteps.reduce(
    (sum, s) => sum + (s.input_tokens ?? 0),
    0
  );
  const totalOutput = completedSteps.reduce(
    (sum, s) => sum + (s.output_tokens ?? 0),
    0
  );
  const totalCost = completedSteps.reduce((sum, s) => sum + (s.cost ?? 0), 0);

  return (
    <div data-testid="pipeline-steps-table" className="w-full overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-neutral-700">
            <th className="w-8 py-2 text-right">
              <Label className="text-neutral-400 font-semibold">#</Label>
            </th>
            <th className="py-2 text-left">
              <Label className="text-neutral-400 font-semibold">Step</Label>
            </th>
            <th className="w-24 py-2 text-center">
              <Label className="text-neutral-400 font-semibold">Status</Label>
            </th>
            <th className="w-20 py-2 text-right">
              <Label className="text-neutral-400 font-semibold">Input</Label>
            </th>
            <th className="w-20 py-2 text-right">
              <Label className="text-neutral-400 font-semibold">Output</Label>
            </th>
            <th className="w-16 py-2 text-right">
              <Label className="text-neutral-400 font-semibold">Cost</Label>
            </th>
          </tr>
        </thead>
        <tbody>
          {steps.map(step => {
            const isCurrent =
              step.isCurrentStep && pipelineStatus === 'in_progress';
            const isPending = step.status === 'pending';
            const isCompleted = isCompletedStatus(step.status);
            const hasError = step.error !== null;
            const isExpanded = expandedRows.has(step.step_number);

            return (
              <>
                <tr
                  key={step.step_number}
                  className={`border-b min-h-[40px] ${
                    isCurrent
                      ? 'border-l-[3px] border-l-primary-400 bg-primary-400/[0.08]'
                      : 'border-b-neutral-800'
                  } ${hasError ? 'cursor-pointer' : ''} ${
                    isCompleted && !isCurrent ? 'hover:bg-neutral-800/50' : ''
                  }`}
                  onClick={() => hasError && toggleRow(step.step_number)}
                >
                  {/* # column */}
                  <td className="py-2 text-right pr-2">
                    {isCurrent ? (
                      <span className="inline-block h-3 w-3 rounded-full bg-primary-400 animate-pulse" />
                    ) : (
                      <Label className="text-neutral-400">
                        {step.step_number}
                      </Label>
                    )}
                  </td>

                  {/* Step name */}
                  <td className="py-2">
                    <span
                      className={`font-mono text-sm ${
                        isPending ? 'text-neutral-500' : 'text-white'
                      }`}
                    >
                      {step.step_name}
                    </span>
                  </td>

                  {/* Status */}
                  <td className="py-2 text-center">
                    <div className="inline-flex items-center gap-1">
                      <Chip
                        status={
                          step.status as Parameters<typeof Chip>[0]['status']
                        }
                      >
                        {step.status}
                      </Chip>
                      {hasError && (
                        <svg
                          aria-hidden="true"
                          width="14"
                          height="14"
                          viewBox="0 0 14 14"
                          fill="none"
                          className="text-red-500 shrink-0"
                        >
                          <circle
                            cx="7"
                            cy="7"
                            r="6"
                            stroke="currentColor"
                            strokeWidth="1.5"
                          />
                          <line
                            x1="7"
                            y1="4"
                            x2="7"
                            y2="7.5"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                          />
                          <circle cx="7" cy="10" r="0.75" fill="currentColor" />
                        </svg>
                      )}
                    </div>
                  </td>

                  {/* Input tokens */}
                  <td className="py-2 text-right">
                    {step.input_tokens !== null ? (
                      <Label>{formatNumber(step.input_tokens)}</Label>
                    ) : (
                      <Label className="text-neutral-600">—</Label>
                    )}
                  </td>

                  {/* Output tokens */}
                  <td className="py-2 text-right">
                    {step.output_tokens !== null ? (
                      <Label>{formatNumber(step.output_tokens)}</Label>
                    ) : (
                      <Label className="text-neutral-600">—</Label>
                    )}
                  </td>

                  {/* Cost */}
                  <td className="py-2 text-right">
                    {step.cost !== null ? (
                      <Label>{formatCost(step.cost)}</Label>
                    ) : (
                      <Label className="text-neutral-600">—</Label>
                    )}
                  </td>
                </tr>

                {/* Error expansion row */}
                {hasError && isExpanded && (
                  <tr key={`${step.step_number}-error`}>
                    <td colSpan={6}>
                      <div className="border-l-[3px] border-l-red-500 bg-red-500/[0.08] px-3 py-3">
                        <pre className="font-mono text-xs text-neutral-200 whitespace-pre-wrap">
                          {step.error}
                        </pre>
                      </div>
                    </td>
                  </tr>
                )}
              </>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-neutral-700 bg-neutral-800/50">
            <td />
            <td className="py-2">
              <Label className="font-semibold text-white">Total</Label>
            </td>
            <td />
            <td className="py-2 text-right">
              <Label className="font-semibold">
                {formatNumber(totalInput)}
              </Label>
            </td>
            <td className="py-2 text-right">
              <Label className="font-semibold">
                {formatNumber(totalOutput)}
              </Label>
            </td>
            <td className="py-2 text-right">
              <Label className="font-semibold">{formatCost(totalCost)}</Label>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};
