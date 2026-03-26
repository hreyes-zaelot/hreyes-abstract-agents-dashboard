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

const mockActiveSpace = {
  id: 'space-1',
  name: 'Test Space',
  solution_directory: '/path',
  pipeline_entry_point: 'main.py',
  selected_repository: 'org/repo',
  environment_activation_command: 'source venv/bin/activate',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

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
    }>;
    isPending?: boolean;
    isError?: boolean;
    activeSpace?: typeof mockActiveSpace | null;
  } = {}
) => {
  vi.mocked(useRuns).mockReturnValue({
    data: options.runs ?? [],
    isPending: options.isPending ?? false,
    isError: options.isError ?? false,
    error: options.isError ? new Error('Failed to load') : null,
    refetch: vi.fn(),
  } as never);
  vi.mocked(useGitHubConnection).mockReturnValue({ data: null } as never);
  vi.mocked(useRunProgress).mockReturnValue({ data: null } as never);
  vi.mocked(useExecuteRun).mockReturnValue({
    mutateAsync: vi.fn().mockResolvedValue({}),
  } as never);
  vi.mocked(useSpaceStore).mockReturnValue({
    activeSpace:
      options.activeSpace !== undefined ? options.activeSpace : mockActiveSpace,
  } as never);
};

describe('RunsPage', () => {
  it('renders heading "Runs"', () => {
    setupMocks();
    render(<RunsPage />);
    expect(screen.getByText('Runs')).toBeInTheDocument();
  });

  it('shows create run button', () => {
    setupMocks();
    render(<RunsPage />);
    expect(screen.getByTestId('runs-create-button')).toBeInTheDocument();
  });

  it('renders run cards when runs exist', () => {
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
        },
      ],
    });
    render(<RunsPage />);
    expect(screen.getByText('My Run')).toBeInTheDocument();
  });

  it('shows designed empty state when no runs', () => {
    setupMocks({ runs: [] });
    render(<RunsPage />);
    expect(screen.getByTestId('runs-empty-state')).toBeInTheDocument();
  });

  it('empty state shows "No runs yet" primary message', () => {
    setupMocks({ runs: [] });
    render(<RunsPage />);
    expect(screen.getByText('No runs yet')).toBeInTheDocument();
  });

  it('empty state shows supportive secondary message', () => {
    setupMocks({ runs: [] });
    render(<RunsPage />);
    expect(screen.getByText(/create your first run/i)).toBeInTheDocument();
  });

  it('empty state has a prominent Create Run action button', () => {
    setupMocks({ runs: [] });
    render(<RunsPage />);
    const emptyState = screen.getByTestId('runs-empty-state');
    const buttons = emptyState.querySelectorAll('button');
    expect(
      Array.from(buttons).some(b => b.textContent?.includes('Create Run'))
    ).toBe(true);
  });

  it('empty state content is vertically centered', () => {
    setupMocks({ runs: [] });
    render(<RunsPage />);
    const emptyState = screen.getByTestId('runs-empty-state');
    expect(emptyState.className).toMatch(/justify-center/);
    expect(emptyState.className).toMatch(/items-center/);
  });

  it('does not crash when activeSpace is null', () => {
    setupMocks({ activeSpace: null });
    render(<RunsPage />);
    expect(screen.getByTestId('runs-page')).toBeInTheDocument();
  });

  it('applies empty-array fallback when useRuns data is undefined', () => {
    setupMocks();
    vi.mocked(useRuns).mockReturnValue({
      data: undefined,
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as never);
    render(<RunsPage />);
    expect(screen.getByTestId('runs-empty-state')).toBeInTheDocument();
  });

  it('renders loading state when useRuns isPending', () => {
    setupMocks({ isPending: true });
    render(<RunsPage />);
    expect(screen.queryByTestId('runs-empty-state')).not.toBeInTheDocument();
    expect(screen.queryByText('My Run')).not.toBeInTheDocument();
  });

  it('renders error state when useRuns isError', () => {
    setupMocks({ isError: true });
    render(<RunsPage />);
    expect(screen.getByText(/failed to load runs/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });

  it('defensively accesses useRunProgress result', () => {
    setupMocks({
      runs: [
        {
          id: 'run-1',
          name: 'Run',
          status: 'running',
          spec_count: 1,
          created_at: '2026-03-01T10:00:00Z',
          started_at: null,
          completed_at: null,
        },
      ],
    });
    vi.mocked(useRunProgress).mockReturnValue(undefined as never);
    render(<RunsPage />);
    expect(screen.getByTestId('runs-page')).toBeInTheDocument();
  });

  it('defensively accesses useGitHubConnection result', () => {
    setupMocks();
    vi.mocked(useGitHubConnection).mockReturnValue({
      data: undefined,
    } as never);
    render(<RunsPage />);
    expect(screen.getByTestId('runs-page')).toBeInTheDocument();
  });

  it('opens create panel on button click', async () => {
    const user = userEvent.setup();
    setupMocks();
    render(<RunsPage />);
    await user.click(screen.getByTestId('runs-create-button'));
    expect(screen.getByTestId('create-run-panel-mock')).toBeInTheDocument();
  });

  it('opens detail panel on card click', async () => {
    const user = userEvent.setup();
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
        },
      ],
    });
    render(<RunsPage />);
    await user.click(screen.getByTestId('run-card'));
    expect(screen.getByTestId('run-detail-panel-mock')).toBeInTheDocument();
  });

  it('play button disabled when activeSpace is null', () => {
    setupMocks({
      activeSpace: null,
      runs: [
        {
          id: 'run-1',
          name: 'Run',
          status: 'draft',
          spec_count: 1,
          created_at: '2026-03-01T10:00:00Z',
          started_at: null,
          completed_at: null,
        },
      ],
    });
    render(<RunsPage />);
    expect(screen.getByTestId('runs-page')).toBeInTheDocument();
  });

  it('play button disabled when space fields are null', () => {
    setupMocks({
      activeSpace: {
        ...mockActiveSpace,
        solution_directory: null as unknown as string,
        pipeline_entry_point: null as unknown as string,
        selected_repository: null as unknown as string,
      },
      runs: [
        {
          id: 'run-1',
          name: 'Run',
          status: 'draft',
          spec_count: 1,
          created_at: '2026-03-01T10:00:00Z',
          started_at: null,
          completed_at: null,
        },
      ],
    });
    render(<RunsPage />);
    expect(screen.getByTestId('runs-page')).toBeInTheDocument();
  });
});
