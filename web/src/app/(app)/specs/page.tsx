'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { H1 } from '@/components/atoms/Typography';
import { CreateSpecPanel } from '@/components/organisms/CreateSpecPanel';
import { SpecDetailPanel } from '@/components/organisms/SpecDetailPanel';
import { SpecsList } from '@/components/organisms/SpecsList';
import { useGitHubConnection } from '@/hooks/queries/useGitHubConnection';
import { useMergedSpecs } from '@/hooks/queries/useMergedSpecs';
import { useSpecsPipelineData } from '@/hooks/queries/useSpecsPipelineData';
import { useSpaceStore } from '@/store/space';

const SpecsPage = () => {
  const [detailSpecId, setDetailSpecId] = useState<string | null>(null);
  const [isCreatePanelOpen, setIsCreatePanelOpen] = useState(false);

  const { activeSpace } = useSpaceStore();

  useEffect(() => {
    setDetailSpecId(null);
  }, [activeSpace?.id]);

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

  useSpecsPipelineData(isConnected && hasSelectedRepo, activeSpace?.id);

  if (isLoading) {
    return (
      <div
        data-testid="specs-page"
        className="flex flex-col h-full px-6 pt-8 pb-6 md:px-10"
      >
        {/* Content-shaped skeleton matching specs list layout */}
        <div className="flex items-center justify-between mb-8">
          <div className="w-24 h-8 rounded bg-neutral-100 animate-pulse" />
          <div className="w-20 h-9 rounded bg-neutral-100 animate-pulse" />
        </div>
        <div className="flex flex-col">
          {/* Header skeleton */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '80px 1fr 120px 120px',
              padding: '8px 16px',
              gap: '16px',
            }}
          >
            {[60, 120, 60, 60].map((w, i) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: stable skeleton indices
                key={i}
                style={{
                  height: '12px',
                  width: `${w}px`,
                  borderRadius: '4px',
                  backgroundColor: 'var(--color-neutral-100)',
                  animation: 'pulse 1.5s ease-in-out infinite',
                }}
              />
            ))}
          </div>
          {/* Row skeletons */}
          {Array.from({ length: 5 }, (_, i) => `skel-row-${i}`).map(key => (
            <div
              key={key}
              style={{
                display: 'grid',
                gridTemplateColumns: '80px 1fr 120px 120px',
                alignItems: 'center',
                padding: '12px 16px',
                borderBottom: '1px solid var(--color-neutral-100)',
                gap: '16px',
              }}
            >
              {[80, 200, 80, 80].map((w, ci) => (
                <div
                  // biome-ignore lint/suspicious/noArrayIndexKey: stable skeleton indices
                  key={ci}
                  style={{
                    height: '16px',
                    width: `${w}px`,
                    maxWidth: '100%',
                    borderRadius: '4px',
                    backgroundColor: 'var(--color-neutral-100)',
                    animation: 'pulse 1.5s ease-in-out infinite',
                  }}
                />
              ))}
            </div>
          ))}
        </div>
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
        <Button variant="secondary" onClick={() => window.location.reload()}>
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
          <svg
            width="56"
            height="56"
            viewBox="0 0 56 56"
            fill="none"
            aria-hidden="true"
            className="text-neutral-300"
          >
            <rect
              x="8"
              y="12"
              width="40"
              height="32"
              rx="4"
              stroke="currentColor"
              strokeWidth="2"
            />
            <line
              x1="16"
              y1="22"
              x2="40"
              y2="22"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1="16"
              y1="29"
              x2="32"
              y2="29"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <p className="text-lg font-semibold text-neutral-600">No specs yet</p>
          <p className="text-sm text-neutral-400 max-w-xs">
            Create your first spec to start building something great.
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

      {detailSpecId !== null && (
        <SpecDetailPanel
          specId={detailSpecId}
          onClose={() => setDetailSpecId(null)}
          isGitHubConnected={isConnected && hasSelectedRepo}
          repositoryFullName={selectedRepository}
        />
      )}

      <CreateSpecPanel
        isOpen={isCreatePanelOpen}
        onClose={() => setIsCreatePanelOpen(false)}
        spaceName={activeSpace?.name ?? ''}
      />
    </div>
  );
};

export default SpecsPage;
