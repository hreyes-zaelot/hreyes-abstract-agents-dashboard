'use client';

import { useEffect, useRef } from 'react';
import type { MergedSpecListItem } from '@/api/specs';
import { SpecCard } from '@/components/molecules/SpecCard';

export interface SpecsListProps {
  specs: MergedSpecListItem[][];
  folderOnlySpecs: MergedSpecListItem[];
  onIdClick: (specId: string) => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
}

export const SpecsList = ({
  specs,
  folderOnlySpecs,
  onIdClick,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
}: SpecsListProps) => {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const flatDbSpecs = (specs ?? []).flat();
  const safeFolder = folderOnlySpecs ?? [];
  const isEmpty = flatDbSpecs.length === 0 && safeFolder.length === 0;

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
          gridTemplateColumns: '80px 1fr 120px 120px',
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
        <span>Date</span>
      </div>

      {isEmpty && (
        <div
          data-testid="specs-list-empty"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '48px 16px',
            gap: '12px',
            color: 'var(--color-neutral-400)',
          }}
        >
          <svg
            width="40"
            height="40"
            viewBox="0 0 40 40"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="4"
              y="8"
              width="32"
              height="24"
              rx="3"
              stroke="currentColor"
              strokeWidth="2"
            />
            <line
              x1="10"
              y1="16"
              x2="30"
              y2="16"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1="10"
              y1="22"
              x2="22"
              y2="22"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <p
            style={{
              margin: 0,
              fontWeight: '500',
              color: 'var(--color-neutral-500)',
            }}
          >
            No specs yet
          </p>
          <p style={{ margin: 0, fontSize: '14px' }}>
            Create your first spec to get started.
          </p>
        </div>
      )}

      {/* DB specs */}
      {flatDbSpecs.map(spec => (
        <SpecCard key={spec.id} spec={spec} onIdClick={onIdClick} />
      ))}

      {isFetchingNextPage && (
        <div data-testid="specs-list-loading">
          {Array.from({ length: 3 }, (_, i) => `skel-${i}`).map(key => (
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
              {[80, 200, 80, 80].map((width, ci) => (
                <div
                  // biome-ignore lint/suspicious/noArrayIndexKey: stable skeleton indices
                  key={ci}
                  style={{
                    height: '16px',
                    width: `${width}px`,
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
      )}

      <div ref={sentinelRef} data-testid="specs-list-sentinel" />

      {/* Folder-only specs */}
      {safeFolder.map(spec => (
        <SpecCard key={spec.id} spec={spec} onIdClick={onIdClick} />
      ))}
    </div>
  );
};
