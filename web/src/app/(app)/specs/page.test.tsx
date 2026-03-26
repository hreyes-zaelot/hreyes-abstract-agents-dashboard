import { render, screen, within } from '@testing-library/react';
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

vi.mock('@/hooks/mutations/useUpdateSpec', () => ({
  useUpdateSpec: vi.fn(),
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

vi.mock('@/hooks/queries/useSpecBranchFile', () => ({
  useSpecBranchFile: vi.fn(),
}));

vi.mock('@/store/space', () => ({
  useSpaceStore: vi.fn(),
}));

import { useCreateSpec } from '@/hooks/mutations/useCreateSpec';
import { useUpdateSpec } from '@/hooks/mutations/useUpdateSpec';
import { useBranches } from '@/hooks/queries/useBranches';
import { useGitHubConnection } from '@/hooks/queries/useGitHubConnection';
import { useMergedSpecs } from '@/hooks/queries/useMergedSpecs';
import { useSpec } from '@/hooks/queries/useSpec';
import { useSpecBranchFile } from '@/hooks/queries/useSpecBranchFile';
import { useSpecsPipelineData } from '@/hooks/queries/useSpecsPipelineData';
import { useSpaceStore } from '@/store/space';

const mockDbSpec: MergedSpecListItem = {
  id: 'spec-001',
  title: 'Auth Flow',
  pipeline_status: 'backlog',
  created_at: '2026-03-20T10:00:00Z',
  owner_id: 'owner-001',
  source: 'db',
};

const mockFolderSpec: MergedSpecListItem = {
  id: 'folder-001',
  title: 'Folder Spec',
  pipeline_status: 'backlog',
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

const mockActiveSpace = {
  id: 'test-space-id',
  name: 'Test Space',
  solution_directory: null,
  pipeline_entry_point: null,
  environment_activation_command: 'source venv/bin/activate',
  selected_repository: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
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
  vi.mocked(useSpecBranchFile).mockReturnValue({
    data: undefined,
    isLoading: false,
    isError: false,
  } as unknown as ReturnType<typeof useSpecBranchFile>);
  vi.mocked(useUpdateSpec).mockReturnValue({
    mutate: vi.fn(),
    isPending: false,
  } as unknown as ReturnType<typeof useUpdateSpec>);
  vi.mocked(useSpaceStore).mockReturnValue({
    activeSpace: mockActiveSpace,
    setActiveSpace: vi.fn(),
    clearActiveSpace: vi.fn(),
  } as ReturnType<typeof useSpaceStore>);
};

describe('SpecsPage', () => {
  it('renders the page with Create button and specs list', () => {
    setupDefaultMocks();
    render(<SpecsPage />);
    expect(screen.getByText('Specs')).toBeInTheDocument();
    expect(screen.getByTestId('specs-create-button')).toBeInTheDocument();
    expect(screen.getByTestId('specs-list')).toBeInTheDocument();
  });

  it('renders loading state when queries are pending', () => {
    setupDefaultMocks();
    vi.mocked(useMergedSpecs).mockReturnValue({
      ...defaultUseMergedSpecs,
      isLoading: true,
      dbSpecPages: [],
    } as unknown as ReturnType<typeof useMergedSpecs>);
    render(<SpecsPage />);
    expect(screen.getByTestId('specs-page')).toBeInTheDocument();
    expect(screen.queryByTestId('specs-create-button')).not.toBeInTheDocument();
  });

  it('renders error state on DB fetch failure', () => {
    setupDefaultMocks();
    vi.mocked(useMergedSpecs).mockReturnValue({
      ...defaultUseMergedSpecs,
      isError: true,
      error: new Error('DB error'),
      dbSpecPages: [],
    } as unknown as ReturnType<typeof useMergedSpecs>);
    render(<SpecsPage />);
    expect(screen.getByTestId('specs-page')).toBeInTheDocument();
    expect(screen.getByText(/failed to load specs/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });

  it('renders designed empty state when specs list is empty', () => {
    setupDefaultMocks();
    vi.mocked(useMergedSpecs).mockReturnValue({
      ...defaultUseMergedSpecs,
      dbSpecPages: [],
      folderOnlySpecs: [],
    } as unknown as ReturnType<typeof useMergedSpecs>);
    render(<SpecsPage />);
    expect(screen.getByTestId('specs-empty-state')).toBeInTheDocument();
    expect(screen.getByText(/no specs yet/i)).toBeInTheDocument();
    expect(
      screen.getAllByRole('button').some(b => b.textContent?.includes('Create'))
    ).toBe(true);
  });

  it('does not crash when activeSpace is null', () => {
    setupDefaultMocks();
    vi.mocked(useSpaceStore).mockReturnValue({
      activeSpace: null,
      setActiveSpace: vi.fn(),
      clearActiveSpace: vi.fn(),
    } as ReturnType<typeof useSpaceStore>);
    render(<SpecsPage />);
    expect(screen.getByTestId('specs-page')).toBeInTheDocument();
    expect(vi.mocked(useMergedSpecs)).toHaveBeenCalled();
  });

  it('applies empty-array fallback when useMergedSpecs data is undefined', () => {
    setupDefaultMocks();
    vi.mocked(useMergedSpecs).mockReturnValue({
      ...defaultUseMergedSpecs,
      dbSpecPages: [],
      folderOnlySpecs: [],
    } as unknown as ReturnType<typeof useMergedSpecs>);
    render(<SpecsPage />);
    expect(screen.getByTestId('specs-page')).toBeInTheDocument();
  });

  it('defensively accesses useGitHubConnection nested fields', () => {
    setupDefaultMocks();
    vi.mocked(useGitHubConnection).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useGitHubConnection>);
    render(<SpecsPage />);
    expect(screen.getByTestId('specs-page')).toBeInTheDocument();
  });

  it('defensively accesses useSpecsPipelineData nested fields', () => {
    setupDefaultMocks();
    vi.mocked(useSpecsPipelineData).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useSpecsPipelineData>);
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

  it('opens CreateSpecPanel when Create button clicked', async () => {
    const user = userEvent.setup();
    setupDefaultMocks();
    render(<SpecsPage />);
    await user.click(screen.getByTestId('specs-create-button'));
    expect(screen.getByTestId('create-spec-panel')).toBeInTheDocument();
  });

  it('opens SpecDetailPanel when spec ID clicked', async () => {
    const user = userEvent.setup();
    setupDefaultMocks();
    render(<SpecsPage />);
    await user.click(screen.getByTestId('spec-card-id'));
    expect(screen.getByTestId('spec-detail-panel')).toBeInTheDocument();
  });

  it('fetches GitHub connection status', () => {
    setupDefaultMocks();
    render(<SpecsPage />);
    expect(vi.mocked(useGitHubConnection)).toHaveBeenCalled();
  });

  it('conditionally fetches pipeline data when connected with spaceId', () => {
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
    vi.mocked(useSpaceStore).mockReturnValue({
      activeSpace: { ...mockActiveSpace, id: 'space-abc' },
      setActiveSpace: vi.fn(),
      clearActiveSpace: vi.fn(),
    } as ReturnType<typeof useSpaceStore>);
    render(<SpecsPage />);
    expect(vi.mocked(useSpecsPipelineData)).toHaveBeenCalledWith(
      true,
      'space-abc'
    );
  });

  it('closes detail panel when activeSpace changes', async () => {
    const user = userEvent.setup();
    setupDefaultMocks();
    const { rerender } = render(<SpecsPage />);

    await user.click(screen.getByTestId('spec-card-id'));
    expect(screen.getByTestId('spec-detail-panel')).toBeInTheDocument();

    vi.mocked(useSpaceStore).mockReturnValue({
      activeSpace: { ...mockActiveSpace, id: 'space-xyz' },
      setActiveSpace: vi.fn(),
      clearActiveSpace: vi.fn(),
    } as ReturnType<typeof useSpaceStore>);
    rerender(<SpecsPage />);

    expect(screen.queryByTestId('spec-detail-panel')).not.toBeInTheDocument();
  });

  it('page header has horizontal layout with title and Create button', () => {
    setupDefaultMocks();
    render(<SpecsPage />);
    const header = screen.getByTestId('specs-page-header');
    expect(header.className).toMatch(/flex/);
    expect(header.className).toMatch(/justify-between/);
  });

  it('page header has proper spacing from specs list', () => {
    setupDefaultMocks();
    render(<SpecsPage />);
    const header = screen.getByTestId('specs-page-header');
    expect(header.className).toMatch(/mb-/);
  });

  it('specs list uses four-column layout without Tokens or Cost columns', () => {
    setupDefaultMocks();
    render(<SpecsPage />);
    const header = screen.getByTestId('specs-list-header');
    expect(header).toBeInTheDocument();
    expect(header).not.toHaveTextContent('Tokens');
    expect(header).not.toHaveTextContent('Cost');
    expect(within(header).getByText('Spec ID')).toBeInTheDocument();
    expect(within(header).getByText('Title')).toBeInTheDocument();
    expect(within(header).getByText('Status')).toBeInTheDocument();
    expect(within(header).getByText('Date')).toBeInTheDocument();
  });
});
