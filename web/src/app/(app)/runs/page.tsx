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
  if (!activeSpace) return 'No space selected';
  const missing: string[] = [];
  if (!activeSpace?.solution_directory) missing.push('Solution Directory');
  if (!activeSpace?.pipeline_entry_point) missing.push('Pipeline Entry Point');
  if (!activeSpace?.selected_repository) missing.push('GitHub Repository');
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
        className="flex flex-col h-full px-6 pt-8 pb-6 md:px-10"
      >
        <div className="w-48 h-8 rounded bg-neutral-100 animate-pulse" />
      </div>
    );
  }

  if (isError) {
    return (
      <div
        data-testid="runs-page"
        className="flex flex-col h-full px-6 pt-8 pb-6 md:px-10 gap-4"
      >
        <p className="text-danger-600">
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
      className="flex flex-col h-full px-6 pt-8 pb-6 md:px-10"
    >
      <div className="flex items-center justify-between mb-8">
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
          className="flex flex-col items-center justify-center flex-1 gap-4 text-center"
        >
          <div className="flex flex-col items-center gap-2">
            <p className="text-neutral-700 font-medium">No runs yet</p>
            <p className="text-neutral-500 text-sm">
              Create your first run to group specs and execute them as a
              pipeline.
            </p>
          </div>
          <Button variant="primary" onClick={() => setIsCreatePanelOpen(true)}>
            Create Run
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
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
