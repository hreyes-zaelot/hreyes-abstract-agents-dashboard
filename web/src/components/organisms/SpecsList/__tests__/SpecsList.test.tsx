import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { SpecListItem } from '@/api/specs';
import { SpecsList } from '../SpecsList';

const mockSpec1: SpecListItem = {
  id: 'spec-001',
  title: 'First Spec',
  pipeline_status: null,
  iteration_count: 1,
  inner_steps_count: 2,
  cost: 5.0,
  created_at: '2026-03-20T10:00:00Z',
  owner_id: 'owner-001',
};

const mockSpec2: SpecListItem = {
  id: 'spec-002',
  title: 'Second Spec',
  pipeline_status: 'done',
  iteration_count: 2,
  inner_steps_count: 4,
  cost: 10.0,
  created_at: '2026-03-21T10:00:00Z',
  owner_id: 'owner-001',
};

const defaultProps = {
  selectedSpecId: null,
  onCardClick: vi.fn(),
  onIdClick: vi.fn(),
  hasNextPage: false,
  isFetchingNextPage: false,
  fetchNextPage: vi.fn(),
};

// Mock IntersectionObserver for test environment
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
  it('renders a SpecCard for each spec', () => {
    render(<SpecsList {...defaultProps} specs={[[mockSpec1, mockSpec2]]} />);
    expect(screen.getAllByTestId('spec-card')).toHaveLength(2);
  });

  it('passes selectedSpecId to the correct card', () => {
    render(
      <SpecsList
        {...defaultProps}
        specs={[[mockSpec1, mockSpec2]]}
        selectedSpecId={mockSpec1.id}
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
        specs={[[mockSpec1]]}
        onIdClick={onIdClick}
      />
    );
    await user.click(screen.getByTestId('spec-card-id'));
    expect(onIdClick).toHaveBeenCalledWith(mockSpec1.id);
  });

  it('calls onCardClick when a card is clicked', async () => {
    const user = userEvent.setup();
    const onCardClick = vi.fn();
    render(
      <SpecsList
        {...defaultProps}
        specs={[[mockSpec1]]}
        onCardClick={onCardClick}
      />
    );
    await user.click(screen.getByTestId('spec-card'));
    expect(onCardClick).toHaveBeenCalledWith(mockSpec1.id);
  });

  it('renders loading indicator when isFetchingNextPage is true', () => {
    render(
      <SpecsList
        {...defaultProps}
        specs={[[mockSpec1]]}
        isFetchingNextPage={true}
      />
    );
    expect(screen.getByTestId('specs-list-loading')).toBeInTheDocument();
  });

  it('shows empty state when no specs exist', () => {
    render(<SpecsList {...defaultProps} specs={[[]]} />);
    expect(screen.getByTestId('specs-list-empty')).toBeInTheDocument();
  });
});
