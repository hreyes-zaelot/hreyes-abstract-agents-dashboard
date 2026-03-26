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

vi.mock('@/hooks/queries/useCompletedRunSpecs', () => ({
  useCompletedRunSpecs: vi.fn(),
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
import { useCompletedRunSpecs } from '@/hooks/queries/useCompletedRunSpecs';
import { useRun } from '@/hooks/queries/useRun';
import { useRunProgress } from '@/hooks/queries/useRunProgress';
import { RunDetailPanel } from '../RunDetailPanel';

const mockRun = {
  id: 'run-1',
  name: 'My Run',
  status: 'draft' as const,
  spec_count: 1,
  depends_on_spec_id: null as string | null,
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
  vi.mocked(useCompletedRunSpecs).mockReturnValue({ data: [] } as never);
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
    vi.mocked(useCompletedRunSpecs).mockReturnValue({ data: [] } as never);
    vi.mocked(useUpdateRun).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as never);
    const { container } = render(
      <RunDetailPanel {...defaultProps} runId={null} />
    );
    expect(container.querySelector('[data-testid="side-panel"]')).toBeNull();
  });

  it('renders header with run name and status', () => {
    setupMocks();
    render(<RunDetailPanel {...defaultProps} />);
    expect(screen.getByTestId('run-detail-panel')).toBeInTheDocument();
    expect(screen.getByText('My Run')).toBeInTheDocument();
    expect(screen.getByText('Draft')).toBeInTheDocument();
  });

  it('shows specs in order with dependency labels', () => {
    setupMocks({
      specs: [
        {
          spec_id: 'spec-1',
          spec_title: 'Auth Flow',
          position: 0,
          status: 'pending',
          depends_on_spec_id: null,
          depends_on_spec_title: null,
        },
        {
          spec_id: 'spec-2',
          spec_title: 'Dashboard',
          position: 1,
          status: 'pending',
          depends_on_spec_id: 'spec-1',
          depends_on_spec_title: 'Auth Flow',
        },
        {
          spec_id: 'spec-3',
          spec_title: 'Settings',
          position: 2,
          status: 'pending',
          depends_on_spec_id: 'spec-2',
          depends_on_spec_title: 'Dashboard',
        },
      ],
    });
    render(<RunDetailPanel {...defaultProps} />);
    expect(screen.getByText('Auth Flow')).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Settings')).toBeInTheDocument();
    expect(screen.getByText('no dependency')).toBeInTheDocument();
    expect(screen.getByText('depends on: Auth Flow')).toBeInTheDocument();
    expect(screen.getByText('depends on: Dashboard')).toBeInTheDocument();
  });

  it('first spec shows "no dependency"', () => {
    setupMocks();
    render(<RunDetailPanel {...defaultProps} />);
    expect(screen.getByText('no dependency')).toBeInTheDocument();
  });

  it('Edit button visible for draft run', () => {
    setupMocks({ status: 'draft' });
    render(<RunDetailPanel {...defaultProps} />);
    expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
  });

  it('Edit button visible for failed run', () => {
    setupMocks({ status: 'failed' });
    render(<RunDetailPanel {...defaultProps} />);
    expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
  });

  it('Edit button not visible for running run', () => {
    setupMocks({ status: 'running' });
    render(<RunDetailPanel {...defaultProps} />);
    expect(
      screen.queryByRole('button', { name: /edit/i })
    ).not.toBeInTheDocument();
  });

  it('Edit mode toggles on edit button click', async () => {
    const user = userEvent.setup();
    setupMocks({ status: 'draft' });
    render(<RunDetailPanel {...defaultProps} />);
    await user.click(screen.getByRole('button', { name: /edit/i }));
    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
  });

  it('View log button for running state', () => {
    setupMocks({ status: 'running' });
    render(<RunDetailPanel {...defaultProps} />);
    expect(
      screen.getByRole('button', { name: /view log/i })
    ).toBeInTheDocument();
  });

  it('View log button for completed state', () => {
    setupMocks({ status: 'completed' });
    render(<RunDetailPanel {...defaultProps} />);
    expect(
      screen.getByRole('button', { name: /view log/i })
    ).toBeInTheDocument();
  });

  it('per-spec status indicators shown during running', () => {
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
    vi.mocked(useCompletedRunSpecs).mockReturnValue({ data: [] } as never);
    vi.mocked(useUpdateRun).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as never);
    render(<RunDetailPanel {...defaultProps} />);
    expect(screen.getByText('active')).toBeInTheDocument();
  });

  it('does not crash when run data is null', () => {
    vi.mocked(useRun).mockReturnValue({ data: undefined } as never);
    vi.mocked(useRunProgress).mockReturnValue({ data: null } as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({ data: [] } as never);
    vi.mocked(useCompletedRunSpecs).mockReturnValue({ data: [] } as never);
    vi.mocked(useUpdateRun).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as never);
    render(<RunDetailPanel {...defaultProps} />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('handles empty specs array without crashing', () => {
    setupMocks({ specs: [] });
    render(<RunDetailPanel {...defaultProps} />);
    expect(screen.getByTestId('run-detail-panel')).toBeInTheDocument();
    expect(screen.getByText('My Run')).toBeInTheDocument();
  });

  it('handles pending/error query states', () => {
    vi.mocked(useRun).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as never);
    vi.mocked(useRunProgress).mockReturnValue({ data: null } as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({ data: [] } as never);
    vi.mocked(useCompletedRunSpecs).mockReturnValue({ data: [] } as never);
    vi.mocked(useUpdateRun).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as never);
    render(<RunDetailPanel {...defaultProps} />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('edit mode with null run does not crash', () => {
    vi.mocked(useRun).mockReturnValue({ data: undefined } as never);
    vi.mocked(useRunProgress).mockReturnValue({ data: null } as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({ data: [] } as never);
    vi.mocked(useCompletedRunSpecs).mockReturnValue({ data: [] } as never);
    vi.mocked(useUpdateRun).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as never);
    render(<RunDetailPanel {...defaultProps} />);
    // With null run, the panel shows loading state, edit button is not available
    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /edit/i })
    ).not.toBeInTheDocument();
  });

  it('"Starting from" shows "Main branch" when depends_on_spec_id is null', () => {
    setupMocks({ depends_on_spec_id: null });
    render(<RunDetailPanel {...defaultProps} />);
    expect(screen.getByText('Starting from: Main branch')).toBeInTheDocument();
  });

  it('"Starting from" shows spec name when depends_on_spec_id is set', () => {
    vi.mocked(useRun).mockReturnValue({
      data: { ...mockRun, depends_on_spec_id: 'cspec-1' },
    } as never);
    vi.mocked(useRunProgress).mockReturnValue({ data: null } as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({ data: [] } as never);
    vi.mocked(useCompletedRunSpecs).mockReturnValue({
      data: [{ id: 'cspec-1', title: 'Auth Flow', run_name: 'Baseline Run' }],
    } as never);
    vi.mocked(useUpdateRun).mockReturnValue({
      mutateAsync: vi.fn().mockResolvedValue({}),
      isPending: false,
    } as never);
    render(<RunDetailPanel {...defaultProps} />);
    expect(
      screen.getByText('Starting from: Auth Flow (Baseline Run)')
    ).toBeInTheDocument();
  });

  it('edit mode shows "Starting from" dropdown selector', async () => {
    const user = userEvent.setup();
    setupMocks({ status: 'draft' });
    render(<RunDetailPanel {...defaultProps} />);
    await user.click(screen.getByRole('button', { name: /edit/i }));
    expect(screen.getByTestId('run-detail-starting-from')).toBeInTheDocument();
  });

  it('depends_on_spec_id included in update request', async () => {
    const user = userEvent.setup();
    const mockMutateAsync = vi.fn().mockResolvedValue({});
    vi.mocked(useRun).mockReturnValue({
      data: { ...mockRun, status: 'draft', depends_on_spec_id: null },
    } as never);
    vi.mocked(useRunProgress).mockReturnValue({ data: null } as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({ data: [] } as never);
    vi.mocked(useCompletedRunSpecs).mockReturnValue({
      data: [{ id: 'cspec-1', title: 'Auth Flow', run_name: 'Baseline Run' }],
    } as never);
    vi.mocked(useUpdateRun).mockReturnValue({
      mutateAsync: mockMutateAsync,
      isPending: false,
    } as never);
    render(<RunDetailPanel {...defaultProps} />);
    await user.click(screen.getByRole('button', { name: /edit/i }));
    await user.click(screen.getByRole('button', { name: /save/i }));
    expect(mockMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({ depends_on_spec_id: null }),
      })
    );
  });
});
