'use client';

import { useEffect, useState } from 'react';
import type { RunStatus, SpecStatus } from '@/api/runs';
import { Button } from '@/components/atoms/Button';
import type { ChipProps } from '@/components/atoms/Chip';
import { Chip } from '@/components/atoms/Chip';
import { Body, H2, Label } from '@/components/atoms/Typography';
import { Dropdown } from '@/components/molecules/Dropdown';
import { InputField } from '@/components/molecules/InputField';
import { SidePanel } from '@/components/molecules/SidePanel';
import { useUpdateRun } from '@/hooks/mutations/useRunActions';
import { useAvailableSpecs } from '@/hooks/queries/useAvailableSpecs';
import { useCompletedRunSpecs } from '@/hooks/queries/useCompletedRunSpecs';
import { useRun } from '@/hooks/queries/useRun';
import { useRunProgress } from '@/hooks/queries/useRunProgress';

export interface RunDetailPanelProps {
  runId: string | null;
  onClose: () => void;
  onViewLog: () => void;
  onPlay: (runId: string) => void;
  isPlayDisabled: boolean;
  disabledTooltip?: string;
}

const STATUS_CHIP_MAP: Record<RunStatus, ChipProps['status']> = {
  draft: 'backlog',
  queued: 'pending',
  running: 'in_progress',
  completed: 'done',
  failed: 'failure',
};

const STATUS_LABEL_MAP: Record<RunStatus, string> = {
  draft: 'Draft',
  queued: 'Queued',
  running: 'Running',
  completed: 'Completed',
  failed: 'Failed',
};

const SPEC_STATUS_CHIP_MAP: Record<SpecStatus, ChipProps['status']> = {
  completed: 'done',
  active: 'in_progress',
  failed: 'failure',
  pending: 'pending',
};

const formatDuration = (startedAt: string, endedAt: string | null): string => {
  const start = new Date(startedAt).getTime();
  const end = endedAt ? new Date(endedAt).getTime() : Date.now();
  const totalSeconds = Math.floor((end - start) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
};

interface SelectedSpec {
  id: string;
  title: string;
}

const LiveDuration = ({ startedAt }: { startedAt: string }) => {
  const [duration, setDuration] = useState(() =>
    formatDuration(startedAt, null)
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setDuration(formatDuration(startedAt, null));
    }, 1000);
    return () => clearInterval(interval);
  }, [startedAt]);

  return (
    <Label style={{ color: 'var(--color-neutral-500)' }}>{duration}</Label>
  );
};

