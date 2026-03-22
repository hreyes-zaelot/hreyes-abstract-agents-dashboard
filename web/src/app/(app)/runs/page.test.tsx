import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/hooks/queries/useRuns', () => ({
  useRuns: vi.fn(),
}));

vi.mock('@/hooks/queries/useGitHubConnection', () => ({
  useGitHubConnection: vi.fn(),
}));

vi.mock('@/hooks/queries/useRunProgress', () => ({
  useRunProgress: vi.fn(),
}));

vi.mock('@/hooks/mutations/useRunActions', () => ({
  useExecuteRun: vi.fn(),
}));

vi.mock('@/store/space', () => ({
  useSpaceStore: vi.fn(),
}));

vi.mock('@/components/organisms/CreateRunPanel', () => ({
  CreateRunPanel: ({ isOpen }: { isOpen: boolean; onClose: () => void }) =>
    isOpen ? <div data-testid="create-run-panel-mock" /> : null,
}));

vi.mock('@/components/organisms/RunDetailPanel', () => ({
  RunDetailPanel: ({
    runId,
  }: {
    runId: string | null;
    onClose: () => void;
    onViewLog: () => void;
    onPlay: (id: string) => void;
    isPlayDisabled: boolean;
  }) => (runId ? <div data-testid="run-detail-panel-mock" /> : null),
}));

vi.mock('@/components/organisms/LogViewerModal', () => ({
  LogViewerModal: ({
    isOpen,
  }: {
    isOpen: boolean;
    onClose: () => void;
    runId: string | null;
    runStatus: string | null;
  }) => (isOpen ? <div data-testid="log-viewer-modal-mock" /> : null),
}));

import { useExecuteRun } from '@/hooks/mutations/useRunActions';
import { useGitHubConnection } from '@/hooks/queries/useGitHubConnection';
import { useRunProgress } from '@/hooks/queries/useRunProgress';
import { useRuns } from '@/hooks/queries/useRuns';
import { useSpaceStore } from '@/store/space';
import RunsPage from './page';

const setupMocks = (
  options: {
    runs?: Array<{
      id: string;
      name: string;
      status: string;
      spec_count: number;
      created_at: string;
      started_at: null;
      completed_at: null;
      space_id: string;
    }>;
    isPending?: boolean;
    isError?: boolean;
  } = {}
) => {
  vi.mocked(useRuns).mockReturnValue({
    data: options.runs ?? [],
    isPending: options.isPending ?? false,
    isError: options.isError ?? false,
    error: null,
    refetch: vi.fn(),
  } as never);
  vi.mocked(useGitHubConnection).mockReturnValue({ data: null } as never);
  vi.mocked(useRunProgress).mockReturnValue({ data: null } as never);
  vi.mocked(useExecuteRun).mockReturnValue({
    mutateAsync: vi.fn().mockResolvedValue({}),
  } as never);
  vi.mocked(useSpaceStore).mockReturnValue({
    activeSpace: {
      id: 'space-1',
      solution_directory: '/path',
      pipeline_entry_point: 'main.py',
      selected_repository: 'org/repo',
    },
  } as never);
};

describe('RunsPage', () => {
  it('renders the runs page', () => {
    setupMocks();
    render(<RunsPage />);
    expect(screen.getByTestId('runs-page')).toBeInTheDocument();
  });

  it('shows empty state when no runs', () => {
    setupMocks({ runs: [] });
    render(<RunsPage />);
    expect(screen.getByTestId('runs-empty-state')).toBeInTheDocument();
  });

  it('shows run cards when runs exist', () => {
    setupMocks({
      runs: [
        {
          id: 'run-1',
          name: 'My Run',
          status: 'draft',
          spec_count: 2,
          created_at: '2026-03-01T10:00:00Z',
          started_at: null,
          completed_at: null,
          space_id: 'space-1',
        },
      ],
    });
    render(<RunsPage />);
    expect(screen.getByText('My Run')).toBeInTheDocument();
  });

  it('shows loading skeleton when isPending', () => {
    setupMocks({ isPending: true });
    render(<RunsPage />);
    // Loading state renders a div with no run list
    expect(screen.queryByTestId('runs-empty-state')).not.toBeInTheDocument();
    expect(screen.queryByText('My Run')).not.toBeInTheDocument();
  });

  it('opens create run panel when Create Run button is clicked', async () => {
    const user = userEvent.setup();
    setupMocks();
    render(<RunsPage />);
    await user.click(screen.getByTestId('runs-create-button'));
    expect(screen.getByTestId('create-run-panel-mock')).toBeInTheDocument();
  });
});
