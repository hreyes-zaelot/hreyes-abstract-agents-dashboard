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

export const CreateSpecPanel = ({
  isOpen,
  onClose,
  spaceName,
}: CreateSpecPanelProps) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const { mutate, isPending, error, reset } = useCreateSpec();

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    mutate(
      { title, content },
      {
        onSuccess: () => {
          setTitle('');
          setContent('');
          reset();
          onClose();
        },
      }
    );
  };

  const isDisabled = isPending || !title.trim() || !content.trim();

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
