'use client';

import type { FigmaRef, PipelineStatus } from '@/api/specs';
import type { ChipProps } from '@/components/atoms/Chip';
import { Chip } from '@/components/atoms/Chip';
import { Body, H2, H3, Label } from '@/components/atoms/Typography';
import { SidePanel } from '@/components/molecules/SidePanel';
import { BranchCommitsSection } from '@/components/organisms/BranchCommitsSection';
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

const formatDate = (isoString: string): string =>
  new Date(isoString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

export const SpecDetailPanel = ({
  specId,
  onClose,
  isGitHubConnected: _isGitHubConnected = false,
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
            {/* Section 1: Header */}
            <div
              data-testid="spec-detail-header"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--spacing-3, 12px)',
              }}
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

            {/* Section 2: Spec Detail */}
            <div
              data-testid="spec-detail-content"
              style={{
                paddingTop: 'var(--spacing-4, 16px)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--spacing-3, 12px)',
              }}
            >
              <H2>Spec Detail</H2>

              {/* Title */}
              <H3>{spec.title}</H3>

              {/* Content */}
              <Body>{spec.content}</Body>

              {/* Branch */}
              <div>
                <Label>Branch</Label>
                {spec.branch_name ? (
                  <a
                    href={
                      repositoryFullName
                        ? `https://github.com/${repositoryFullName}/tree/${spec.branch_name}`
                        : `#`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontFamily: 'monospace' }}
                  >
                    {spec.branch_name}
                  </a>
                ) : (
                  <span style={{ color: 'var(--color-neutral-500, #71717a)' }}>
                    &mdash;
                  </span>
                )}
              </div>

              {/* Depends On */}
              {spec.depends_on && (
                <div>
                  <Label>Depends On</Label>
                  <a href={`#${spec.depends_on}`}>{spec.depends_on}</a>
                </div>
              )}
            </div>

            {/* Figma References */}
            {spec.figma && spec.figma.length > 0 && (
              <div
                data-testid="spec-detail-figma"
                style={{
                  paddingTop: 'var(--spacing-4, 16px)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--spacing-2, 8px)',
                }}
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

            {/* Section 3: Branch Commits */}
            <div style={{ marginTop: 'var(--spacing-6, 24px)' }}>
              {spec.branch_name && specId ? (
                <BranchCommitsSection specId={specId} />
              ) : (
                <p style={{ color: 'var(--color-neutral-500, #71717a)' }}>
                  No branch is associated with this spec.
                </p>
              )}
            </div>
          </>
        )}
      </SidePanel>
    </div>
  );
};