export const RunDetailPanel = ({
  runId,
  onClose,
  onViewLog,
  onPlay,
  isPlayDisabled,
  disabledTooltip,
}: RunDetailPanelProps) => {
  const [isEditMode, setIsEditMode] = useState(false);
  const [editName, setEditName] = useState('');
  const [editSpecs, setEditSpecs] = useState<SelectedSpec[]>([]);
  const [editDependsOnSpecId, setEditDependsOnSpecId] = useState<string | null>(
    null
  );
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const { data: run } = useRun(runId);
  const { data: progress } = useRunProgress(runId, run?.status ?? null);
  const { data: availableSpecsData = [] } = useAvailableSpecs(run?.id);
  const { data: completedRunSpecsData } = useCompletedRunSpecs();
  const updateRunMutation = useUpdateRun();

  const isOpen = runId !== null;
  const isEditable = run?.status === 'draft' || run?.status === 'failed';
  const showViewLog =
    run?.status === 'running' ||
    run?.status === 'completed' ||
    run?.status === 'failed';

  // Start edit mode — initialize edit state from current run data
  const handleEdit = () => {
    if (!run) return;
    setEditName(run.name);
    setEditSpecs(
      (run.specs ?? []).map(s => ({ id: s.spec_id, title: s.spec_title }))
    );
    setEditDependsOnSpecId(run.depends_on_spec_id ?? null);
    setIsEditMode(true);
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    setEditName('');
    setEditSpecs([]);
    setEditDependsOnSpecId(null);
  };

  const handleSave = async () => {
    if (!runId) return;
    await updateRunMutation.mutateAsync({
      id: runId,
      body: {
        name: editName,
        spec_ids: editSpecs.map(s => s.id),
        depends_on_spec_id: editDependsOnSpecId,
      },
    });
    setIsEditMode(false);
  };

  const handleAddSpec = (spec: { id: string; title: string }) => {
    setEditSpecs(prev => [...prev, spec]);
  };

  const handleRemoveSpec = (specId: string) => {
    setEditSpecs(prev => prev.filter(s => s.id !== specId));
  };

  const handleDragStart = (index: number) => setDragIndex(index);
  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDragOverIndex(index);
  };
  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null);
      setDragOverIndex(null);
      return;
    }
    setEditSpecs(prev => {
      const updated = [...prev];
      const [moved] = updated.splice(dragIndex, 1);
      updated.splice(targetIndex, 0, moved);
      return updated;
    });
    setDragIndex(null);
    setDragOverIndex(null);
  };
  const handleDragEnd = () => {
    setDragIndex(null);
    setDragOverIndex(null);
  };

  // Build available specs for edit mode (exclude already selected)
  const editSelectedIds = new Set(editSpecs.map(s => s.id));
  const availableForEdit = availableSpecsData.filter(
    s => !editSelectedIds.has(s.id)
  );

  // Build completed specs options for "Starting from" dropdown
  const completedSpecs = completedRunSpecsData ?? [];
  const startingFromOptions = [
    { value: '' as string, label: 'Main branch' },
    ...completedSpecs.map(s => ({
      value: s.id,
      label: `${s.title} (${s.run_name})`,
    })),
  ];

  // Build a spec progress map
  const specProgressMap: Record<string, SpecStatus | null> = {};
  if (progress) {
    for (const sp of progress.specs) {
      specProgressMap[sp.spec_id] = sp.status;
    }
  }

  return (
    <SidePanel isOpen={isOpen} onClose={onClose} variant="half">
      <div
        data-testid="run-detail-panel"
        style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
      >
        {run ? (
          <>
            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                {isEditMode ? (
                  <InputField
                    label="Run Name"
                    name="edit-run-name"
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                  />
                ) : (
                  <span style={{ color: 'var(--color-neutral-700)' }}>
                    <H2 weight="semibold">{run.name}</H2>
                  </span>
                )}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginTop: '8px',
                  }}
                >
                  <Chip status={STATUS_CHIP_MAP[run.status] ?? 'backlog'}>
                    {STATUS_LABEL_MAP[run.status] ?? run.status}
                  </Chip>
                  {run.started_at && run.status === 'running' && (
                    <LiveDuration startedAt={run.started_at} />
                  )}
                  {run.started_at && run.status !== 'running' && (
                    <Label style={{ color: 'var(--color-neutral-500)' }}>
                      {formatDuration(run.started_at, run.completed_at)}
                    </Label>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                {isEditable && !isEditMode && (
                  <Button variant="tertiary" onClick={handleEdit}>
                    Edit
                  </Button>
                )}
                {isEditable && !isEditMode && (
                  <div title={isPlayDisabled ? disabledTooltip : undefined}>
                    <Button
                      variant="primary"
                      onClick={() => onPlay(run.id)}
                      disabled={isPlayDisabled}
                      aria-label="Execute run"
                    >
                      Run
                    </Button>
                  </div>
                )}
                {showViewLog && !isEditMode && (
                  <Button variant="tertiary" onClick={onViewLog}>
                    View Log
                  </Button>
                )}
              </div>
            </div>

            {/* Starting from */}
            {isEditMode ? (
              <div data-testid="run-detail-starting-from">
                <Dropdown<string>
                  label="Starting from"
                  options={startingFromOptions}
                  value={editDependsOnSpecId ?? ''}
                  onChange={val => setEditDependsOnSpecId(val || null)}
                />
              </div>
            ) : (
              <div>
                <Label style={{ color: 'var(--color-neutral-500)' }}>
                  {run.depends_on_spec_id === null ||
                  run.depends_on_spec_id === undefined
                    ? 'Starting from: Main branch'
                    : (() => {
                        const matchedSpec = completedSpecs.find(
                          s => s.id === run.depends_on_spec_id
                        );
                        return matchedSpec
                          ? `Starting from: ${matchedSpec.title} (${matchedSpec.run_name})`
                          : 'Starting from: (unknown)';
                      })()}
                </Label>
              </div>
            )}

            {/* Queued message */}
            {run.status === 'queued' && (
              <span style={{ color: 'var(--color-neutral-500)' }}>
                <Body>Waiting to start...</Body>
              </span>
            )}

            {/* Specs section */}
            <div>
              <div
                style={{
                  color: 'var(--color-neutral-700)',
                  marginBottom: '8px',
                }}
              >
                <Body weight="medium">Specs</Body>
              </div>

              {isEditMode ? (
                <>
                  <ol
                    style={{
                      listStyle: 'none',
                      padding: 0,
                      margin: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                    }}
                  >
                    {editSpecs.map((spec, idx) => {
                      const dependsOn = idx > 0 ? editSpecs[idx - 1] : null;
                      return (
                        <li
                          key={spec.id}
                          draggable
                          onDragStart={() => handleDragStart(idx)}
                          onDragOver={e => handleDragOver(e, idx)}
                          onDrop={e => handleDrop(e, idx)}
                          onDragEnd={handleDragEnd}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '10px 12px',
                            border: `1px solid ${dragOverIndex === idx ? 'var(--color-primary-400)' : 'var(--color-neutral-200)'}`,
                            borderRadius: '6px',
                            backgroundColor: '#fff',
                            cursor: 'grab',
                          }}
                        >
                          <span
                            aria-hidden="true"
                            style={{
                              color: 'var(--color-neutral-400)',
                              userSelect: 'none',
                            }}
                          >
                            ⠿
                          </span>
                          <Label
                            style={{
                              color: 'var(--color-neutral-400)',
                              minWidth: '20px',
                            }}
                          >
                            {idx + 1}.
                          </Label>
                          <div style={{ flex: 1 }}>
                            <span style={{ color: 'var(--color-neutral-700)' }}>
                              <Body>{spec.title}</Body>
                            </span>
                            <Label
                              style={{ color: 'var(--color-neutral-400)' }}
                            >
                              {dependsOn
                                ? `depends on: ${dependsOn.title}`
                                : 'no dependency'}
                            </Label>
                          </div>
                          <Button
                            variant="ghost"
                            onClick={() => handleRemoveSpec(spec.id)}
                            aria-label={`Remove ${spec.title}`}
                          >
                            ×
                          </Button>
                        </li>
                      );
                    })}
                  </ol>

                  {/* Add Specs section */}
                  {availableForEdit.length > 0 && (
                    <div style={{ marginTop: '12px' }}>
                      <div
                        style={{
                          color: 'var(--color-neutral-600)',
                          marginBottom: '8px',
                        }}
                      >
                        <Body weight="medium">Add Specs</Body>
                      </div>
                      <div
                        style={{
                          border: '1px solid var(--color-neutral-200)',
                          borderRadius: '8px',
                          overflow: 'hidden',
                        }}
                      >
                        {availableForEdit.map(spec => (
                          <div
                            key={spec.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '10px 16px',
                              borderBottom:
                                '1px solid var(--color-neutral-100)',
                            }}
                          >
                            <span style={{ color: 'var(--color-neutral-700)' }}>
                              <Body>{spec.title}</Body>
                            </span>
                            <Button
                              variant="ghost"
                              onClick={() => handleAddSpec(spec)}
                              aria-label={`Add ${spec.title}`}
                            >
                              +
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Edit actions */}
                  <div
                    style={{ display: 'flex', gap: '12px', marginTop: '16px' }}
                  >
                    <Button variant="secondary" onClick={handleCancelEdit}>
                      Cancel
                    </Button>
                    <Button
                      variant="primary"
                      onClick={handleSave}
                      disabled={updateRunMutation.isPending}
                      loading={updateRunMutation.isPending}
                    >
                      Save
                    </Button>
                  </div>
                </>
              ) : (
                <ol
                  style={{
                    listStyle: 'none',
                    padding: 0,
                    margin: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  {(run.specs ?? []).map((spec, idx) => {
                    const specStatus =
                      specProgressMap[spec.spec_id] ?? spec.status;
                    return (
                      <li
                        key={spec.spec_id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '10px 12px',
                          border: '1px solid var(--color-neutral-100)',
                          borderRadius: '6px',
                          backgroundColor: '#fff',
                        }}
                      >
                        <Label
                          style={{
                            color: 'var(--color-neutral-400)',
                            minWidth: '20px',
                          }}
                        >
                          {idx + 1}.
                        </Label>
                        <div style={{ flex: 1 }}>
                          <span style={{ color: 'var(--color-neutral-700)' }}>
                            <Body>{spec.spec_title}</Body>
                          </span>
                          <Label style={{ color: 'var(--color-neutral-400)' }}>
                            {spec.depends_on_spec_title
                              ? `depends on: ${spec.depends_on_spec_title}`
                              : 'no dependency'}
                          </Label>
                        </div>
                        {specStatus && (
                          <Chip
                            status={
                              SPEC_STATUS_CHIP_MAP[specStatus] ?? 'pending'
                            }
                          >
                            {specStatus}
                          </Chip>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </>
        ) : (
          <div style={{ padding: '24px', textAlign: 'center' }}>
            <span style={{ color: 'var(--color-neutral-400)' }}>
              <Body>Loading...</Body>
            </span>
          </div>
        )}
      </div>
    </SidePanel>
  );
};
