'use client';

import { useState } from 'react';
import type { FigmaRef, PipelineStatus, UpdateSpecRequest } from '@/api/specs';
import { Button } from '@/components/atoms/Button';
import type { ChipProps } from '@/components/atoms/Chip';
import { Chip } from '@/components/atoms/Chip';
import { H2, H3, Label } from '@/components/atoms/Typography';
import { MarkdownEditor } from '@/components/molecules/MarkdownEditor';
import { MarkdownRenderer } from '@/components/molecules/MarkdownRenderer';
import { SidePanel } from '@/components/molecules/SidePanel';
import { BranchCommitsSection } from '@/components/organisms/BranchCommitsSection';
import { useUpdateSpec } from '@/hooks/mutations/useUpdateSpec';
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
    // We found a _from_ suffix — use 'main' as fallback since we don't have the full parent branch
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
  // All hooks must be called unconditionally before any conditional returns
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editFigma, setEditFigma] = useState<FigmaRef[] | null>(null);

  const { data: spec, isLoading } = useSpec(specId);
  const { mutate: mutateUpdateSpec, isPending: isUpdatePending } =
    useUpdateSpec();

  const parentBranch = spec?.branch_name
    ? deriveParentBranch(spec.branch_name)
    : undefined;

  const handleEditStart = () => {
    setEditTitle(spec?.title ?? '');
    setEditContent(spec?.content ?? '');
    setEditFigma(spec?.figma ?? null);
    setIsEditing(true);
  };

  const handleCancel = () => {
    setEditTitle(spec?.title ?? '');
    setEditContent(spec?.content ?? '');
    setEditFigma(spec?.figma ?? null);
    setIsEditing(false);
  };

  const handleSave = () => {
    if (!specId || !spec) return;
    const changedFields: UpdateSpecRequest = {};
    if (editTitle !== spec.title) changedFields.title = editTitle;
    if (editContent !== spec.content) changedFields.content = editContent;
    if (JSON.stringify(editFigma) !== JSON.stringify(spec.figma)) {
      changedFields.figma = editFigma;
    }
    mutateUpdateSpec(
      { id: specId, data: changedFields },
      { onSuccess: () => setIsEditing(false) }
    );
  };

  const handleAddFigmaRow = () => {
    setEditFigma(prev => [...(prev ?? []), { name: '', url: '' }]);
  };

  const handleUpdateFigmaRow = (
    index: number,
    field: 'name' | 'url',
    value: string
  ) => {
    setEditFigma(prev => {
      if (!prev) return prev;
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleRemoveFigmaRow = (index: number) => {
    setEditFigma(prev => (prev ? prev.filter((_, i) => i !== index) : prev));
  };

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
            className="py-8"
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
                marginBottom: '8px',
              }}
            />
            <div
              style={{
                width: '85%',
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
              className="flex items-center gap-3 flex-wrap"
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
              {spec.is_editable && !isEditing && (
                <Button
                  variant="secondary"
                  data-testid="spec-edit-button"
                  onClick={handleEditStart}
                >
                  Edit
                </Button>
              )}
              {isEditing && (
                <>
                  <Button
                    variant="primary"
                    data-testid="spec-save-button"
                    onClick={handleSave}
                    disabled={isUpdatePending}
                  >
                    Save
                  </Button>
                  <Button
                    variant="secondary"
                    data-testid="spec-cancel-button"
                    onClick={handleCancel}
                  >
                    Cancel
                  </Button>
                </>
              )}
            </div>

            {/* Section 2: Spec Detail */}
            <div
              data-testid="spec-detail-content"
              style={{
                paddingTop: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                color: 'var(--color-neutral-700)',
              }}
            >
              <H2>Spec Detail</H2>

              {/* Title */}
              {isEditing ? (
                <input
                  data-testid="spec-edit-title-input"
                  type="text"
                  value={editTitle}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setEditTitle(e.target.value)
                  }
                  style={{
                    width: '100%',
                    fontSize: '1.125rem',
                    fontWeight: 600,
                    padding: '6px 8px',
                    border: '1px solid var(--color-neutral-300)',
                    borderRadius: '4px',
                    color: 'var(--color-neutral-900)',
                    background: 'white',
                  }}
                />
              ) : (
                <H3>{spec.title}</H3>
              )}

              {/* Content */}
              {isEditing ? (
                <div data-testid="spec-edit-content">
                  <MarkdownEditor
                    value={editContent}
                    onChange={setEditContent}
                  />
                </div>
              ) : (
                <div data-testid="spec-detail-markdown-content">
                  <MarkdownRenderer content={spec?.content ?? ''} />
                </div>
              )}

              {/* Branch */}
              <div>
                <Label
                  style={{
                    color: 'var(--color-neutral-500)',
                    display: 'block',
                    marginBottom: '2px',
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
                      fontSize: '0.875rem',
                    }}
                  >
                    {spec.branch_name}
                  </a>
                ) : (
                  <span style={{ color: 'var(--color-neutral-400)' }}>
                    &#8212;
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
                      marginBottom: '2px',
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

            {/* Figma References — view mode */}
            {!isEditing && spec.figma && spec.figma.length > 0 && (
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
                  <a
                    key={ref.url}
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: 'var(--color-primary-500)',
                      textDecoration: 'none',
                      fontSize: '0.875rem',
                    }}
                  >
                    {ref.name}
                  </a>
                ))}
              </div>
            )}

            {/* Figma References — edit mode */}
            {isEditing && (
              <div
                data-testid="spec-detail-figma"
                style={{
                  paddingTop: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <Label style={{ color: 'var(--color-neutral-500)' }}>
                  Figma References
                </Label>
                {(editFigma ?? []).map((ref, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: figma rows use index as key
                  <div
                    key={index}
                    style={{
                      display: 'flex',
                      gap: '8px',
                      alignItems: 'center',
                    }}
                  >
                    <input
                      type="text"
                      placeholder="Name"
                      value={ref.name}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        handleUpdateFigmaRow(index, 'name', e.target.value)
                      }
                      style={{
                        flex: 1,
                        padding: '4px 8px',
                        border: '1px solid var(--color-neutral-300)',
                        borderRadius: '4px',
                        fontSize: '0.875rem',
                      }}
                    />
                    <input
                      type="text"
                      placeholder="URL"
                      value={ref.url}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        handleUpdateFigmaRow(index, 'url', e.target.value)
                      }
                      style={{
                        flex: 2,
                        padding: '4px 8px',
                        border: '1px solid var(--color-neutral-300)',
                        borderRadius: '4px',
                        fontSize: '0.875rem',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveFigmaRow(index)}
                      style={{
                        color: 'var(--color-neutral-500)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '4px',
                      }}
                      aria-label="Remove figma reference"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={handleAddFigmaRow}
                  style={{
                    alignSelf: 'flex-start',
                    color: 'var(--color-primary-500)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    padding: '4px 0',
                  }}
                >
                  + Add Figma Reference
                </button>
              </div>
            )}

            {/* Section 3: Branch Commits */}
            <div style={{ marginTop: '32px' }}>
              {spec.branch_name && specId ? (
                <BranchCommitsSection
                  specId={specId}
                  parentBranch={parentBranch}
                />
              ) : (
                <p
                  style={{
                    color: 'var(--color-neutral-400)',
                    fontSize: '0.875rem',
                    textAlign: 'center',
                    padding: '16px 0',
                  }}
                >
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
