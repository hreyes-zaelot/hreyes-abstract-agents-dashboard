'use client';

import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Body, Label } from '@/components/atoms/Typography';
import { Dropdown } from '@/components/molecules/Dropdown';
import { InputField } from '@/components/molecules/InputField';
import { SidePanel } from '@/components/molecules/SidePanel';
import { useCreateRun } from '@/hooks/mutations/useRunActions';
import { useAvailableSpecs } from '@/hooks/queries/useAvailableSpecs';
import { useCompletedRunSpecs } from '@/hooks/queries/useCompletedRunSpecs';

export interface CreateRunPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SelectedSpec {
  id: string;
  title: string;
}

export const CreateRunPanel = ({ isOpen, onClose }: CreateRunPanelProps) => {
  const [name, setName] = useState('');
  const [selectedSpecs, setSelectedSpecs] = useState<SelectedSpec[]>([]);
  const [dependsOnSpecId, setDependsOnSpecId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const { data: availableSpecsData } = useAvailableSpecs();
  const { data: completedRunSpecsData } = useCompletedRunSpecs();
  const createRunMutation = useCreateRun();

  const specs = availableSpecsData ?? [];
  const selectedIds = new Set(selectedSpecs.map(s => s.id));
  const availableSpecs = specs.filter(s => !selectedIds.has(s.id));

  const handleAddSpec = (spec: { id: string; title: string }) => {
    setSelectedSpecs(prev => [...prev, spec]);
  };

  const handleRemoveSpec = (specId: string) => {
    setSelectedSpecs(prev => prev.filter(s => s.id !== specId));
  };

  const handleDragStart = (index: number) => {
    setDragIndex(index);
  };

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

    setSelectedSpecs(prev => {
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

  const completedSpecs = completedRunSpecsData ?? [];
  const startingFromOptions = [
    { value: '' as string, label: 'Main branch' },
    ...completedSpecs.map(s => ({
      value: s.id,
      label: `${s.title} (${s.run_name})`,
    })),
  ];

  const handleCreate = async () => {
    setError(null);
    try {
      await createRunMutation.mutateAsync({
        name,
        spec_ids: selectedSpecs.map(s => s.id),
        depends_on_spec_id: dependsOnSpecId,
      });
      setName('');
      setSelectedSpecs([]);
      setDependsOnSpecId(null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create run');
    }
  };

  const isCreateDisabled =
    !name.trim() || selectedSpecs.length === 0 || createRunMutation.isPending;

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title="Create Run"
      variant="half"
    >
      <div
        data-testid="create-run-panel"
        style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
      >
        {/* Name field */}
        <InputField
          label="Name"
          name="run-name"
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
        />

        {/* Starting from */}
        <div data-testid="create-run-starting-from">
          <Dropdown<string>
            label="Starting from"
            options={startingFromOptions}
            value={dependsOnSpecId ?? ''}
            onChange={val => setDependsOnSpecId(val || null)}
          />
        </div>

        {/* Available specs */}
        <div>
          <div
            style={{ color: 'var(--color-neutral-700)', marginBottom: '8px' }}
          >
            <Body weight="medium">Specs</Body>
          </div>
          <div
            data-testid="create-run-available-specs"
            style={{
              border: '1px solid var(--color-neutral-200)',
              borderRadius: '8px',
              overflow: 'hidden',
            }}
          >
            {availableSpecs.length === 0 ? (
              <div style={{ padding: '12px 16px' }}>
                <span style={{ color: 'var(--color-neutral-400)' }}>
                  <Label>No available specs</Label>
                </span>
              </div>
            ) : (
              availableSpecs.map(spec => (
                <div
                  key={spec.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 16px',
                    borderBottom: '1px solid var(--color-neutral-100)',
                  }}
                >
                  <div>
                    <span style={{ color: 'var(--color-neutral-700)' }}>
                      <Body>{spec?.title ?? ''}</Body>
                    </span>
                    <span
                      style={{
                        color: 'var(--color-neutral-400)',
                        fontFamily: 'monospace',
                      }}
                    >
                      <Label>{spec?.id?.slice(0, 8) ?? ''}</Label>
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    onClick={() => handleAddSpec(spec)}
                    aria-label={`Add ${spec?.title ?? ''}`}
                  >
                    +
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Selected specs */}
        {selectedSpecs.length > 0 && (
          <div>
            <div
              style={{ color: 'var(--color-neutral-700)', marginBottom: '8px' }}
            >
              <Body weight="medium">Selected Specs (Execution Order)</Body>
            </div>
            <ol
              data-testid="create-run-selected-specs"
              style={{
                listStyle: 'none',
                padding: 0,
                margin: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              {selectedSpecs.map((spec, idx) => {
                const dependsOn = idx > 0 ? selectedSpecs[idx - 1] : null;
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
                        cursor: 'grab',
                        userSelect: 'none',
                      }}
                    >
                      &#x2847;
                    </span>
                    <span
                      style={{
                        color: 'var(--color-neutral-400)',
                        minWidth: '20px',
                      }}
                    >
                      <Label>{idx + 1}.</Label>
                    </span>
                    <div style={{ flex: 1 }}>
                      <span style={{ color: 'var(--color-neutral-700)' }}>
                        <Body>{spec.title}</Body>
                      </span>
                      <span style={{ color: 'var(--color-neutral-400)' }}>
                        <Label>
                          {dependsOn
                            ? `depends on: ${dependsOn.title}`
                            : 'no dependency'}
                        </Label>
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      onClick={() => handleRemoveSpec(spec.id)}
                      aria-label={`Remove ${spec.title}`}
                    >
                      &#x00d7;
                    </Button>
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        {/* Error message */}
        {error && (
          <p style={{ color: 'var(--color-danger-600)', fontSize: '13px' }}>
            {error}
          </p>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: '12px' }}>
          <Button
            variant="secondary"
            onClick={onClose}
            data-testid="create-run-cancel"
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleCreate}
            disabled={isCreateDisabled}
            loading={createRunMutation.isPending}
            data-testid="create-run-submit"
          >
            Create
          </Button>
        </div>
      </div>
    </SidePanel>
  );
};
