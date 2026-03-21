'use client';

import { useEffect, useRef } from 'react';
import type { PipelineListData } from '@/api/github';
import type { MergedSpecListItem } from '@/api/specs';
import { SpecCard } from '@/components/molecules/SpecCard';

export interface SpecsListProps {
  specs: MergedSpecListItem[][];
  folderOnlySpecs: MergedSpecListItem[];
  selectedSpecId: string | null;
  onCardClick: (specId: string) => void;
  onIdClick: (specId: string) => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
  pipelineDataMap?: Record<string, PipelineListData> | undefined;
}

export const SpecsList = ({
  specs,
  folderOnlySpecs,
  selectedSpecId,
  onCardClick,
  onIdClick,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  pipelineDataMap,
}: SpecsListProps) => {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const flatDbSpecs = specs.flat();
  const isEmpty = flatDbSpecs.length === 0 && folderOnlySpecs.length === 0;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(entries => {
      const entry = entries[0];
      if (entry?.isIntersecting && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    });

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <div data-testid="specs-list" className="flex flex-col">
      {/* Column headers */}
      <div
        data-testid="specs-list-header"
        style={{
          display: 'grid',
          gridTemplateColumns: '80px 1fr 100px 100px 80px 100px',
          alignItems: 'center',
          padding: '8px 16px',
          position: 'sticky',
          top: 0,
          backgroundColor: 'var(--color-neutral-50)',
          borderBottom: '1px solid var(--color-neutral-200)',
          color: 'var(--color-neutral-500)',
          fontSize: 'var(--font-size-label, 11px)',
          textTransform: 'uppercase',
          fontWeight: '500',
          zIndex: 1,
        }}
      >
        <span>Spec ID</span>
        <span>Title</span>
        <span>Status</span>
        <span>Tokens</span>
        <span>Cost</span>
        <span>Date</span>
      </div>

      {isEmpty && (
        <div
          data-testid="specs-list-empty"
          className="py-8 text-center"
          style={{ color: 'var(--color-neutral-400)' }}
        >
          No specs yet
        </div>
      )}

      {/* DB specs */}
      {flatDbSpecs.map(spec => (
        <SpecCard
          key={spec.id}
          spec={spec}
          isSelected={spec.id === selectedSpecId}
          onCardClick={onCardClick}
          onIdClick={onIdClick}
          pipelineData={pipelineDataMap?.[spec.id]}
        />
      ))}

      {isFetchingNextPage && (
        <div
          data-testid="specs-list-loading"
          className="py-4 text-center"
          style={{ color: 'var(--color-neutral-400)' }}
        >
          Loading more...
        </div>
      )}

      <div ref={sentinelRef} data-testid="specs-list-sentinel" />

      {/* Folder-only specs */}
      {folderOnlySpecs.map(spec => (
        <SpecCard
          key={spec.id}
          spec={spec}
          isSelected={false}
          onCardClick={onCardClick}
          onIdClick={onIdClick}
          pipelineData={undefined}
        />
      ))}
    </div>
  );
};
