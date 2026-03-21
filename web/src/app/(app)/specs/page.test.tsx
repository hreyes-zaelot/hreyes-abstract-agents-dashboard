import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { MergedSpecListItem } from '@/api/specs';
import SpecsPage from './page';

vi.mock('@/hooks/queries/useMergedSpecs', () => ({
  useMergedSpecs: vi.fn(),
}));

vi.mock('@/hooks/queries/useSpec', () => ({
  useSpec: vi.fn(),
}));

vi.mock('@/hooks/mutations/useCreateSpec', () => ({
  useCreateSpec: vi.fn(),
}));

vi.mock('@/hooks/queries/useGitHubConnection', () => ({
  useGitHubConnection: vi.fn(),
}));

vi.mock('@/hooks/queries/useSpecsPipelineData', () => ({
  useSpecsPipelineData: vi.fn(),
}));

vi.mock('@/hooks/queries/useBranches', () => ({
  useBranches: vi.fn(),
}));

import { useCreateSpec } from '@/hooks/mutations/useCreateSpec';
import { useBranches } from '@/hooks/queries/useBranches';
import { useGitHubConnection } from '@/hooks/queries/useGitHubConnection';
import { useMergedSpecs } from '@/hooks/queries/useMergedSpecs';
import { useSpec } from '@/hooks/queries/useSpec';
import { useSpecsPipelineData } from '@/hooks/queries/useSpecsPipelineData';

const mockDbSpec: MergedSpecListItem = {
  id: 'spec-001',
  title: 'Auth Flow',
  pipeline_status: 'backlog',
  cost: 0,
  created_at: '2026-03-20T10:00:00Z',
  owner_id: 'owner-001',
  source: 'db',
};

const mockFolderSpec: MergedSpecListItem = {
  id: 'folder-001',
  title: 'Folder Spec',
  pipeline_status: 'backlog',
  cost: null,
  created_at: null,
  owner_id: null,
  source: 'folder-only',
};

const defaultUseMergedSpecs = {
  dbSpecPages: [[mockDbSpec]],
  folderOnlySpecs: [],
  isLoading: false,
  isError: false,
  error: null,
  fetchNextPage: vi.fn(),
  hasNextPage: false,
  isFetchingNextPage: false,
};

const defaultUseSpec = {
  data: undefined,
  isLoading: false,
};

const defaultUseCreateSpec = {
  mutate: vi.fn(),
  isPending: false,
  error: null,
  reset: vi.fn(),
};

const defaultUseGitHubConnection = {
  data: {
    connected: false,
    username: undefined,
    selected_repository: undefined,
  },
  isLoading: false,
  isError: false,
};

const defaultUseSpecsPipelineData = {
  data: undefined,
  isLoading: false,
  isError: false,
};

beforeAll(() => {
  const mockObserver = {
    observe: vi.fn(),
    disconnect: vi.fn(),
    unobserve: vi.fn(),
  };
  vi.stubGlobal(
    'IntersectionObserver',
    vi.fn(() => mockObserver)
  );
});

afterAll(() => {
  vi.unstubAllGlobals();
});

const setupDefaultMocks = () => {
  vi.mocked(useMergedSpecs).mockReturnValue(
    defaultUseMergedSpecs as unknown as ReturnType<typeof useMergedSpecs>
  );
  vi.mocked(useSpec).mockReturnValue(
    defaultUseSpec as unknown as ReturnType<typeof useSpec>
  );
  vi.mocked(useCreateSpec).mockReturnValue(
    defaultUseCreateSpec as unknown as ReturnType<typeof useCreateSpec>
  );
  vi.mocked(useGitHubConnection).mockReturnValue(
    defaultUseGitHubConnection as unknown as ReturnType<
      typeof useGitHubConnection
    >
  );
  vi.mocked(useSpecsPipelineData).mockReturnValue(
    defaultUseSpecsPipelineData as unknown as ReturnType<
      typeof useSpecsPipelineData
    >
  );
  vi.mocked(useBranches).mockReturnValue({
    data: undefined,
    isLoading: false,
  } as unknown as ReturnType<typeof useBranches>);
};

