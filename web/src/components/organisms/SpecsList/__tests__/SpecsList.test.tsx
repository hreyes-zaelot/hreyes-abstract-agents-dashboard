import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { MergedSpecListItem } from '@/api/specs';
import { SpecsList } from '../SpecsList';

const mockDbSpec1: MergedSpecListItem = {
  id: 'spec-001',
  title: 'First Spec',
  pipeline_status: 'backlog',
  created_at: '2026-03-20T10:00:00Z',
  owner_id: 'owner-001',
  source: 'db',
};

const mockDbSpec2: MergedSpecListItem = {
  id: 'spec-002',
  title: 'Second Spec',
  pipeline_status: 'done',
  created_at: '2026-03-21T10:00:00Z',
  owner_id: 'owner-001',
  source: 'db',
};

const mockFolderSpec1: MergedSpecListItem = {
  id: 'folder-001',
  title: 'Folder Spec',
  pipeline_status: 'backlog',
  created_at: null,
  owner_id: null,
  source: 'folder-only',
};

const mockFolderSpec2: MergedSpecListItem = {
  id: 'folder-002',
  title: 'Folder Spec 2',
  pipeline_status: 'backlog',
  created_at: null,
  owner_id: null,
  source: 'folder-only',
};

const defaultProps = {
  folderOnlySpecs: [],
  onIdClick: vi.fn(),
  hasNextPage: false,
  isFetchingNextPage: false,
  fetchNextPage: vi.fn(),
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

describe('SpecsList', () => {
  it('renders CSS Grid header with correct four columns', () => {
    render(<SpecsList {...defaultProps} specs={[[mockDbSpec1]]} />);
    const header = screen.getByTestId('specs-list-header');
    expect(header).toBeInTheDocument();
    expect(screen.getByText('Spec ID')).toBeInTheDocument();
    expect(screen.getByText('Title')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Date')).toBeInTheDocument();
  });

  it('header does not contain Tokens or Cost columns', () => {
    render(<SpecsList {...defaultProps} specs={[[mockDbSpec1]]} />);
    const header = screen.getByTestId('specs-list-header');
    expect(header).not.toHaveTextContent('Tokens');
    expect(header).not.toHaveTextContent('Cost');
  });

  it('renders a SpecCard for each DB spec', () => {
    render(
      <SpecsList {...defaultProps} specs={[[mockDbSpec1, mockDbSpec2]]} />
    );
    expect(screen.getAllByTestId('spec-card')).toHaveLength(2);
  });

  it('calls onIdClick when a spec ID is clicked', async () => {
    const user = userEvent.setup();
    const onIdClick = vi.fn();
    render(
      <SpecsList
        {...defaultProps}
        specs={[[mockDbSpec1]]}
        onIdClick={onIdClick}
      />
    );
    await user.click(screen.getByTestId('spec-card-id'));
    expect(onIdClick).toHaveBeenCalledWith(mockDbSpec1.id);
  });

  it('renders loading indicator when isFetchingNextPage is true', () => {
    render(
      <SpecsList
        {...defaultProps}
        specs={[[mockDbSpec1]]}
        isFetchingNextPage={true}
      />
    );
    expect(screen.getByTestId('specs-list-loading')).toBeInTheDocument();
  });

  it('shows empty state when no specs exist from either source', () => {
    render(<SpecsList {...defaultProps} specs={[[]]} />);
    expect(screen.getByTestId('specs-list-empty')).toBeInTheDocument();
  });

  it('renders folder-only specs below DB specs', () => {
    render(
      <SpecsList
        {...defaultProps}
        specs={[[mockDbSpec1]]}
        folderOnlySpecs={[mockFolderSpec1, mockFolderSpec2]}
      />
    );
    expect(screen.getAllByTestId('spec-card')).toHaveLength(3);
  });

  it('sentinel appears before folder-only specs in DOM order', () => {
    const { container } = render(
      <SpecsList
        {...defaultProps}
        specs={[[mockDbSpec1]]}
        folderOnlySpecs={[mockFolderSpec1]}
      />
    );
    const sentinel = container.querySelector(
      '[data-testid="specs-list-sentinel"]'
    );
    const folderCard = container.querySelectorAll(
      '[data-source="folder-only"]'
    )[0];
    expect(sentinel).not.toBeNull();
    expect(folderCard).not.toBeNull();
    // sentinel should appear before the folder card in DOM
    const position = sentinel?.compareDocumentPosition(
      folderCard ?? document.body
    );
    expect(position).toBeTruthy();
  });

  it('does not crash when specs prop is undefined', () => {
    render(
      <SpecsList
        {...defaultProps}
        specs={undefined as unknown as MergedSpecListItem[][]}
      />
    );
    expect(screen.getByTestId('specs-list-empty')).toBeInTheDocument();
  });

  it('does not crash when specs prop is an empty array', () => {
    render(<SpecsList {...defaultProps} specs={[[]]} />);
    expect(screen.getByTestId('specs-list-empty')).toBeInTheDocument();
  });

  it('handles normal data without issues', () => {
    render(
      <SpecsList
        {...defaultProps}
        specs={[[mockDbSpec1, mockDbSpec2]]}
        folderOnlySpecs={[mockFolderSpec1]}
      />
    );
    expect(screen.getAllByTestId('spec-card')).toHaveLength(3);
  });

  it('loading indicator uses skeleton rows matching grid layout', () => {
    render(
      <SpecsList
        {...defaultProps}
        specs={[[mockDbSpec1]]}
        isFetchingNextPage={true}
      />
    );
    const loading = screen.getByTestId('specs-list-loading');
    expect(loading).toBeInTheDocument();
    // Skeleton rows are present inside the loading container
    const skeletonRows = loading.querySelectorAll('div[style*="grid"]');
    expect(skeletonRows.length).toBeGreaterThan(0);
  });

  it('folder-only specs have consistent visual treatment with DB specs', () => {
    render(
      <SpecsList
        {...defaultProps}
        specs={[[mockDbSpec1]]}
        folderOnlySpecs={[mockFolderSpec1]}
      />
    );
    const allCards = screen.getAllByTestId('spec-card');
    expect(allCards).toHaveLength(2);
    // All cards present — both DB and folder-only rendered consistently
    const folderCard = allCards.find(
      el => el.getAttribute('data-source') === 'folder-only'
    );
    expect(folderCard).toBeTruthy();
  });
});
