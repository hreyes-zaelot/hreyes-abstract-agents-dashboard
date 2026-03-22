import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/hooks/queries/useRun', () => ({
  useRun: vi.fn(),
}));

vi.mock('@/hooks/queries/useRunProgress', () => ({
  useRunProgress: vi.fn(),
}));

vi.mock('@/hooks/queries/useAvailableSpecs', () => ({
  useAvailableSpecs: vi.fn(),
}));

vi.mock('@/hooks/mutations/useRunActions', () => ({
  useUpdateRun: vi.fn(),
}));

vi.mock('@/components/molecules/SidePanel', () => ({
  SidePanel: ({
    isOpen,
    children,
  }: {
    isOpen: boolean;
    children: React.ReactNode;
    onClose: () => void;
    variant?: string;
  }) => (isOpen ? <div data-testid="side-panel">{children}</div> : null),
}));

import { useUpdateRun } from '@/hooks/mutations/useRunActions';
import { useAvailableSpecs } from '@/hooks/queries/useAvailableSpecs';
import { useRun } from '@/hooks/queries/useRun';
import { useRunProgress } from '@/hooks/queries/useRunProgress';
import { RunDetailPanel } from '../RunDetailPanel';

const mockRun = {
  id: 'run-1',
  name: 'My Run',
  status: 'draft' as const,
  specs: [
    {
      spec_id: 'spec-1',
      spec_title: 'Auth Flow',
      position: 0,
      status: 'pending' as const,
      depends_on_spec_id: null,
      depends_on_spec_title: null,
    },
  ],
  started_at: null,
  completed_at: null,
  space_id: 'space-1',
  created_at: '2026-03-01T10:00:00Z',
  updated_at: '2026-03-01T10:00:00Z',
};

const setupMocks = (runOverrides = {}) => {
  vi.mocked(useRun).mockReturnValue({
    data: { ...mockRun, ...runOverrides },
  } as never);
  vi.mocked(useRunProgress).mockReturnValue({ data: null } as never);
  vi.mocked(useAvailableSpecs).mockReturnValue({ data: [] } as never);
  vi.mocked(useUpdateRun).mockReturnValue({
    mutateAsync: vi.fn().mockResolvedValue({}),
    isPending: false,
  } as never);
};

const defaultProps = {
  runId: 'run-1',
  onClose: vi.fn(),
  onViewLog: vi.fn(),
  onPlay: vi.fn(),
  isPlayDisabled: false,
};

describe('RunDetailPanel', () => {
  it('renders nothing when runId is null', () => {
    vi.mocked(useRun).mockReturnValue({ data: undefined } as never);
    vi.mocked(useRunProgress).mockReturnValue({ data: null } as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({ data: [] } as never);
    vi.mocked(useUpdateRun).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as never);
    const { container } = render(
      <RunDetailPanel {...defaultProps} runId={null} />
    );
    expect(container.querySelector('[data-testid="side-panel"]')).toBeNull();
  });

  it('renders run name and spec list', () => {
    setupMocks();
    render(<RunDetailPanel {...defaultProps} />);
    expect(screen.getByTestId('run-detail-panel')).toBeInTheDocument();
    expect(screen.getByText('My Run')).toBeInTheDocument();
    expect(screen.getByText('Auth Flow')).toBeInTheDocument();
  });

  it('shows Edit and Run buttons for draft run', () => {
    setupMocks({ status: 'draft' });
    render(<RunDetailPanel {...defaultProps} />);
    expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /execute run/i })
    ).toBeInTheDocument();
  });

  it('shows View Log button for completed run', () => {
    setupMocks({ status: 'completed' });
    render(<RunDetailPanel {...defaultProps} />);
    expect(
      screen.getByRole('button', { name: /view log/i })
    ).toBeInTheDocument();
  });

  it('does not show Edit button for running run', () => {
    setupMocks({ status: 'running' });
    render(<RunDetailPanel {...defaultProps} />);
    expect(
      screen.queryByRole('button', { name: /edit/i })
    ).not.toBeInTheDocument();
  });

  it('enters edit mode when Edit is clicked', async () => {
    const user = userEvent.setup();
    setupMocks({ status: 'draft' });
    render(<RunDetailPanel {...defaultProps} />);
    await user.click(screen.getByRole('button', { name: /edit/i }));
    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
  });

  it('calls onViewLog when View Log is clicked', async () => {
    const user = userEvent.setup();
    const onViewLog = vi.fn();
    setupMocks({ status: 'completed' });
    render(<RunDetailPanel {...defaultProps} onViewLog={onViewLog} />);
    await user.click(screen.getByRole('button', { name: /view log/i }));
    expect(onViewLog).toHaveBeenCalledOnce();
  });

  it('calls onPlay when Run button is clicked', async () => {
    const user = userEvent.setup();
    const onPlay = vi.fn();
    setupMocks({ status: 'draft' });
    render(<RunDetailPanel {...defaultProps} onPlay={onPlay} />);
    await user.click(screen.getByRole('button', { name: /execute run/i }));
    expect(onPlay).toHaveBeenCalledWith('run-1');
  });

  it('shows spec status chip from progress data', () => {
    vi.mocked(useRun).mockReturnValue({
      data: { ...mockRun, status: 'running' },
    } as never);
    vi.mocked(useRunProgress).mockReturnValue({
      data: {
        run_status: 'running',
        specs: [{ spec_id: 'spec-1', status: 'active' }],
      },
    } as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({ data: [] } as never);
    vi.mocked(useUpdateRun).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as never);
    render(<RunDetailPanel {...defaultProps} />);
    expect(screen.getByText('active')).toBeInTheDocument();
  });
});
