'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Body } from '@/components/atoms/Typography';
import { useRunLog } from '@/hooks/queries/useRunLog';

export interface LogViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  runId: string | null;
  runStatus: string | null;
}

export const LogViewerModal = ({
  isOpen,
  onClose,
  runId,
  runStatus,
}: LogViewerModalProps) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState(true);

  const isRunning = runStatus === 'running';

  const { data: logData } = useRunLog(runId, isRunning, isOpen);

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Auto-scroll when content changes
  useEffect(() => {
    if (!isAutoScrollEnabled) return;
    const container = scrollContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [isAutoScrollEnabled, logData]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const isAtBottom =
      container.scrollTop + container.clientHeight >=
      container.scrollHeight - 50;
    if (!isAtBottom) {
      setIsAutoScrollEnabled(false);
    }
  };

  const handleJumpToLatest = () => {
    const container = scrollContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
    setIsAutoScrollEnabled(true);
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          zIndex: 50,
        }}
      />

      {/* Modal */}
      <div
        data-testid="log-viewer-modal"
        role="dialog"
        aria-modal="true"
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '80vw',
          maxWidth: '900px',
          height: '70vh',
          border: 'none',
          borderRadius: '12px',
          padding: 0,
          backgroundColor: 'var(--color-neutral-950)',
          color: 'var(--color-neutral-50)',
          boxShadow: 'var(--shadow-card)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 51,
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 24px',
            borderBottom: '1px solid var(--color-neutral-800)',
            flexShrink: 0,
          }}
        >
          <span style={{ color: 'var(--color-neutral-50)' }}>
            <Body weight="medium">Pipeline Log</Body>
          </span>
          <Button variant="icon" onClick={onClose} aria-label="Close log viewer">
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

        {/* Log content */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          style={{
            flex: 1,
            overflow: 'auto',
            padding: '16px 24px',
            position: 'relative',
          }}
        >
          <pre
            style={{
              margin: 0,
              fontFamily: 'monospace',
              fontSize: '13px',
              lineHeight: '1.6',
              color: 'var(--color-neutral-50)',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-all',
            }}
          >
            <code data-testid="log-content">{logData?.content ?? ''}</code>
          </pre>
        </div>

        {/* Jump to latest */}
        {!isAutoScrollEnabled && (
          <div
            style={{
              position: 'absolute',
              bottom: '24px',
              right: '24px',
            }}
          >
            <Button
              variant="primary"
              onClick={handleJumpToLatest}
              data-testid="log-jump-to-latest"
            >
              Jump to latest
            </Button>
          </div>
        )}
      </div>
    </>
  );
};
