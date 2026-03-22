import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/hooks/queries/useRunLog', () => ({
  useRunLog: vi.fn(),
}));

import { useRunLog } from '@/hooks/queries/useRunLog';
import { LogViewerModal } from '../LogViewerModal';

// jsdom doesn't implement HTMLDialogElement.showModal/close
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn();
  HTMLDialogElement.prototype.close = vi.fn();
});

describe('LogViewerModal', () => {
  it('renders dialog element', () => {
    vi.mocked(useRunLog).mockReturnValue({ data: null } as never);
    render(
      <LogViewerModal
        isOpen={true}
        onClose={vi.fn()}
        runId="run-1"
        runStatus="running"
      />
    );
    expect(screen.getByTestId('log-viewer-modal')).toBeInTheDocument();
  });

  it('calls showModal when isOpen is true', () => {
    vi.mocked(useRunLog).mockReturnValue({ data: null } as never);
    render(
      <LogViewerModal
        isOpen={true}
        onClose={vi.fn()}
        runId="run-1"
        runStatus="running"
      />
    );
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
  });

  it('calls close when isOpen is false', () => {
    vi.mocked(useRunLog).mockReturnValue({ data: null } as never);
    render(
      <LogViewerModal
        isOpen={false}
        onClose={vi.fn()}
        runId="run-1"
        runStatus="running"
      />
    );
    expect(HTMLDialogElement.prototype.close).toHaveBeenCalled();
  });

  it('renders log content when data is available', () => {
    vi.mocked(useRunLog).mockReturnValue({
      data: { content: 'Step 1: Running...\nStep 2: Done' },
    } as never);
    render(
      <LogViewerModal
        isOpen={true}
        onClose={vi.fn()}
        runId="run-1"
        runStatus="completed"
      />
    );
    expect(screen.getByTestId('log-content')).toHaveTextContent(
      'Step 1: Running...'
    );
  });

  it('renders empty log content when no data', () => {
    vi.mocked(useRunLog).mockReturnValue({ data: null } as never);
    render(
      <LogViewerModal
        isOpen={true}
        onClose={vi.fn()}
        runId="run-1"
        runStatus="running"
      />
    );
    expect(screen.getByTestId('log-content').textContent).toBe('');
  });
});
