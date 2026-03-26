'use client';

import { useEffect, useState } from 'react';
import type { Space } from '@/api/spaces/types';
import { Button } from '@/components/atoms/Button';
import { Body } from '@/components/atoms/Typography/Body';
import { InputField } from '@/components/molecules/InputField';
import { useUpdateSpace } from '@/hooks/mutations/useSpaceActions';

interface SpaceSettingsFormProps {
  space: Space | null | undefined;
}

export const SpaceSettingsForm = ({ space }: SpaceSettingsFormProps) => {
  const [name, setName] = useState(space?.name ?? '');
  const [solutionDir, setSolutionDir] = useState(
    space?.solution_directory ?? ''
  );
  const [pipelineEntry, setPipelineEntry] = useState(
    space?.pipeline_entry_point ?? ''
  );
  const [envCommand, setEnvCommand] = useState(
    space?.environment_activation_command ?? ''
  );
  const [showSuccess, setShowSuccess] = useState(false);

  // Sync when active space changes — keyed on space?.id to avoid re-rendering on every field update
  useEffect(() => {
    setName(space?.name ?? '');
    setSolutionDir(space?.solution_directory ?? '');
    setPipelineEntry(space?.pipeline_entry_point ?? '');
    setEnvCommand(space?.environment_activation_command ?? '');
  }, [space?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const { mutate: updateSpace, isPending } = useUpdateSpace();

  const handleSave = () => {
    if (!space?.id) return;
    updateSpace(
      {
        id: space.id,
        body: {
          name: name || undefined,
          solution_directory: solutionDir || null,
          pipeline_entry_point: pipelineEntry || null,
          environment_activation_command: envCommand || undefined,
        },
      },
      {
        onSuccess: () => {
          setShowSuccess(true);
          setTimeout(() => setShowSuccess(false), 3000);
        },
      }
    );
  };

  return (
    <div data-testid="space-settings-form" className="flex flex-col gap-6">
      <div data-testid="space-name-input">
        <InputField
          label="Space Name"
          name="space-name"
          value={name}
          onChange={e => setName(e.target.value)}
          disabled={isPending}
        />
      </div>

      <div className="flex flex-col gap-1" data-testid="solution-dir-input">
        <InputField
          label="Solution Directory"
          name="solution-directory"
          value={solutionDir}
          onChange={e => setSolutionDir(e.target.value)}
          placeholder="/home/user/projects/my-app"
          disabled={isPending}
        />
        <span className="text-neutral-400 text-caption">
          <Body>
            The filesystem path to the target project. The architect pipeline
            runs against this directory.
          </Body>
        </span>
      </div>

      <div className="flex flex-col gap-1" data-testid="pipeline-entry-input">
        <InputField
          label="Pipeline Entry Point"
          name="pipeline-entry-point"
          value={pipelineEntry}
          onChange={e => setPipelineEntry(e.target.value)}
          placeholder="/home/user/abstract-agents"
          disabled={isPending}
        />
        <span className="text-neutral-400 text-caption">
          <Body>
            Absolute path to the architect main.py file (e.g.
            /home/user/abstract-agents).
          </Body>
        </span>
      </div>

      <div className="flex flex-col gap-1" data-testid="env-command-input">
        <InputField
          label="Environment Activation Command"
          name="env-activation-command"
          value={envCommand}
          onChange={e => setEnvCommand(e.target.value)}
          disabled={isPending}
        />
        <span className="text-neutral-400 text-caption">
          <Body>
            Shell command to activate the Python environment before running the
            pipeline. Executed in the same directory as the pipeline entry
            point.
          </Body>
        </span>
      </div>

      <div className="flex items-center gap-4">
        <Button
          variant="primary"
          data-testid="space-settings-save"
          onClick={handleSave}
          disabled={isPending || !name.trim()}
          loading={isPending}
        >
          Save
        </Button>
        {showSuccess && (
          <span className="text-success-500 text-caption transition-opacity duration-normal ease-out-quart opacity-100">
            <Body>Settings saved</Body>
          </span>
        )}
      </div>
    </div>
  );
};
