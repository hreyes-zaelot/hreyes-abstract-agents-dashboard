'use client';

import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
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
import { useSpecBranchFile } from '@/hooks/queries/useSpecBranchFile';

export interface CreateSpecPanelProps {
  isOpen: boolean;
  onClose: () => void;
  spaceName: string;
}

interface FigmaEntry {
  id: string;
  name: string;
  url: string;
}

type CreationMode = 'from-scratch' | 'from-branch';

const MODE_OPTIONS = [
  { value: 'from-scratch', label: 'From Scratch' },
  { value: 'from-branch', label: 'From Branch' },
];

export const CreateSpecPanel = ({
  isOpen,
  onClose,
  spaceName,
}: CreateSpecPanelProps) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [figmaEntries, setFigmaEntries] = useState<FigmaEntry[]>([]);
  const [creationMode, setCreationMode] =
    useState<CreationMode>('from-scratch');
  const [selectedBranch, setSelectedBranch] = useState<string | null>(null);

  const { mutate, isPending, error } = useCreateSpec();
  const { data: gitHubStatus } = useGitHubConnection();
  const isGitHubConnected = Boolean(
    gitHubStatus?.connected && gitHubStatus?.selected_repository
  );
  const { data: branches } = useBranches(isGitHubConnected);
  const { data: branchFileData, isLoading: isBranchFileLoading } =
    useSpecBranchFile(creationMode === 'from-branch' ? selectedBranch : null);

  // Auto-populate form fields when spec file is found on branch
  useEffect(() => {
    if (branchFileData?.found) {
      if (branchFileData.title) setTitle(branchFileData.title);
      setContent(branchFileData.content ?? '');
      if (branchFileData.figmas && branchFileData.figmas.length > 0) {
        setFigmaEntries(
          branchFileData.figmas.map((f: { name: string; url: string }) => ({
            id: crypto.randomUUID(),
            name: f.name,
            url: f.url,
          }))
        );
      }
    }
  }, [branchFileData]);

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

  const branchFileNotFound =
    creationMode === 'from-branch' &&
    selectedBranch &&
    !isBranchFileLoading &&
    (!branchFileData || !branchFileData.found);

  const isDisabled =
    isPending ||
    !title.trim() ||
    !content.trim() ||
    hasFigmaError ||
    Boolean(branchFileNotFound);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const figma =
      figmaEntries.length > 0
        ? figmaEntries.map(fe => ({ name: fe.name, url: fe.url }))
        : null;
    const payload =
      creationMode === 'from-branch'
        ? { title, content, branch_name: selectedBranch, figma }
        : { title, content, figma };

    mutate(payload, {
      onSuccess: () => {
        setTitle('');
        setContent('');
        setFigmaEntries([]);
        setSelectedBranch(null);
        setCreationMode('from-scratch');
        onClose();
      },
    });
  };

  const branchOptions = (branches ?? []).map((name: string) => ({
    value: name,
    label: name,
  }));

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      variant="half"
      title="Create Spec"
    >
      <div data-testid="create-spec-panel">
        {/* Space Context Row */}
        <div
          data-testid="create-spec-space-name"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: 'var(--spacing-4, 16px)',
          }}
        >
          <span style={{ color: 'var(--color-neutral-500)' }}>
            <Body weight="medium" as="span">
              Space
            </Body>
          </span>
          <Body as="span">{spaceName}</Body>
        </div>

        {/* Mode Selector — only shown when GitHub is connected */}
        {isGitHubConnected && (
          <div
            data-testid="create-spec-mode-selector"
            style={{
              marginBottom: 'var(--spacing-5, 20px)',
              paddingBottom: 'var(--spacing-4, 16px)',
              borderBottom: '1px solid var(--color-neutral-100)',
            }}
          >
            <SegmentedControl
              options={MODE_OPTIONS}
              value={creationMode}
              onChange={v => {
                setCreationMode(v as CreationMode);
                setSelectedBranch(null);
              }}
            />
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div
            style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
          >
            {/* From Branch Mode */}
            {creationMode === 'from-branch' && (
              <div data-testid="create-spec-branch-section">
                <Dropdown
                  data-testid="create-spec-branch-dropdown"
                  options={branchOptions}
                  value={selectedBranch}
                  onChange={v => setSelectedBranch(v)}
                  placeholder="Select branch..."
                  label="Branch"
                  searchable={true}
                />

                {/* Loading indicator */}
                {isBranchFileLoading && selectedBranch && (
                  <div
                    data-testid="create-spec-branch-file-loading"
                    style={{
                      marginTop: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      color: 'var(--color-neutral-500)',
                      fontSize: '13px',
                    }}
                  >
                    <div
                      style={{
                        width: '12px',
                        height: '12px',
                        borderRadius: '50%',
                        border: '2px solid var(--color-neutral-300)',
                        borderTopColor: 'var(--color-primary-400)',
                        animation: 'spin 0.8s linear infinite',
                      }}
                    />
                    Detecting spec file...
                  </div>
                )}

                {/* Spec file found */}
                {!isBranchFileLoading &&
                  branchFileData?.found &&
                  selectedBranch && (
                    <div
                      data-testid="create-spec-branch-file-found"
                      style={{
                        marginTop: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px 12px',
                        borderRadius: '6px',
                        backgroundColor: 'var(--color-success-50, #f0fdf4)',
                        border: '1px solid var(--color-success-200, #bbf7d0)',
                      }}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 14 14"
                        fill="none"
                        aria-hidden="true"
                        style={{ flexShrink: 0 }}
                      >
                        <circle
                          cx="7"
                          cy="7"
                          r="6"
                          stroke="#16a34a"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M4.5 7l2 2 3-3"
                          stroke="#16a34a"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span
                        style={{
                          color: '#15803d',
                          fontSize: '13px',
                          fontFamily: 'monospace',
                        }}
                      >
                        {`Found: ${branchFileData.file_path ?? ''}`}
                      </span>
                    </div>
                  )}

                {/* Spec file not found */}
                {branchFileNotFound && (
                  <div
                    data-testid="create-spec-branch-file-not-found"
                    style={{
                      marginTop: '12px',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '8px',
                      padding: '10px 12px',
                      borderRadius: '6px',
                      backgroundColor: 'var(--color-neutral-50)',
                      border: '1px solid var(--color-neutral-200)',
                    }}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 14 14"
                      fill="none"
                      aria-hidden="true"
                      style={{ flexShrink: 0, marginTop: '1px' }}
                    >
                      <circle
                        cx="7"
                        cy="7"
                        r="6"
                        stroke="var(--color-neutral-400)"
                        strokeWidth="1.5"
                      />
                      <line
                        x1="7"
                        y1="5"
                        x2="7"
                        y2="8"
                        stroke="var(--color-neutral-400)"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                      <circle
                        cx="7"
                        cy="9.5"
                        r="0.75"
                        fill="var(--color-neutral-400)"
                      />
                    </svg>
                    <span
                      style={{
                        color: 'var(--color-neutral-500)',
                        fontSize: '13px',
                        lineHeight: '1.5',
                      }}
                    >
                      No spec file found on this branch. You can still create a
                      spec manually by switching to &apos;From Scratch&apos;
                      mode.
                    </span>
                  </div>
                )}
              </div>
            )}

            <InputField
              name="title"
              label="Title"
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
            />

            <div
              data-testid="create-spec-content"
              style={{ minHeight: '200px' }}
            >
              <MarkdownEditor
                label="Spec"
                value={content}
                onChange={setContent}
              />
            </div>

            {/* Figma Section */}
            <div data-testid="create-spec-figma-section">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '8px',
                }}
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
              </div>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                {figmaEntries.map(entry => (
                  <div
                    key={entry.id}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-end',
                      gap: '12px',
                    }}
                  >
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
                      &#x00d7;
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {error && (
              <p
                data-testid="create-spec-error"
                style={{
                  margin: 0,
                  color: 'var(--color-danger-600)',
                  fontSize: '13px',
                }}
              >
                {error instanceof Error
                  ? error.message
                  : 'Something went wrong'}
              </p>
            )}

            {/* Action Buttons */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '12px',
                paddingTop: '8px',
              }}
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
