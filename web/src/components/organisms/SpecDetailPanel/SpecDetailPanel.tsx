'use client';

import type { FigmaRef, PipelineStatus } from '@/api/specs';
import type { ChipProps } from '@/components/atoms/Chip';
import { Chip } from '@/components/atoms/Chip';
import { Body, H2, H3, Label } from '@/components/atoms/Typography';
import { MarkdownRenderer } from '@/components/molecules/MarkdownRenderer';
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

/**
 * Derive the parent branch for scoped commit display.
 * If branch_name contains "_from_{dependsOnId}" suffix, the parent is that spec's branch.
 * Otherwise, fall back to "main" (repository default branch).
 */
const deriveParentBranch = (branchName: string): string => {
  // Pattern: spec/{spec_id}_{safe_name}[_from_{depends_on_spec_id}]
  const fromMatch = branchName.match(/_from_([^/]+)$/);
  if (fromMatch) {
    // We found a _from_ suffix, but we only have the spec_id fragment
    // We return a fallback of 'main' here since we don't have the full parent branch name
    // The real parent branch lookup would require an additional API call
    return 'main';
  }
  return 'main';
};

export const SpecDetailPanel = ({
  specId,
  onClose,
  isGitHubConnected: _isGitHubConnected = false,
  repositoryFullName,
}: SpecDetailPanelProps) => {
  const { data: spec, isLoading } = useSpec(specId);

  const parentBranch = spec?.branch_name
    ? deriveParentBranch(spec.branch_name)
    : undefined;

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
            className="py-8 text-center"
            style={{ color: 'var(--color-neutral-400)' }}
          >
            <div
              style={{
                width: '100%',
                height: '24px',
                borderRadius: '4px',
                backgroundColor: 'var(--color-neutral-100)',
                animation: 'pulse 1.5s ease-in-out infinite',
                marginBottom: '12px',
              }}
            />
            <div
              style={{
                width: '70%',
                height: '16px',
                borderRadius: '4px',
                backgroundColor: 'var(--color-neutral-100)',
                animation: 'pulse 1.5s ease-in-out infinite',
              }}
            />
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
                gap: '12px',
              }}
            >
              <Label style={{ color: 'var(--color-neutral-500)' }}>
                {formatDate(spec.created_at)}
              </Label>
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
                paddingTop: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                color: 'var(--color-neutral-700)',
              }}
            >
              <H2>Spec Detail</H2>

              {/* Title */}
              <H3>{spec.title}</H3>

              {/* Content */}
              <div data-testid="spec-detail-markdown-content">
                <MarkdownRenderer content={spec?.content ?? ''} />
              </div>

              {/* Branch */}
              <div>
                <Label
                  style={{
                    color: 'var(--color-neutral-500)',
                    display: 'block',
                  }}
                >
                  Branch
                </Label>
                {spec.branch_name ? (
                  <a
                    href={
                      repositoryFullName
                        ? `https://github.com/${repositoryFullName}/tree/${spec.branch_name}`
                        : '#'
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: 'var(--color-primary-500)',
                      fontFamily: 'monospace',
                    }}
                  >
                    {spec.branch_name}
                  </a>
                ) : (
                  <span style={{ color: 'var(--color-neutral-400)' }}>
                    &mdash;
                  </span>
                )}
              </div>

              {/* Depends On */}
              {spec.depends_on && (
                <div>
                  <Label
                    style={{
                      color: 'var(--color-neutral-500)',
                      display: 'block',
                    }}
                  >
                    Depends On
                  </Label>
                  <a
                    href={`#${spec.depends_on}`}
                    style={{ color: 'var(--color-primary-500)' }}
                  >
                    {spec.depends_on}
                  </a>
                </div>
              )}
            </div>

            {/* Figma References */}
            {spec.figma && spec.figma.length > 0 && (
              <div
                data-testid="spec-detail-figma"
                style={{
                  paddingTop: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  color: 'var(--color-neutral-700)',
                }}
              >
                <H2>Figma</H2>
                {spec.figma.map((ref: FigmaRef) => (
                  <Body key={ref.url}>
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: 'var(--color-primary-500)' }}
                    >
                      {ref.name}
                    </a>
                  </Body>
                ))}
              </div>
            )}

            {/* Section 3: Branch Commits */}
            <div style={{ marginTop: '24px' }}>
              {spec.branch_name && specId ? (
                <BranchCommitsSection
                  specId={specId}
                  parentBranch={parentBranch}
                />
              ) : (
                <p style={{ color: 'var(--color-neutral-400)' }}>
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
