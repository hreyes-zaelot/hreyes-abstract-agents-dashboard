'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { InputField } from '@/components/molecules/InputField';
import { useCreateSpace } from '@/hooks/mutations/useSpaceActions';
import { useSpaceStore } from '@/store/space';

export default function CreateSpacePage() {
  const router = useRouter();
  const { setActiveSpace } = useSpaceStore();
  const [name, setName] = useState('');
  const [solutionDir, setSolutionDir] = useState('');
  const [pipelineEntry, setPipelineEntry] = useState('');
  const [envCommand, setEnvCommand] = useState('source venv/bin/activate');
  const [nameError, setNameError] = useState('');

  const { mutate: createSpace, isPending } = useCreateSpace();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setNameError('Space name is required');
      return;
    }
    setNameError('');
    createSpace(
      {
        name: name.trim(),
        solution_directory: solutionDir || undefined,
        pipeline_entry_point: pipelineEntry || undefined,
        environment_activation_command: envCommand || undefined,
      },
      {
        onSuccess: space => {
          setActiveSpace(space);
          router.push('/specs');
        },
      }
    );
  };

  return (
    <div
      data-testid="create-space-page"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: 'var(--spacing-8)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '480px',
          background: 'white',
          padding: 'var(--spacing-8)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <h1 style={{ marginBottom: 'var(--spacing-6)' }}>Create Space</h1>

        <form
          onSubmit={handleSubmit}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--spacing-4)',
          }}
        >
          <InputField
            label="Space Name"
            name="space-name"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="My Project"
            error={nameError}
            data-testid="create-space-name"
          />

          <InputField
            label="Solution Directory"
            name="solution-directory"
            value={solutionDir}
            onChange={e => setSolutionDir(e.target.value)}
            placeholder="/home/user/projects/my-app"
            data-testid="create-space-solution-dir"
          />

          <InputField
            label="Pipeline Entry Point"
            name="pipeline-entry-point"
            value={pipelineEntry}
            onChange={e => setPipelineEntry(e.target.value)}
            placeholder="/home/user/abstract-agents"
            data-testid="create-space-pipeline-entry"
          />

          <InputField
            label="Environment Activation Command"
            name="env-activation-command"
            value={envCommand}
            onChange={e => setEnvCommand(e.target.value)}
            data-testid="create-space-env-command"
          />

          <div style={{ marginTop: 'var(--spacing-6)' }}>
            <Button
              variant="primary"
              type="submit"
              data-testid="create-space-submit"
              disabled={isPending || !name.trim()}
              style={{ width: '100%' }}
            >
              Create Space
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
