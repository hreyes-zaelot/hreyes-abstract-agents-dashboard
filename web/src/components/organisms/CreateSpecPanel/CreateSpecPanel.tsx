'use client';

import type { FormEvent } from 'react';
import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { SegmentedControl } from '@/components/atoms/SegmentedControl';
import { Body } from '@/components/atoms/Typography';
import { Dropdown } from '@/components/molecules/Dropdown';
import { InputField } from '@/components/molecules/InputField';
import { MarkdownEditor } from '@/components/molecules/MarkdownEditor';
import { SidePanel } from '@/components/molecules/SidePanel';
import { useCreateSpec } from '@/hooks/mutations/useCreateSpec';
import { useBranches } from '@/hooks/queries/useBranches';
import { useGitHubConnection } from '@/hooks/queries/useGitHubConnection';

export interface CreateSpecPanelProps {
  isOpen: boolean;
  onClose: () => void;
  spaceName: string;
  allSpecs?: Array<{ id: string; title: string }>;
}

interface FigmaEntry {
  id: string;
  name: string;
  url: string;
}

const BRANCH_MODE_OPTIONS = [
  { value: 'existing', label: 'Existing branch' },
  { value: 'new', label: 'New branch name' },
];

export const CreateSpecPanel = ({
  isOpen,
  onClose,
  spaceName,
  allSpecs = [],
}: CreateSpecPanelProps) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [figmaEntries, setFigmaEntries] = useState<FigmaEntry[]>([]);
  const [branchMode, setBranchMode] = useState<'existing' | 'new'>('existing');
  const [branchName, setBranchName] = useState<string | null>(null);
  const [dependsOn, setDependsOn] = useState<string | null>(null);

  const { mutate, isPending, error } = useCreateSpec();
  const { data: gitHubStatus } = useGitHubConnection();
  const isGitHubConnected = Boolean(
    gitHubStatus?.connected && gitHubStatus?.selected_repository
  );
  const { data: branches } = useBranches(isGitHubConnected);

  const handleAddFigma = () => {
    setFigmaEntries(prev => [
      ...prev,
      { id: crypto.randomUUID(), name: '', url: '' },
    ]);
  };

  const handleRemoveFigma = (id: string) => {
    setFigmaEntries(prev => prev.filter(e => e.id !== id));
  };

  const handleFigmaChange = (
    id: string,
    field: 'name' | 'url',
    value: string
  ) => {
    setFigmaEntries(prev =>
      prev.map(e => (e.id === id ? { ...e, [field]: value } : e))
    );
  };

  const hasFigmaError = figmaEntries.some(e => !e.name.trim() || !e.url.trim());

  const isDisabled =
    isPending || !title.trim() || !content.trim() || hasFigmaError;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    mutate(
      {
        title,
        content,
        branch_name: branchName || null,
        depends_on: dependsOn || null,
        figma:
          figmaEntries.length > 0
            ? figmaEntries.map(fe => ({ name: fe.name, url: fe.url }))
            : null,
      },
      {
        onSuccess: () => {
          setTitle('');
          setContent('');
          setFigmaEntries([]);
          setBranchName(null);
          setDependsOn(null);
          setBranchMode('existing');
          onClose();
        },
      }
    );
  };

  const branchOptions = (branches ?? []).map(name => ({
    value: name,
    label: name,
  }));

  const specOptions = allSpecs.map(s => ({ value: s.id, label: s.title }));

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      variant="half"
      title="Create Spec"
    >
      <div data-testid="create-spec-panel">
        <div
          data-testid="create-spec-space-name"
          className="flex items-center gap-2 mb-4"
        >
          <Body
            weight="medium"
            as="span"
            style={{ color: 'var(--color-neutral-500)' }}
          >
            Space
          </Body>
          <Body as="span">{spaceName}</Body>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="flex flex-col">
            <InputField
              name="title"
              label="Title"
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              data-testid="create-spec-title"
            />

            {isGitHubConnected && (
              <div
                data-testid="create-spec-branch-section"
                style={{ marginTop: '16px' }}
              >
                <Body
                  weight="medium"
                  style={{
                    color: 'var(--color-neutral-700)',
                    display: 'block',
                    marginBottom: '8px',
                  }}
                >
                  Branch
                </Body>
                <SegmentedControl
                  options={BRANCH_MODE_OPTIONS}
                  value={branchMode}
                  onChange={v => {
                    setBranchMode(v as 'existing' | 'new');
                    setBranchName(null);
                  }}
                />
                <div style={{ marginTop: '8px' }}>
                  {branchMode === 'existing' ? (
                    <Dropdown
                      data-testid="create-spec-branch-dropdown"
                      options={branchOptions}
                      value={branchName}
                      onChange={v => setBranchName(v)}
                      placeholder="Select branch..."
                      searchable={true}
                    />
                  ) : (
                    <InputField
                      name="branch_name"
                      label=""
                      type="text"
                      placeholder="Enter branch name..."
                      value={branchName ?? ''}
                      onChange={e => setBranchName(e.target.value || null)}
                      data-testid="create-spec-branch-input"
                    />
                  )}
                </div>
              </div>
            )}

            <div
              data-testid="create-spec-depends-on"
              style={{ marginTop: '16px' }}
            >
              <Dropdown
                options={specOptions}
                value={dependsOn}
                onChange={v => setDependsOn(v)}
                placeholder="Select dependency (optional)..."
                label="Depends On"
                searchable={true}
              />
            </div>

            <div
              data-testid="create-spec-content"
              style={{ marginTop: '16px' }}
            >
              <MarkdownEditor
                label="Spec"
                value={content}
                onChange={setContent}
              />
            </div>

            <div
              data-testid="create-spec-figma-section"
              style={{ marginTop: '16px' }}
            >
              <Body weight="medium">Figma</Body>
              <Button
                type="button"
                variant="secondary"
                onClick={handleAddFigma}
                data-testid="create-spec-add-figma"
              >
                Add Figma file
              </Button>
              <div className="flex flex-col gap-3 mt-3">
                {figmaEntries.map(entry => (
                  <div key={entry.id} className="flex items-end gap-3">
                    <InputField
                      name="figma-name"
                      label="Name"
                      type="text"
                      value={entry.name}
                      onChange={e =>
                        handleFigmaChange(entry.id, 'name', e.target.value)
                      }
                      data-testid={`figma-entry-name-${entry.id}`}
                    />
                    <InputField
                      name="figma-url"
                      label="Link"
                      type="text"
                      value={entry.url}
                      onChange={e =>
                        handleFigmaChange(entry.id, 'url', e.target.value)
                      }
                      data-testid={`figma-entry-url-${entry.id}`}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => handleRemoveFigma(entry.id)}
                      data-testid={`figma-entry-remove-${entry.id}`}
                    >
                      ×
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {error && (
              <p
                data-testid="create-spec-error"
                className="text-sm text-red-500"
                style={{ marginTop: '8px' }}
              >
                {(error as Error).message}
              </p>
            )}

            <div
              className="flex justify-end gap-3"
              style={{ marginTop: '16px' }}
            >
              <Button
                variant="secondary"
                type="button"
                onClick={onClose}
                data-testid="create-spec-cancel"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                type="submit"
                disabled={isDisabled}
                loading={isPending}
                data-testid="create-spec-submit"
              >
                Create
              </Button>
            </div>
          </div>
        </form>
      </div>
    </SidePanel>
  );
};
