'use client';

import type { FormEvent } from 'react';
import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Body } from '@/components/atoms/Typography';
import { InputField } from '@/components/molecules/InputField';
import { MarkdownEditor } from '@/components/molecules/MarkdownEditor';
import { SidePanel } from '@/components/molecules/SidePanel';
import { useCreateSpec } from '@/hooks/mutations/useCreateSpec';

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

export const CreateSpecPanel = ({
  isOpen,
  onClose,
  spaceName,
}: CreateSpecPanelProps) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [figmaEntries, setFigmaEntries] = useState<FigmaEntry[]>([]);
  const { mutate, isPending, error } = useCreateSpec();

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
        figma:
          figmaEntries.length > 0
            ? figmaEntries.map(e => ({ name: e.name, url: e.url }))
            : null,
      },
      {
        onSuccess: () => {
          setTitle('');
          setContent('');
          setFigmaEntries([]);
          onClose();
        },
      }
    );
  };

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
          <Body weight="medium" as="span" className="text-neutral-500">
            Space
          </Body>
          <Body as="span">{spaceName}</Body>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="flex flex-col gap-4">
            <InputField
              name="title"
              label="Title"
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              data-testid="create-spec-title"
            />

            <div data-testid="create-spec-content" className="mt-4">
              <MarkdownEditor
                label="Spec"
                value={content}
                onChange={setContent}
              />
            </div>

            <div data-testid="create-spec-figma-section" className="mt-4">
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
              >
                {error.message}
              </p>
            )}

            <div className="flex justify-end gap-3">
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
