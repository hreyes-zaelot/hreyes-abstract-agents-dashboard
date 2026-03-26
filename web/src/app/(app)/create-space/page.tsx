'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { H1 } from '@/components/atoms/Typography';
import { InputField } from '@/components/molecules/InputField';
import { useCreateSpace } from '@/hooks/mutations/useSpaceActions';
import { useSpaceStore } from '@/store/space';

const CreateSpacePage = () => {
  const router = useRouter();
  const { setActiveSpace } = useSpaceStore();
  const [name, setName] = useState('');
  const [solutionDir, setSolutionDir] = useState('');
  const [pipelineEntry, setPipelineEntry] = useState('');
  const [envCommand, setEnvCommand] = useState('source venv/bin/activate');
  const [formError, setFormError] = useState<string | null>(null);

  const { mutate: createSpace, isPending } = useCreateSpace();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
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
        onError: (err: Error) => {
          setFormError(err.message ?? 'Failed to create space');
        },
      }
    );
  };

  return (
    <div
      data-testid="create-space-page"
      className="flex items-center justify-center min-h-screen bg-neutral-100 px-4"
    >
      <div className="w-full max-w-lg bg-neutral-50 rounded-xl shadow-card p-10">
        <div className="mb-8">
          <H1>Create Space</H1>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <InputField
            label="Space Name"
            name="space-name"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="My Project"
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

          {formError && <p className="text-danger-600 text-sm">{formError}</p>}

          <div className="mt-4">
            <Button
              variant="primary"
              type="submit"
              data-testid="create-space-submit"
              disabled={isPending || !name.trim()}
              fullWidth
            >
              Create Space
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateSpacePage;
