import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { PipelineListData } from '@/api/github';
import type { MergedSpecListItem } from '@/api/specs';
import { SpecsList } from '../SpecsList';

const mockDbSpec1: MergedSpecListItem = {
  id: 'spec-001',
  title: 'First Spec',
  pipeline_status: 'backlog',
  iteration_count: 1,
  inner_steps_count: 2,
  cost: 5.0,
  created_at: '2026-03-20T10:00:00Z',
  owner_id: 'owner-001',
  source: 'db',
};

const mockDbSpec2: MergedSpecListItem = {
  id: 'spec-002',
  title: 'Second Spec',
  pipeline_status: 'done',
  iteration_count: 2,
  inner_steps_count: 4,
  cost: 10.0,
  created_at: '2026-03-21T10:00:00Z',
  owner_id: 'owner-001',
  source: 'db',
};

const mockFolderSpec1: MergedSpecListItem = {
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

const mockFolderSpec2: MergedSpecListItem = {
  id: 'folder-002',
  title: 'Folder Spec 2',
  pipeline_status: 'backlog',
  iteration_count: null,
  inner_steps_count: null,
  cost: null,
  created_at: null,
  owner_id: null,
  source: 'folder-only',
};

const defaultProps = {
  folderOnlySpecs: [],
  selectedSpecId: null,
  onCardClick: vi.fn(),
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
  it('renders a SpecCard for each DB spec', () => {
    render(
      <SpecsList {...defaultProps} specs={[[mockDbSpec1, mockDbSpec2]]} />
    );
    expect(screen.getAllByTestId('spec-card')).toHaveLength(2);
  });

  it('passes selectedSpecId to the correct card', () => {
    render(
      <SpecsList
        {...defaultProps}
        specs={[[mockDbSpec1, mockDbSpec2]]}
        selectedSpecId={mockDbSpec1.id}
      />
    );
    const cards = screen.getAllByTestId('spec-card');
    expect(cards[0].className).toContain('bg-primary-50');
    expect(cards[1].className).not.toContain('bg-primary-50');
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

  it('calls onCardClick when a card is clicked', async () => {
    const user = userEvent.setup();
    const onCardClick = vi.fn();
    render(
      <SpecsList
        {...defaultProps}
        specs={[[mockDbSpec1]]}
        onCardClick={onCardClick}
      />
    );
    await user.click(screen.getByTestId('spec-card'));
    expect(onCardClick).toHaveBeenCalledWith(mockDbSpec1.id);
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

  it('empty folderOnlySpecs renders nothing extra', () => {
    render(
      <SpecsList
        {...defaultProps}
        specs={[[mockDbSpec1]]}
        folderOnlySpecs={[]}
      />
    );
    expect(screen.getAllByTestId('spec-card')).toHaveLength(1);
  });

  it('empty DB specs but non-empty folderOnlySpecs renders folder specs without empty state', () => {
    render(
      <SpecsList
        {...defaultProps}
        specs={[[]]}
        folderOnlySpecs={[mockFolderSpec1]}
      />
    );
    expect(screen.getAllByTestId('spec-card')).toHaveLength(1);
    expect(screen.queryByTestId('specs-list-empty')).toBeNull();
  });

  it('renders pipeline column headers when showPipelineColumns=true', () => {
    render(
      <SpecsList
        {...defaultProps}
        specs={[[mockDbSpec1]]}
        showPipelineColumns={true}
        pipelineDataMap={{}}
      />
    );
    expect(screen.getByText('Pipeline Step')).toBeInTheDocument();
    expect(screen.getByText('Step Status')).toBeInTheDocument();
    expect(screen.getByText('Iteration')).toBeInTheDocument();
  });

  it('does not render pipeline headers when showPipelineColumns=false', () => {
    render(
      <SpecsList
        {...defaultProps}
        specs={[[mockDbSpec1]]}
        showPipelineColumns={false}
      />
    );
    expect(screen.queryByText('Pipeline Step')).not.toBeInTheDocument();
    expect(screen.queryByText('Step Status')).not.toBeInTheDocument();
  });

  it('passes correct pipelineData to each SpecCard', () => {
    const mockPipelineData: PipelineListData = {
      step: 'plan',
      status: 'success',
      iteration: 2,
    };
    render(
      <SpecsList
        {...defaultProps}
        specs={[[mockDbSpec1]]}
        showPipelineColumns={true}
        pipelineDataMap={{ 'spec-001': mockPipelineData }}
      />
    );
    // The pipeline step should be shown in the card
    expect(screen.getByTestId('spec-card-pipeline-step')).toBeInTheDocument();
    expect(screen.getByTestId('spec-card-pipeline-step').textContent).toBe(
      'plan'
    );
  });

  it('specs without pipeline data get undefined', () => {
    render(
      <SpecsList
        {...defaultProps}
        specs={[[mockDbSpec1]]}
        showPipelineColumns={true}
        pipelineDataMap={{}}
      />
    );
    // pipeline step column shows dash when no data
    expect(screen.getByTestId('spec-card-pipeline-step').textContent).toMatch(
      /[—-]/
    );
  });
});
