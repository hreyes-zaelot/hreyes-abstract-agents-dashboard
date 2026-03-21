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
  showPipelineColumns?: boolean;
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
  showPipelineColumns = false,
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
      {showPipelineColumns && (
        <div className="flex items-center gap-4 px-4 py-2 border-b border-neutral-100">
          <span className="text-xs font-semibold text-neutral-500 flex-1">
            Spec
          </span>
          <span
            className="text-xs font-semibold text-neutral-500"
            style={{ minWidth: '140px' }}
          >
            Pipeline Step
          </span>
          <span
            className="text-xs font-semibold text-neutral-500 text-center"
            style={{ width: '100px' }}
          >
            Step Status
          </span>
          <span
            className="text-xs font-semibold text-neutral-500 text-center"
            style={{ width: '60px' }}
          >
            Iteration
          </span>
        </div>
      )}

      {isEmpty && (
        <div
          data-testid="specs-list-empty"
          className="py-8 text-center text-neutral-400"
        >
          No specs yet
        </div>
      )}

      {flatDbSpecs.map(spec => (
        <SpecCard
          key={spec.id}
          spec={spec}
          isSelected={spec.id === selectedSpecId}
          onCardClick={onCardClick}
          onIdClick={onIdClick}
          showPipelineColumns={showPipelineColumns}
          pipelineData={pipelineDataMap?.[spec.id]}
        />
      ))}

      {isFetchingNextPage && (
        <div
          data-testid="specs-list-loading"
          className="py-4 text-center text-neutral-400"
        >
          Loading more...
        </div>
      )}

      <div ref={sentinelRef} data-testid="specs-list-sentinel" />

      {folderOnlySpecs.map(spec => (
        <SpecCard
          key={spec.id}
          spec={spec}
          isSelected={false}
          onCardClick={onCardClick}
          onIdClick={onIdClick}
          showPipelineColumns={showPipelineColumns}
          pipelineData={undefined}
        />
      ))}
    </div>
  );
};
