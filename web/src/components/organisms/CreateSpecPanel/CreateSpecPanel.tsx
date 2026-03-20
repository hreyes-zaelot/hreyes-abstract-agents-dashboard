'use client';

import type { ChangeEvent, FormEvent } from 'react';
import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { InputField } from '@/components/molecules/InputField';
import { SidePanel } from '@/components/molecules/SidePanel';
import { useCreateSpec } from '@/hooks/mutations/useCreateSpec';

export interface CreateSpecPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateSpecPanel = ({ isOpen, onClose }: CreateSpecPanelProps) => {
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
        <form onSubmit={handleSubmit}>
          <div className="flex flex-col gap-4">
            <InputField
              name="title"
              label="Title"
              type="text"
              value={title}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setTitle(e.target.value)
              }
              data-testid="create-spec-title"
            />

            <div className="flex flex-col gap-1">
              <label
                htmlFor="spec-content"
                className="text-label font-semibold leading-none text-neutral-500"
              >
                Spec
              </label>
              <textarea
                id="spec-content"
                data-testid="create-spec-content"
                value={content}
                onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                  setContent(e.target.value)
                }
                className="w-full min-h-48 border-[1.5px] border-neutral-200 rounded-md text-sm text-neutral-950 px-3 py-2.5 focus:border-primary-400 focus:outline-none resize-y"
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
