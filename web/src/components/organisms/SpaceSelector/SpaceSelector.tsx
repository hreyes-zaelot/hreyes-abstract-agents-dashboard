'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Body } from '@/components/atoms/Typography/Body';
import { useSpaces } from '@/hooks/queries/useSpaces';
import { useSpaceStore } from '@/store/space';

export const SpaceSelector = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { activeSpace, setActiveSpace } = useSpaceStore();
  const { data: spaces } = useSpaces();
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const safeSpaces = spaces ?? [];

  const handleSelectSpace = (space: NonNullable<typeof safeSpaces>[number]) => {
    setActiveSpace(space);
    // Sync URL: set or replace the ?space= query param
    const params = new URLSearchParams(searchParams.toString());
    params.set('space', space.id);
    router.replace(`${pathname}?${params.toString()}`);
    setIsOpen(false);
  };

  return (
    <div
      ref={ref}
      style={{ position: 'relative' }}
      data-testid="space-selector"
    >
      {/* Trigger */}
      <button
        type="button"
        data-testid="space-selector-trigger"
        onClick={() => setIsOpen(prev => !prev)}
        style={{
          display: 'flex',
          alignItems: 'center',
          width: '100%',
          cursor: 'pointer',
          padding: 'var(--spacing-2) var(--spacing-3)',
          borderRadius: 'var(--radius-lg)',
          background: 'transparent',
          border: 'none',
          color: 'white',
          gap: 'var(--spacing-2)',
        }}
        className="transition-colors duration-fast ease-out-quart hover:bg-neutral-800"
      >
        <span className="text-caption">
          <Body as="span" weight="semibold">
            <span
              style={{
                flex: 1,
                textAlign: 'left',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                display: 'block',
                maxWidth: '160px',
              }}
              title={activeSpace?.name ?? undefined}
            >
              {activeSpace?.name ?? 'Select Space'}
            </span>
          </Body>
        </span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
          style={{ flexShrink: 0 }}
        >
          <path
            d="M2 4l4 4 4-4"
            stroke="var(--color-neutral-400)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {/* Dropdown — opens upward */}
      {isOpen && (
        <div
          data-testid="space-selector-dropdown"
          style={{
            position: 'absolute',
            bottom: '100%',
            left: 0,
            right: 0,
            minWidth: '200px',
            background: 'var(--color-neutral-950)',
            border: '1px solid var(--color-neutral-700)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-card)',
            padding: 'var(--spacing-2) 0',
            maxHeight: '300px',
            overflowY: 'auto',
            zIndex: 50,
            transformOrigin: 'bottom center',
          }}
          className="animate-[scaleIn_0.15s_ease-out]"
        >
          {safeSpaces.map(space => (
            <button
              key={space?.id}
              type="button"
              onClick={() => handleSelectSpace(space)}
              style={{
                display: 'flex',
                alignItems: 'center',
                width: '100%',
                padding: 'var(--spacing-2) var(--spacing-3)',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: 'white',
                textAlign: 'left',
                gap: 'var(--spacing-2)',
              }}
              className="transition-colors duration-fast ease-out-quart hover:bg-neutral-800"
            >
              <span className="text-caption">
                <Body as="span">
                  <span
                    style={{
                      flex: 1,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      display: 'block',
                      maxWidth: '140px',
                    }}
                    title={space?.name ?? undefined}
                  >
                    {space?.name}
                  </span>
                </Body>
              </span>
              {activeSpace?.id === space?.id && (
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  fill="none"
                  aria-hidden="true"
                  style={{ marginLeft: 'auto', flexShrink: 0 }}
                >
                  <path
                    d="M2 7l4 4 6-8"
                    stroke="var(--color-primary-400)"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
          ))}

          {/* Separator */}
          <div
            style={{
              height: '1px',
              background: 'var(--color-neutral-700)',
              margin: 'var(--spacing-2) 0',
            }}
          />

          {/* Create new Space */}
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              router.push('/create-space');
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              width: '100%',
              padding: 'var(--spacing-2) var(--spacing-3)',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--color-neutral-400)',
              textAlign: 'left',
              gap: 'var(--spacing-2)',
              fontSize: 'var(--font-size-caption)',
            }}
            className="transition-colors duration-fast ease-out-quart hover:bg-neutral-800"
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M6 2v8M2 6h8"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            Create new Space
          </button>
        </div>
      )}
    </div>
  );
};
