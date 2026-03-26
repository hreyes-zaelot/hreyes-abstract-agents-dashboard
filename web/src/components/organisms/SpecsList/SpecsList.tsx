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

    const observer = new IntersectionObserver(
      entries => {
        const entry = entries[0];
        if (entry?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { rootMargin: '200px' }
    );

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
          fontSize: '11px',
          textTransform: 'uppercase',
          fontWeight: '500',
          letterSpacing: '0.05em',
          zIndex: 1,
          boxShadow: '0 1px 0 0 var(--color-neutral-200)',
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
            padding: '64px 16px',
            gap: '16px',
            color: 'var(--color-neutral-400)',
          }}
        >
          <svg
            width="48"
            height="48"
            viewBox="0 0 48 48"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="6"
              y="10"
              width="36"
              height="28"
              rx="4"
              stroke="currentColor"
              strokeWidth="2"
            />
            <line
              x1="12"
              y1="19"
              x2="36"
              y2="19"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1="12"
              y1="26"
              x2="28"
              y2="26"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <p
            style={{
              margin: 0,
              fontSize: '16px',
              fontWeight: '600',
              color: 'var(--color-neutral-600)',
            }}
          >
            No specs yet
          </p>
          <p
            style={{
              margin: 0,
              fontSize: '14px',
              color: 'var(--color-neutral-400)',
              maxWidth: '320px',
              textAlign: 'center',
            }}
          >
            Create your first spec to start building something great.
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
