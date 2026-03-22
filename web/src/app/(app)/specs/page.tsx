'use client';

import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { H1 } from '@/components/atoms/Typography';
import { CreateSpecPanel } from '@/components/organisms/CreateSpecPanel';
import { SpecDetailPanel } from '@/components/organisms/SpecDetailPanel';
import { SpecsList } from '@/components/organisms/SpecsList';
import { useGitHubConnection } from '@/hooks/queries/useGitHubConnection';
import { useMergedSpecs } from '@/hooks/queries/useMergedSpecs';
import { useSpecsPipelineData } from '@/hooks/queries/useSpecsPipelineData';
import { useSpaceStore } from '@/store/space';

export default function SpecsPage() {
  const [selectedSpecId, setSelectedSpecId] = useState<string | null>(null);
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

  const { data: pipelineData } = useSpecsPipelineData(
    isConnected && hasSelectedRepo
  );

  const allSpecs = [
    ...dbSpecPages.flat().map(s => ({ id: s.id, title: s.title })),
    ...folderOnlySpecs.map(s => ({ id: s.id, title: s.title })),
  ];

  if (isLoading) {
    return (
      <div
        data-testid="specs-page"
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
        data-testid="specs-page"
        className="flex flex-col h-full"
        style={{ color: 'var(--color-danger-600)' }}
      >
        <p>
          Failed to load specs: {(error as Error)?.message ?? 'Unknown error'}
        </p>
      </div>
    );
  }

  return (
    <div
      data-testid="specs-page"
      className="flex flex-col h-full"
      style={{ color: 'var(--color-neutral-700)' }}
    >
      <div style={{ marginBottom: '16px' }}>
        <H1>Specs</H1>
      </div>

      <div
        data-testid="specs-filter-row"
        className="flex justify-end"
        style={{ marginBottom: '16px' }}
      >
        <Button
          variant="primary"
          data-testid="specs-create-button"
          onClick={() => setIsCreatePanelOpen(true)}
        >
          Create
        </Button>
      </div>

      <SpecsList
        specs={dbSpecPages}
        folderOnlySpecs={folderOnlySpecs}
        selectedSpecId={selectedSpecId}
        onCardClick={specId => setSelectedSpecId(specId)}
        onIdClick={specId => setDetailSpecId(specId)}
        hasNextPage={hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        fetchNextPage={fetchNextPage}
        pipelineDataMap={pipelineData}
      />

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
        allSpecs={allSpecs}
      />
    </div>
  );
}