describe('SpecsPage', () => {
  it('renders the page with Create button and specs list', () => {
    setupDefaultMocks();

    render(<SpecsPage />);
    expect(screen.getByText('Specs')).toBeInTheDocument();
    expect(screen.getByTestId('specs-create-button')).toBeInTheDocument();
    expect(screen.getByTestId('specs-list')).toBeInTheDocument();
  });

  it('renders loading state while data is loading', () => {
    setupDefaultMocks();
    vi.mocked(useMergedSpecs).mockReturnValue({
      ...defaultUseMergedSpecs,
      isLoading: true,
      dbSpecPages: [],
    } as unknown as ReturnType<typeof useMergedSpecs>);

    render(<SpecsPage />);
    expect(screen.getByTestId('specs-page')).toBeInTheDocument();
  });

  it('renders error state when DB fetch fails', () => {
    setupDefaultMocks();
    vi.mocked(useMergedSpecs).mockReturnValue({
      ...defaultUseMergedSpecs,
      isError: true,
      error: new Error('DB error'),
      dbSpecPages: [],
    } as unknown as ReturnType<typeof useMergedSpecs>);

    render(<SpecsPage />);
    expect(screen.getByTestId('specs-page')).toBeInTheDocument();
  });

  it('renders specs list with both DB and folder-only specs', () => {
    setupDefaultMocks();
    vi.mocked(useMergedSpecs).mockReturnValue({
      ...defaultUseMergedSpecs,
      folderOnlySpecs: [mockFolderSpec],
    } as unknown as ReturnType<typeof useMergedSpecs>);

    render(<SpecsPage />);
    expect(screen.getAllByTestId('spec-card')).toHaveLength(2);
  });

  it('passes folderOnlySpecs to SpecsList', () => {
    setupDefaultMocks();
    vi.mocked(useMergedSpecs).mockReturnValue({
      ...defaultUseMergedSpecs,
      folderOnlySpecs: [mockFolderSpec],
    } as unknown as ReturnType<typeof useMergedSpecs>);

    render(<SpecsPage />);
    const folderCards = screen
      .getAllByTestId('spec-card')
      .filter(el => el.getAttribute('data-source') === 'folder-only');
    expect(folderCards).toHaveLength(1);
  });

  it('handles graceful degradation when folder query fails', () => {
    setupDefaultMocks();
    vi.mocked(useMergedSpecs).mockReturnValue({
      ...defaultUseMergedSpecs,
      folderOnlySpecs: [],
    } as unknown as ReturnType<typeof useMergedSpecs>);

    render(<SpecsPage />);
    expect(screen.queryByTestId('specs-list-empty')).toBeNull();
    expect(screen.getAllByTestId('spec-card')).toHaveLength(1);
  });

  it('opens CreateSpecPanel when Create button is clicked', async () => {
    const user = userEvent.setup();
    setupDefaultMocks();

    render(<SpecsPage />);
    await user.click(screen.getByTestId('specs-create-button'));
    expect(screen.getByTestId('create-spec-panel')).toBeInTheDocument();
  });

  it('opens SpecDetailPanel when a spec ID is clicked', async () => {
    const user = userEvent.setup();
    setupDefaultMocks();

    render(<SpecsPage />);
    await user.click(screen.getByTestId('spec-card-id'));
    expect(screen.getByTestId('spec-detail-panel')).toBeInTheDocument();
  });

  it('highlights card when card body is clicked', async () => {
    const user = userEvent.setup();
    setupDefaultMocks();

    render(<SpecsPage />);
    const card = screen.getByTestId('spec-card');
    await user.click(card);
    expect(card.className).toContain('bg-primary-50');
  });

  it('closes detail panel when close is triggered', async () => {
    const user = userEvent.setup();
    setupDefaultMocks();

    render(<SpecsPage />);
    await user.click(screen.getByTestId('spec-card-id'));
    expect(screen.getByTestId('side-panel')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close panel' }));
    expect(screen.queryByTestId('side-panel')).toBeNull();
  });

  it('fetches GitHub connection status', () => {
    setupDefaultMocks();
    render(<SpecsPage />);
    expect(vi.mocked(useGitHubConnection)).toHaveBeenCalled();
  });

  it('conditionally fetches pipeline data when connected', () => {
    setupDefaultMocks();
    vi.mocked(useGitHubConnection).mockReturnValue({
      data: {
        connected: true,
        username: 'octocat',
        selected_repository: 'org/repo',
      },
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useGitHubConnection>);

    render(<SpecsPage />);
    expect(vi.mocked(useSpecsPipelineData)).toHaveBeenCalledWith(true);
  });

  it('passes pipeline data map with tokens and cost to SpecsList', () => {
    setupDefaultMocks();
    vi.mocked(useGitHubConnection).mockReturnValue({
      data: {
        connected: true,
        username: 'octocat',
        selected_repository: 'org/repo',
      },
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useGitHubConnection>);
    vi.mocked(useSpecsPipelineData).mockReturnValue({
      data: {
        'spec-001': {
          step: 'final_report',
          status: 'SUCCESS',
          iteration: 1,
          total_tokens: 6559721,
          total_cost_usd: 4.69,
        },
      },
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useSpecsPipelineData>);

    render(<SpecsPage />);
    // The tokens column for spec-001 should show formatted value
    expect(screen.getByTestId('spec-card-tokens').textContent).toBe('6.6M');
  });

  it('passes allSpecs to CreateSpecPanel for depends-on dropdown', async () => {
    const user = userEvent.setup();
    setupDefaultMocks();
    vi.mocked(useMergedSpecs).mockReturnValue({
      ...defaultUseMergedSpecs,
      folderOnlySpecs: [mockFolderSpec],
    } as unknown as ReturnType<typeof useMergedSpecs>);

    render(<SpecsPage />);
    await user.click(screen.getByTestId('specs-create-button'));
    // The CreateSpecPanel should have allSpecs with both DB and folder spec
    // Verify by opening the depends-on dropdown
    const trigger = screen.getByTestId('dropdown-trigger');
    await user.click(trigger);
    expect(screen.getByText('Auth Flow')).toBeInTheDocument();
    expect(screen.getByText('Folder Spec')).toBeInTheDocument();
  });
});
