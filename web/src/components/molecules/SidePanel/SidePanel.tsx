'use client';

import type { ReactNode } from 'react';
import { Button } from '@/components/atoms/Button';
import { H2 } from '@/components/atoms/Typography';

export interface SidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  variant?: 'default' | 'half';
}

export const SidePanel = ({
  isOpen,
  onClose,
  children,
  title,
  variant = 'default',
}: SidePanelProps) => {
  if (!isOpen) return null;

  const panelWidth = variant === 'half' ? 'w-1/2' : 'w-120';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      data-testid="side-panel"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/20"
        onClick={onClose}
        aria-hidden="true"
      />
      {/* Panel */}
      <div
        className={`relative flex flex-col bg-white h-full ${panelWidth}`}
        style={{
          boxShadow: 'var(--shadow-panel, -4px 0 16px rgba(0,0,0,0.08))',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: '1px solid var(--color-neutral-200)' }}
        >
          {title && (
            <H2 weight="semibold" style={{ color: 'var(--color-neutral-700)' }}>
              {title}
            </H2>
          )}
          <Button
            variant="icon"
            onClick={onClose}
            aria-label="Close panel"
            className="ml-auto"
          >
            <svg
              aria-hidden="true"
              className="h-4 w-4"
              viewBox="0 0 16 16"
              fill="currentColor"
            >
              <path d="M12.192 3.808a.6.6 0 0 0-.849 0L8 7.151 4.657 3.808a.6.6 0 0 0-.849.849L7.151 8l-3.343 3.343a.6.6 0 0 0 .849.849L8 8.849l3.343 3.343a.6.6 0 0 0 .849-.849L8.849 8l3.343-3.343a.6.6 0 0 0 0-.849Z" />
            </svg>
          </Button>
        </div>
        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4">{children}</div>
      </div>
    </div>
  );
};
