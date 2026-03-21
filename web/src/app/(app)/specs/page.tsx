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

export default function SpecsPage() {
  const [selectedSpecId, setSelectedSpecId] = useState<string | null>(null);
  const [detailSpecId, setDetailSpecId] = useState<string | null>(null);
  const [isCreatePanelOpen, setIsCreatePanelOpen] = useState(false);

  const {
    dbSpecPages,
    folderOnlySpecs,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useMergedSpecs();

  const { data: githubConnection } = useGitHubConnection();
  const isGitHubConnected = githubConnection?.connected ?? false;
  const repositoryFullName = githubConnection?.selected_repository;

  const { data: pipelineDataMap } = useSpecsPipelineData(isGitHubConnected);

  return (
    <div data-testid="specs-page" className="flex flex-col h-full">
      <H1>Specs</H1>

      <div data-testid="specs-filter-row" className="flex justify-end py-3">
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
        showPipelineColumns={isGitHubConnected}
        pipelineDataMap={pipelineDataMap}
      />

      <SpecDetailPanel
        specId={detailSpecId}
        onClose={() => setDetailSpecId(null)}
        isGitHubConnected={isGitHubConnected}
        repositoryFullName={repositoryFullName}
      />

      <CreateSpecPanel
        isOpen={isCreatePanelOpen}
        onClose={() => setIsCreatePanelOpen(false)}
        spaceName=""
      />
    </div>
  );
}
