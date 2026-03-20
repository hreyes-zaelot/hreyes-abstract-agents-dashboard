'use client';

import { useEffect, useRef } from 'react';
import type { SpecListItem } from '@/api/specs';
import { SpecCard } from '@/components/molecules/SpecCard';

export interface SpecsListProps {
  specs: SpecListItem[][];
  selectedSpecId: string | null;
  onCardClick: (specId: string) => void;
  onIdClick: (specId: string) => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
}

export const SpecsList = ({
  specs,
  selectedSpecId,
  onCardClick,
  onIdClick,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
}: SpecsListProps) => {
  const sentinelRef = useRef<HTMLDivElement>(null);

  const flatSpecs = specs.flat();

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
      {flatSpecs.length === 0 && (
        <div
          data-testid="specs-list-empty"
          className="py-8 text-center text-neutral-400"
        >
          No specs yet
        </div>
      )}

      {flatSpecs.map(spec => (
        <SpecCard
          key={spec.id}
          spec={spec}
          isSelected={spec.id === selectedSpecId}
          onCardClick={onCardClick}
          onIdClick={onIdClick}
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
    </div>
  );
};
