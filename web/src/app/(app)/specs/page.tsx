'use client';

import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { H1 } from '@/components/atoms/Typography';
import { CreateSpecPanel } from '@/components/organisms/CreateSpecPanel';
import { SpecDetailPanel } from '@/components/organisms/SpecDetailPanel';
import { SpecsList } from '@/components/organisms/SpecsList';
import { useGitHubConnection } from '@/hooks/queries/useGitHubConnection';
import { useMergedSpecs } from '@/hooks/queries/useMergedSpecs';
import { useSpaceStore } from '@/store/space';

const SpecsPage = () => {
  const [detailSpecId, setDetailSpecId] = useState<string | null>(null);
  const [isCreatePanelOpen, setIsCreatePanelOpen] = useState(false);

  const { activeSpace } = useSpaceStore();

  const {
    dbSpecPages,
    folderOnlySpecs,
    isLoading,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useMergedSpecs();

  const { data: githubConnection } = useGitHubConnection();
  const isConnected = githubConnection?.connected ?? false;
  const selectedRepository = githubConnection?.selected_repository;
  const hasSelectedRepo = Boolean(selectedRepository);

  if (isLoading) {
    return (
      <div
        data-testid="specs-page"
        className="flex flex-col h-full px-6 pt-8 pb-6 md:px-10"
      >
        <div className="w-48 h-8 rounded bg-neutral-100 animate-pulse" />
      </div>
    );
  }

  if (isError) {
    return (
      <div
        data-testid="specs-page"
        className="flex flex-col h-full px-6 pt-8 pb-6 md:px-10 gap-4"
      >
        <p className="text-danger-600">
          Failed to load specs: {(error as Error)?.message ?? 'Unknown error'}
        </p>
        <Button variant="tertiary" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </div>
    );
  }

  const allSpecsEmpty =
    (dbSpecPages ?? []).flat().length === 0 &&
    (folderOnlySpecs ?? []).length === 0;

  return (
    <div
      data-testid="specs-page"
      className="flex flex-col h-full px-6 pt-8 pb-6 md:px-10"
    >
      <div
        data-testid="specs-page-header"
        className="flex items-center justify-between mb-8"
      >
        <H1>Specs</H1>
        <Button
          variant="primary"
          data-testid="specs-create-button"
          onClick={() => setIsCreatePanelOpen(true)}
        >
          Create
        </Button>
      </div>

      {allSpecsEmpty ? (
        <div
          data-testid="specs-empty-state"
          className="flex flex-col items-center justify-center flex-1 gap-4 text-center"
        >
          <p className="text-neutral-500">
            No specs yet. Create your first spec to get started.
          </p>
          <Button variant="primary" onClick={() => setIsCreatePanelOpen(true)}>
            Create Spec
          </Button>
        </div>
      ) : (
        <SpecsList
          specs={dbSpecPages ?? []}
          folderOnlySpecs={folderOnlySpecs ?? []}
          onIdClick={specId => setDetailSpecId(specId)}
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
          fetchNextPage={fetchNextPage}
        />
      )}

      <SpecDetailPanel
        specId={detailSpecId}
        onClose={() => setDetailSpecId(null)}
        isGitHubConnected={isConnected && hasSelectedRepo}
        repositoryFullName={selectedRepository}
      />

      <CreateSpecPanel
        isOpen={isCreatePanelOpen}
        onClose={() => setIsCreatePanelOpen(false)}
        spaceName={activeSpace?.name ?? ''}
      />
    </div>
  );
};

export default SpecsPage;
