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
  cost: 12.5,
  created_at: '2026-03-20T10:30:00Z',
  owner_id: 'owner-001',
  source: 'db',
};

const mockFolderSpec: MergedSpecListItem = {
  id: 'folder123-0000-0000-0000-000000000000',
  title: 'Folder Spec',
  pipeline_status: 'backlog',
  cost: null,
  created_at: null,
  owner_id: null,
  source: 'folder-only',
};

describe('SpecCard', () => {
  it('DB spec renders all six columns with values', () => {
    const pipelineData: PipelineListData = {
      step: 'final_report',
      status: 'SUCCESS',
      iteration: 1,
      total_tokens: 6559721,
      total_cost_usd: 4.69,
    };
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
        pipelineData={pipelineData}
      />
    );
    expect(screen.getByTestId('spec-card-id')).toBeInTheDocument();
    expect(screen.getByTestId('chip')).toBeInTheDocument();
    expect(screen.getByTestId('spec-card-tokens')).toBeInTheDocument();
    expect(screen.getByTestId('spec-card-cost')).toHaveTextContent('$4.69');
    expect(screen.getByTestId('spec-card-date')).toBeInTheDocument();
  });

  it('folder-only spec renders em-dash for cost and date', () => {
    render(
      <SpecCard
        spec={mockFolderSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
      />
    );
    expect(screen.getByTestId('spec-card-tokens').textContent).toBe('—');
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
    expect(card.getAttribute('style')).toContain('--color-primary-50');
    expect(card.getAttribute('style')).toContain('--color-primary-400');
  });

  it('formats cost as currency', () => {
    const pipelineData: PipelineListData = {
      step: 'final_report',
      status: 'SUCCESS',
      iteration: 1,
      total_tokens: 100,
      total_cost_usd: 12.5,
    };
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
        pipelineData={pipelineData}
      />
    );
    expect(screen.getByTestId('spec-card-cost').textContent).toBe('$12.50');
  });

  it('formats tokens compactly — millions', () => {
    const pipelineData: PipelineListData = {
      step: 'final_report',
      status: 'SUCCESS',
      iteration: 1,
      total_tokens: 6559721,
      total_cost_usd: 4.69,
    };
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
        pipelineData={pipelineData}
      />
    );
    expect(screen.getByTestId('spec-card-tokens').textContent).toBe('6.6M');
  });

  it('formats tokens compactly — thousands', () => {
    const pipelineData: PipelineListData = {
      step: 'plan',
      status: 'SUCCESS',
      iteration: 1,
      total_tokens: 494199,
      total_cost_usd: 0.5,
    };
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
        pipelineData={pipelineData}
      />
    );
    expect(screen.getByTestId('spec-card-tokens').textContent).toBe('494K');
  });

  it('shows "Pending" when pipelineData has null total_tokens', () => {
    const pipelineData: PipelineListData = {
      step: 'plan',
      status: 'RUNNING',
      iteration: 1,
      total_tokens: null,
      total_cost_usd: null,
    };
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
        pipelineData={pipelineData}
      />
    );
    const tokensCell = screen.getByTestId('spec-card-tokens');
    const costCell = screen.getByTestId('spec-card-cost');
    expect(tokensCell.textContent).toBe('Pending');
    expect(costCell.textContent).toBe('Pending');
  });

  it('shows em-dash when pipelineData is undefined', () => {
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
        pipelineData={undefined}
      />
    );
    expect(screen.getByTestId('spec-card-tokens').textContent).toBe('—');
    expect(screen.getByTestId('spec-card-cost').textContent).toBe('—');
  });

  it('title cell has text-overflow ellipsis styling', () => {
    render(
      <SpecCard
        spec={mockDbSpec}
        isSelected={false}
        onCardClick={vi.fn()}
        onIdClick={vi.fn()}
      />
    );
    const titleEl = screen.getByTestId('spec-card-title');
    expect(titleEl.getAttribute('style') ?? '').toContain('ellipsis');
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
});
