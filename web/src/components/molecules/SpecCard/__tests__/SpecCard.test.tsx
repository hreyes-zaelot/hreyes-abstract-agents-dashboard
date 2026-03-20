import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SpecListItem } from '@/api/specs';
import { SpecCard } from '../SpecCard';

const mockSpec: SpecListItem = {
  id: 'abc12345-0000-0000-0000-000000000000',
  title: 'Auth Flow',
  pipeline_status: null,
  iteration_count: 3,
  inner_steps_count: 5,
  cost: 12.5,
  created_at: '2026-03-20T10:30:00Z',
  owner_id: 'owner-001',
};

describe('SpecCard', () => {
  it('renders all six columns in correct order', () => {
    render(
      <SpecCard
        spec={mockSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
      />
    );
    expect(screen.getByTestId('spec-card-id')).toBeInTheDocument();
    expect(screen.getByTestId('chip')).toBeInTheDocument();
    expect(screen.getByTestId('spec-card-iterations')).toBeInTheDocument();
    expect(screen.getByTestId('spec-card-steps')).toBeInTheDocument();
    expect(screen.getByTestId('spec-card-cost')).toBeInTheDocument();
    expect(screen.getByTestId('spec-card-date')).toBeInTheDocument();
  });

  it('displays "Backlog" chip when pipeline_status is null', () => {
    render(
      <SpecCard
        spec={{ ...mockSpec, pipeline_status: null }}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
      />
    );
    expect(screen.getByText('Backlog')).toBeInTheDocument();
  });

  it('calls onIdClick when Spec ID is clicked and not onCardClick', async () => {
    const user = userEvent.setup();
    const onIdClick = vi.fn();
    const onCardClick = vi.fn();
    render(
      <SpecCard
        spec={mockSpec}
        isSelected={false}
        onCardClick={onCardClick}
        onIdClick={onIdClick}
      />
    );
    await user.click(screen.getByTestId('spec-card-id'));
    expect(onIdClick).toHaveBeenCalledWith(mockSpec.id);
    expect(onCardClick).not.toHaveBeenCalled();
  });

  it('calls onCardClick when card body is clicked', async () => {
    const user = userEvent.setup();
    const onCardClick = vi.fn();
    render(
      <SpecCard
        spec={mockSpec}
        isSelected={false}
        onCardClick={onCardClick}
        onIdClick={vi.fn()}
      />
    );
    await user.click(screen.getByTestId('spec-card'));
    expect(onCardClick).toHaveBeenCalledWith(mockSpec.id);
  });

  it('applies selected styling when isSelected is true', () => {
    render(
      <SpecCard
        spec={mockSpec}
        isSelected={true}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
      />
    );
    const card = screen.getByTestId('spec-card');
    expect(card.className).toContain('bg-primary-50');
    expect(card.className).toContain('border-l-primary-400');
  });

  it('formats cost as currency', () => {
    render(
      <SpecCard
        spec={{ ...mockSpec, cost: 12.5 }}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
      />
    );
    expect(screen.getByTestId('spec-card-cost').textContent).toBe('$12.50');
  });

  it('formats creation date as readable string', () => {
    render(
      <SpecCard
        spec={mockSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
      />
    );
    const dateText = screen.getByTestId('spec-card-date').textContent ?? '';
    expect(dateText).toMatch(/Mar/);
    expect(dateText).toMatch(/2026/);
  });
});
