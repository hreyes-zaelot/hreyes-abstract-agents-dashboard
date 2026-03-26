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
  const panelWidth = variant === 'half' ? 'w-1/2' : 'w-120';

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-end ${isOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
      data-testid="side-panel"
      aria-hidden={isOpen ? 'false' : 'true'}
    >
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black/60 transition-opacity duration-normal ease-out-quart ${isOpen ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
        aria-hidden="true"
      />
      {/* Panel */}
      <div
        className={`relative flex flex-col bg-white h-full ${panelWidth} transition-transform duration-normal ease-out-quart ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
        style={{
          boxShadow:
            '-2px 0 8px 0 rgba(0,0,0,0.06), -8px 0 32px 0 rgba(0,0,0,0.10)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-5"
          style={{
            borderBottom: '1px solid var(--color-neutral-200)',
            color: 'var(--color-neutral-800)',
            backgroundColor: 'var(--color-neutral-50)',
          }}
        >
          {title && <H2 weight="semibold">{title}</H2>}
          <div className="ml-auto">
            <Button variant="icon" onClick={onClose} aria-label="Close panel">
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
        </div>
        {/* Body */}
        <div
          className="flex-1 overflow-y-auto px-6 py-5"
          style={{
            scrollbarWidth: 'thin',
            scrollbarColor: 'var(--color-neutral-300) transparent',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};
