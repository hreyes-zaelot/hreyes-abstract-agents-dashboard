'use client';

import { useState } from 'react';
import type { Space } from '@/api/spaces/types';
import { Button } from '@/components/atoms/Button';
import { H1 } from '@/components/atoms/Typography';
import { RunCard } from '@/components/molecules/RunCard';
import { CreateRunPanel } from '@/components/organisms/CreateRunPanel';
import { LogViewerModal } from '@/components/organisms/LogViewerModal';
import { RunDetailPanel } from '@/components/organisms/RunDetailPanel';
import { useExecuteRun } from '@/hooks/mutations/useRunActions';
import { useGitHubConnection } from '@/hooks/queries/useGitHubConnection';
import { useRunProgress } from '@/hooks/queries/useRunProgress';
import { useRuns } from '@/hooks/queries/useRuns';
import { useSpaceStore } from '@/store/space';

const getDisabledTooltip = (activeSpace: Space | null): string => {
  if (!activeSpace) return 'No active space';
  const missing: string[] = [];
  if (!activeSpace.solution_directory) missing.push('Solution Directory');
  if (!activeSpace.pipeline_entry_point) missing.push('Pipeline Entry Point');
  if (!activeSpace.selected_repository) missing.push('GitHub Repository');
  if (missing.length === 0) return '';
  return `Missing configuration: ${missing.join(', ')}`;
};

const RunsPage = () => {
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [isCreatePanelOpen, setIsCreatePanelOpen] = useState(false);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);

  const { activeSpace } = useSpaceStore();
  const { data: runs = [], isPending, isError, error, refetch } = useRuns();
  useGitHubConnection();
  const executeRunMutation = useExecuteRun();

  const selectedRun = runs.find(r => r.id === selectedRunId) ?? null;

  useRunProgress(selectedRunId, selectedRun?.status ?? null);

  const isPlayDisabled =
    !activeSpace?.solution_directory ||
    !activeSpace?.pipeline_entry_point ||
    !activeSpace?.selected_repository;

  const disabledTooltip = getDisabledTooltip(activeSpace);

  const handlePlay = async (runId: string) => {
    await executeRunMutation.mutateAsync(runId);
  };

  if (isPending) {
    return (
      <div
        data-testid="runs-page"
        className="flex flex-col h-full"
        style={{ color: 'var(--color-neutral-700)' }}
      >
        <div
          style={{
            width: '200px',
            height: '32px',
            borderRadius: '4px',
            backgroundColor: 'var(--color-neutral-100)',
            animation: 'pulse 1.5s ease-in-out infinite',
          }}
        />
      </div>
    );
  }

  if (isError) {
    return (
      <div
        data-testid="runs-page"
        className="flex flex-col h-full"
        style={{ color: 'var(--color-danger-600)' }}
      >
        <p>
          Failed to load runs: {(error as Error)?.message ?? 'Unknown error'}
        </p>
        <Button variant="tertiary" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div
      data-testid="runs-page"
      className="flex flex-col h-full"
      style={{ color: 'var(--color-neutral-700)' }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '16px',
        }}
      >
        <H1>Runs</H1>
        <Button
          variant="primary"
          onClick={() => setIsCreatePanelOpen(true)}
          data-testid="runs-create-button"
        >
          Create Run
        </Button>
      </div>

      {runs.length === 0 ? (
        <div
          data-testid="runs-empty-state"
          className="flex flex-col items-center justify-center"
          style={{
            flex: 1,
            gap: '16px',
            textAlign: 'center',
            color: 'var(--color-neutral-500)',
          }}
        >
          <p>No runs yet. Create a run to group and execute your specs.</p>
          <Button variant="primary" onClick={() => setIsCreatePanelOpen(true)}>
            Create Run
          </Button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {runs.map(run => (
            <RunCard
              key={run.id}
              run={run}
              onCardClick={runId => setSelectedRunId(runId)}
              onPlay={handlePlay}
              isPlayDisabled={isPlayDisabled}
              disabledTooltip={disabledTooltip}
            />
          ))}
        </div>
      )}

      <CreateRunPanel
        isOpen={isCreatePanelOpen}
        onClose={() => setIsCreatePanelOpen(false)}
      />

      <RunDetailPanel
        runId={selectedRunId}
        onClose={() => setSelectedRunId(null)}
        onViewLog={() => setIsLogModalOpen(true)}
        onPlay={handlePlay}
        isPlayDisabled={isPlayDisabled}
        disabledTooltip={disabledTooltip}
      />

      <LogViewerModal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        runId={selectedRunId}
        runStatus={selectedRun?.status ?? null}
      />
    </div>
  );
};

export default RunsPage;
