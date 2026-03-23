'use client';

import { useEffect, useState } from 'react';
import type { Space } from '@/api/spaces/types';
import { Button } from '@/components/atoms/Button';
import { InputField } from '@/components/molecules/InputField';
import { useUpdateSpace } from '@/hooks/mutations/useSpaceActions';

interface SpaceSettingsFormProps {
  space: Space | null;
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
    space?.environment_activation_command ?? 'source venv/bin/activate'
  );
  // Sync when space prop changes
  useEffect(() => {
    if (space) {
      setName(space.name);
      setSolutionDir(space.solution_directory ?? '');
      setPipelineEntry(space.pipeline_entry_point ?? '');
      setEnvCommand(space.environment_activation_command);
    }
  }, [space]);

  const {
    mutate: updateSpace,
    isPending,
    isSuccess: saveSuccess,
    reset: resetSave,
  } = useUpdateSpace();

  useEffect(() => {
    if (saveSuccess) {
      const t = setTimeout(() => resetSave(), 3000);
      return () => clearTimeout(t);
    }
  }, [saveSuccess, resetSave]);

  const handleSave = () => {
    if (!space) return;
    updateSpace({
      id: space.id,
      body: {
        name: name || undefined,
        solution_directory: solutionDir || null,
        pipeline_entry_point: pipelineEntry || null,
        environment_activation_command: envCommand || undefined,
      },
    });
  };

  if (!space) {
    return (
      <div data-testid="space-settings-form">
        <p style={{ color: 'var(--color-neutral-500)' }}>
          Loading space settings...
        </p>
      </div>
    );
  }

  return (
    <div
      data-testid="space-settings-form"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--spacing-6)',
      }}
    >
      <InputField
        label="Space Name"
        name="space-name"
        value={name}
        onChange={e => setName(e.target.value)}
        data-testid="space-name-input"
      />

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--spacing-1)',
        }}
      >
        <InputField
          label="Solution Directory"
          name="solution-directory"
          value={solutionDir}
          onChange={e => setSolutionDir(e.target.value)}
          placeholder="/home/user/projects/my-app"
          data-testid="solution-dir-input"
        />
        <p
          style={{
            color: 'var(--color-neutral-400)',
            fontSize: 'var(--font-size-caption)',
          }}
        >
          The filesystem path to the target project. The architect pipeline runs
          against this directory.
        </p>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--spacing-1)',
        }}
      >
        <InputField
          label="Pipeline Entry Point"
          name="pipeline-entry-point"
          value={pipelineEntry}
          onChange={e => setPipelineEntry(e.target.value)}
          placeholder="/home/user/abstract-agents"
          data-testid="pipeline-entry-input"
        />
        <p
          style={{
            color: 'var(--color-neutral-400)',
            fontSize: 'var(--font-size-caption)',
          }}
        >
          Absolute path to the architect main.py file (e.g.
          /home/user/abstract-agents).
        </p>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--spacing-1)',
        }}
      >
        <InputField
          label="Environment Activation Command"
          name="env-activation-command"
          value={envCommand}
          onChange={e => setEnvCommand(e.target.value)}
          data-testid="env-command-input"
        />
        <p
          style={{
            color: 'var(--color-neutral-400)',
            fontSize: 'var(--font-size-caption)',
          }}
        >
          Shell command to activate the Python environment before running the
          pipeline.
        </p>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--spacing-4)',
        }}
      >
        <Button
          variant="primary"
          data-testid="space-settings-save"
          onClick={handleSave}
          disabled={isPending || !name.trim()}
        >
          Save
        </Button>
        {saveSuccess && (
          <p style={{ color: 'var(--color-success-500)', fontSize: 'var(--font-size-caption)' }}>
            Settings saved
          </p>
        )}
      </div>
    </div>
  );
};
