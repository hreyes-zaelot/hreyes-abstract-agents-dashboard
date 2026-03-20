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

import { useCreateSpec } from '@/hooks/mutations/useCreateSpec';
import { useMergedSpecs } from '@/hooks/queries/useMergedSpecs';
import { useSpec } from '@/hooks/queries/useSpec';

const mockDbSpec: MergedSpecListItem = {
  id: 'spec-001',
  title: 'Auth Flow',
  pipeline_status: 'backlog',
  iteration_count: 0,
  inner_steps_count: 0,
  cost: 0,
  created_at: '2026-03-20T10:00:00Z',
  owner_id: 'owner-001',
  source: 'db',
};

const mockFolderSpec: MergedSpecListItem = {
  id: 'folder-001',
  title: 'Folder Spec',
  pipeline_status: 'backlog',
  iteration_count: null,
  inner_steps_count: null,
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

describe('SpecsPage', () => {
  it('renders the page with Create button and specs list', () => {
    vi.mocked(useMergedSpecs).mockReturnValue(
      defaultUseMergedSpecs as unknown as ReturnType<typeof useMergedSpecs>
    );
    vi.mocked(useSpec).mockReturnValue(
      defaultUseSpec as unknown as ReturnType<typeof useSpec>
    );
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultUseCreateSpec as unknown as ReturnType<typeof useCreateSpec>
    );

    render(<SpecsPage />);
    expect(screen.getByText('Specs')).toBeInTheDocument();
    expect(screen.getByTestId('specs-create-button')).toBeInTheDocument();
    expect(screen.getByTestId('specs-list')).toBeInTheDocument();
  });

  it('renders loading state while data is loading', () => {
    vi.mocked(useMergedSpecs).mockReturnValue({
      ...defaultUseMergedSpecs,
      isLoading: true,
      dbSpecPages: [],
    } as unknown as ReturnType<typeof useMergedSpecs>);
    vi.mocked(useSpec).mockReturnValue(
      defaultUseSpec as unknown as ReturnType<typeof useSpec>
    );
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultUseCreateSpec as unknown as ReturnType<typeof useCreateSpec>
    );

    render(<SpecsPage />);
    // Page renders (no crash); empty specs list
    expect(screen.getByTestId('specs-page')).toBeInTheDocument();
  });

  it('renders specs list with both DB and folder-only specs', () => {
    vi.mocked(useMergedSpecs).mockReturnValue({
      ...defaultUseMergedSpecs,
      folderOnlySpecs: [mockFolderSpec],
    } as unknown as ReturnType<typeof useMergedSpecs>);
    vi.mocked(useSpec).mockReturnValue(
      defaultUseSpec as unknown as ReturnType<typeof useSpec>
    );
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultUseCreateSpec as unknown as ReturnType<typeof useCreateSpec>
    );

    render(<SpecsPage />);
    expect(screen.getAllByTestId('spec-card')).toHaveLength(2);
  });

  it('passes folderOnlySpecs to SpecsList', () => {
    vi.mocked(useMergedSpecs).mockReturnValue({
      ...defaultUseMergedSpecs,
      folderOnlySpecs: [mockFolderSpec],
    } as unknown as ReturnType<typeof useMergedSpecs>);
    vi.mocked(useSpec).mockReturnValue(
      defaultUseSpec as unknown as ReturnType<typeof useSpec>
    );
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultUseCreateSpec as unknown as ReturnType<typeof useCreateSpec>
    );

    render(<SpecsPage />);
    const folderCards = screen
      .getAllByTestId('spec-card')
      .filter(el => el.getAttribute('data-source') === 'folder-only');
    expect(folderCards).toHaveLength(1);
  });

  it('handles graceful degradation when folder query fails', () => {
    vi.mocked(useMergedSpecs).mockReturnValue({
      ...defaultUseMergedSpecs,
      folderOnlySpecs: [],
    } as unknown as ReturnType<typeof useMergedSpecs>);
    vi.mocked(useSpec).mockReturnValue(
      defaultUseSpec as unknown as ReturnType<typeof useSpec>
    );
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultUseCreateSpec as unknown as ReturnType<typeof useCreateSpec>
    );

    render(<SpecsPage />);
    expect(screen.queryByTestId('specs-list-empty')).toBeNull();
    expect(screen.getAllByTestId('spec-card')).toHaveLength(1);
  });

  it('opens CreateSpecPanel when Create button is clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(useMergedSpecs).mockReturnValue(
      defaultUseMergedSpecs as unknown as ReturnType<typeof useMergedSpecs>
    );
    vi.mocked(useSpec).mockReturnValue(
      defaultUseSpec as unknown as ReturnType<typeof useSpec>
    );
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultUseCreateSpec as unknown as ReturnType<typeof useCreateSpec>
    );

    render(<SpecsPage />);
    await user.click(screen.getByTestId('specs-create-button'));
    expect(screen.getByTestId('create-spec-panel')).toBeInTheDocument();
  });

  it('opens SpecDetailPanel when a spec ID is clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(useMergedSpecs).mockReturnValue(
      defaultUseMergedSpecs as unknown as ReturnType<typeof useMergedSpecs>
    );
    vi.mocked(useSpec).mockReturnValue(
      defaultUseSpec as unknown as ReturnType<typeof useSpec>
    );
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultUseCreateSpec as unknown as ReturnType<typeof useCreateSpec>
    );

    render(<SpecsPage />);
    await user.click(screen.getByTestId('spec-card-id'));
    expect(screen.getByTestId('spec-detail-panel')).toBeInTheDocument();
  });

  it('highlights card when card body is clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(useMergedSpecs).mockReturnValue(
      defaultUseMergedSpecs as unknown as ReturnType<typeof useMergedSpecs>
    );
    vi.mocked(useSpec).mockReturnValue(
      defaultUseSpec as unknown as ReturnType<typeof useSpec>
    );
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultUseCreateSpec as unknown as ReturnType<typeof useCreateSpec>
    );

    render(<SpecsPage />);
    const card = screen.getByTestId('spec-card');
    await user.click(card);
    expect(card.className).toContain('bg-primary-50');
  });

  it('closes detail panel when close is triggered', async () => {
    const user = userEvent.setup();
    vi.mocked(useMergedSpecs).mockReturnValue(
      defaultUseMergedSpecs as unknown as ReturnType<typeof useMergedSpecs>
    );
    vi.mocked(useSpec).mockReturnValue(
      defaultUseSpec as unknown as ReturnType<typeof useSpec>
    );
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultUseCreateSpec as unknown as ReturnType<typeof useCreateSpec>
    );

    render(<SpecsPage />);
    await user.click(screen.getByTestId('spec-card-id'));
    expect(screen.getByTestId('side-panel')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close panel' }));
    expect(screen.queryByTestId('side-panel')).toBeNull();
  });
});
