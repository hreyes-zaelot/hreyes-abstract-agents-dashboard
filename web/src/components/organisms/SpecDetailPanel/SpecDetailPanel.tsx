'use client';

import type { FigmaRef, PipelineStatus } from '@/api/specs';
import type { ChipProps } from '@/components/atoms/Chip';
import { Chip } from '@/components/atoms/Chip';
import { Body, H2, Label } from '@/components/atoms/Typography';
import { SidePanel } from '@/components/molecules/SidePanel';
import { PipelineBreakdown } from '@/components/organisms/PipelineBreakdown';
import { useSpec } from '@/hooks/queries/useSpec';

export interface SpecDetailPanelProps {
  specId: string | null;
  onClose: () => void;
  isGitHubConnected?: boolean;
  repositoryFullName?: string | undefined;
}

interface StatusConfig {
  chipStatus: ChipProps['status'];
  label: string;
}

const statusConfig: Record<PipelineStatus, StatusConfig> = {
  backlog: { chipStatus: 'backlog', label: 'Backlog' },
  in_progress: { chipStatus: 'in-progress', label: 'In Progress' },
  ready: { chipStatus: 'ready-for-review', label: 'Ready' },
  done: { chipStatus: 'done', label: 'Done' },
  failed: { chipStatus: 'need-attention', label: 'Failed' },
};

const formatCurrency = (value: number): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(
    value
  );

const formatDate = (isoString: string): string =>
  new Date(isoString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

export const SpecDetailPanel = ({
  specId,
  onClose,
  isGitHubConnected = false,
  repositoryFullName,
}: SpecDetailPanelProps) => {
  const { data: spec, isLoading } = useSpec(specId);

  return (
    <div data-testid="spec-detail-panel">
      <SidePanel
        isOpen={Boolean(specId)}
        onClose={onClose}
        variant="default"
        title={specId ?? undefined}
      >
        {isLoading && (
          <div
            data-testid="spec-detail-loading"
            className="py-8 text-center text-neutral-400"
          >
            Loading...
          </div>
        )}

        {spec && (
          <>
            {/* Header */}
            <div
              data-testid="spec-detail-header"
              className="flex items-center gap-3"
            >
              <Label>{formatDate(spec.created_at)}</Label>
              <Chip
                status={
                  statusConfig[
                    (spec.pipeline_status ?? 'backlog') as PipelineStatus
                  ].chipStatus
                }
              >
                {
                  statusConfig[
                    (spec.pipeline_status ?? 'backlog') as PipelineStatus
                  ].label
                }
              </Chip>
            </div>

            {/* Spec Content */}
            <div data-testid="spec-detail-content" className="pt-4">
              <H2>Spec Content</H2>
              <Body>{spec.content}</Body>
            </div>

            {/* Pipeline section — conditional on GitHub connection */}
            {isGitHubConnected && specId && repositoryFullName ? (
              <div className="pt-4">
                <PipelineBreakdown
                  specId={specId}
                  repositoryFullName={repositoryFullName}
                />
              </div>
            ) : (
              <>
                {/* Pipeline Execution */}
                <div
                  data-testid="spec-detail-pipeline"
                  className="pt-4 flex flex-col gap-2"
                >
                  <H2>Pipeline Execution</H2>
                  <Label>Iterations: {spec.iteration_count}</Label>
                  <Label>Total Cost: {formatCurrency(spec.cost)}</Label>
                </div>

                {/* Inner Steps */}
                <div
                  data-testid="spec-detail-steps"
                  className="pt-4 flex flex-col gap-2"
                >
                  <H2>Inner Steps</H2>
                  {spec.inner_steps.length === 0 ? (
                    <Body>No steps recorded yet</Body>
                  ) : (
                    spec.inner_steps.map(step => (
                      <div key={step.name} className="flex items-center gap-3">
                        <Body as="span">{step.name}</Body>
                        <Chip
                          status={
                            statusConfig[
                              (step.status ?? 'backlog') as PipelineStatus
                            ]?.chipStatus ?? 'backlog'
                          }
                        >
                          {step.status}
                        </Chip>
                        <Label>{formatCurrency(step.cost)}</Label>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}

            {/* Figma References */}
            {spec.figma && spec.figma.length > 0 && (
              <div
                data-testid="spec-detail-figma"
                className="pt-4 flex flex-col gap-2"
              >
                <H2>Figma</H2>
                {spec.figma.map((ref: FigmaRef) => (
                  <Body key={ref.url}>
                    <a href={ref.url} target="_blank" rel="noopener noreferrer">
                      {ref.name}
                    </a>
                  </Body>
                ))}
              </div>
            )}
          </>
        )}
      </SidePanel>
    </div>
  );
};
