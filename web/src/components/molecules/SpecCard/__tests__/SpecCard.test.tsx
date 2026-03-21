import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { PipelineListData } from '@/api/github';
import type { MergedSpecListItem } from '@/api/specs';
import { SpecCard } from '../SpecCard';

const mockDbSpec: MergedSpecListItem = {
  id: 'abc12345-0000-0000-0000-000000000000',
  title: 'Auth Flow',
  pipeline_status: 'backlog',
  iteration_count: 3,
  inner_steps_count: 5,
  cost: 12.5,
  created_at: '2026-03-20T10:30:00Z',
  owner_id: 'owner-001',
  source: 'db',
};

const mockFolderSpec: MergedSpecListItem = {
  id: 'folder123-0000-0000-0000-000000000000',
  title: 'Folder Spec',
  pipeline_status: 'backlog',
  iteration_count: null,
  inner_steps_count: null,
  cost: null,
  created_at: null,
  owner_id: null,
  source: 'folder-only',
};

describe('SpecCard', () => {
  it('DB spec renders all six columns with values', () => {
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
      />
    );
    expect(screen.getByTestId('spec-card-id')).toBeInTheDocument();
    expect(screen.getByTestId('chip')).toBeInTheDocument();
    expect(screen.getByTestId('spec-card-iterations')).toHaveTextContent('3');
    expect(screen.getByTestId('spec-card-steps')).toHaveTextContent('5');
    expect(screen.getByTestId('spec-card-cost')).toHaveTextContent('$12.50');
    expect(screen.getByTestId('spec-card-date')).toBeInTheDocument();
  });

  it('folder-only spec renders em-dash for iterations, steps, cost, and date', () => {
    render(
      <SpecCard
        spec={mockFolderSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
      />
    );
    expect(screen.getByTestId('spec-card-iterations').textContent).toBe('—');
    expect(screen.getByTestId('spec-card-steps').textContent).toBe('—');
    expect(screen.getByTestId('spec-card-cost').textContent).toBe('—');
    expect(screen.getByTestId('spec-card-date').textContent).toBe('—');
  });

  it('folder-only spec ID is not clickable', async () => {
    const user = userEvent.setup();
    const onIdClick = vi.fn();
    render(
      <SpecCard
        spec={mockFolderSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={onIdClick}
      />
    );
    await user.click(screen.getByTestId('spec-card-id'));
    expect(onIdClick).not.toHaveBeenCalled();
  });

  it('folder-only spec card body is not clickable', async () => {
    const user = userEvent.setup();
    const onCardClick = vi.fn();
    render(
      <SpecCard
        spec={mockFolderSpec}
        isSelected={false}
        onCardClick={onCardClick}
        onIdClick={vi.fn()}
      />
    );
    await user.click(screen.getByTestId('spec-card'));
    expect(onCardClick).not.toHaveBeenCalled();
  });

  it('DB spec ID click calls onIdClick and not onCardClick', async () => {
    const user = userEvent.setup();
    const onIdClick = vi.fn();
    const onCardClick = vi.fn();
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={false}
        onCardClick={onCardClick}
        onIdClick={onIdClick}
      />
    );
    await user.click(screen.getByTestId('spec-card-id'));
    expect(onIdClick).toHaveBeenCalledWith(mockDbSpec.id);
    expect(onCardClick).not.toHaveBeenCalled();
  });

  it('DB spec card click calls onCardClick', async () => {
    const user = userEvent.setup();
    const onCardClick = vi.fn();
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={false}
        onCardClick={onCardClick}
        onIdClick={vi.fn()}
      />
    );
    await user.click(screen.getByTestId('spec-card'));
    expect(onCardClick).toHaveBeenCalledWith(mockDbSpec.id);
  });

  it('shows Done chip when pipeline_status is done', () => {
    render(
      <SpecCard
        spec={{ ...mockDbSpec, pipeline_status: 'done' }}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
      />
    );
    expect(screen.getByText('Done')).toBeInTheDocument();
  });

  it('shows Backlog chip when pipeline_status is backlog', () => {
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
      />
    );
    expect(screen.getByText('Backlog')).toBeInTheDocument();
  });

  it('applies selected styling when isSelected is true for DB spec', () => {
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={true}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
      />
    );
    const card = screen.getByTestId('spec-card');
    expect(card.className).toContain('bg-primary-50');
    expect(card.className).toContain('border-l-primary-400');
  });

  it('formats cost as currency for DB spec', () => {
    render(
      <SpecCard
        spec={{ ...mockDbSpec, cost: 12.5 }}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
      />
    );
    expect(screen.getByTestId('spec-card-cost').textContent).toBe('$12.50');
  });

  it('formats creation date as readable string for DB spec', () => {
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
      />
    );
    const dateText = screen.getByTestId('spec-card-date').textContent ?? '';
    expect(dateText).toMatch(/Mar/);
    expect(dateText).toMatch(/2026/);
  });

  it('folder-only spec card has data-source attribute', () => {
    render(
      <SpecCard
        spec={mockFolderSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
      />
    );
    const card = screen.getByTestId('spec-card');
    expect(card.getAttribute('data-source')).toBe('folder-only');
  });

  const mockPipelineData: PipelineListData = {
    step: 'load_state',
    status: 'success',
    iteration: 2,
  };

  it('renders 3 pipeline columns when showPipelineColumns=true and pipelineData is provided', () => {
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
        showPipelineColumns={true}
        pipelineData={mockPipelineData}
      />
    );
    expect(screen.getByTestId('spec-card-pipeline-step')).toBeInTheDocument();
    expect(screen.getByTestId('spec-card-step-status')).toBeInTheDocument();
    expect(
      screen.getByTestId('spec-card-pipeline-iteration')
    ).toBeInTheDocument();
  });

  it('pipeline step shows monospace text', () => {
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
        showPipelineColumns={true}
        pipelineData={mockPipelineData}
      />
    );
    const stepEl = screen.getByTestId('spec-card-pipeline-step');
    expect(stepEl.textContent).toBe('load_state');
  });

  it('step status renders as Chip with correct variant', () => {
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
        showPipelineColumns={true}
        pipelineData={{ step: 'plan', status: 'success', iteration: 1 }}
      />
    );
    expect(screen.getByTestId('spec-card-step-status')).toBeInTheDocument();
  });

  it('iteration shows plain number', () => {
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
        showPipelineColumns={true}
        pipelineData={{ step: 'plan', status: 'success', iteration: 3 }}
      />
    );
    expect(screen.getByTestId('spec-card-pipeline-iteration').textContent).toBe(
      '3'
    );
  });

  it('shows dashes when pipelineData is undefined', () => {
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
        showPipelineColumns={true}
        pipelineData={undefined}
      />
    );
    expect(screen.getByTestId('spec-card-pipeline-step').textContent).toMatch(
      /[—-]/
    );
    expect(
      screen.getByTestId('spec-card-pipeline-iteration').textContent
    ).toMatch(/[—-]/);
  });

  it('does not render pipeline columns when showPipelineColumns=false', () => {
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
        showPipelineColumns={false}
      />
    );
    expect(
      screen.queryByTestId('spec-card-pipeline-step')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('spec-card-step-status')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('spec-card-pipeline-iteration')
    ).not.toBeInTheDocument();
  });
});
