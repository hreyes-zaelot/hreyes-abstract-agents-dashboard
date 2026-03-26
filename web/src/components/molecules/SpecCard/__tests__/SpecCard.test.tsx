import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { MergedSpecListItem } from '@/api/specs';
import { SpecCard } from '../SpecCard';

const mockDbSpec: MergedSpecListItem = {
  id: 'abc12345-0000-0000-0000-000000000000',
  title: 'Auth Flow',
  pipeline_status: 'backlog',
  created_at: '2026-03-20T10:30:00Z',
  owner_id: 'owner-001',
  source: 'db',
};

const mockFolderSpec: MergedSpecListItem = {
  id: 'folder123-0000-0000-0000-000000000000',
  title: 'Folder Spec',
  pipeline_status: 'backlog',
  created_at: null,
  owner_id: null,
  source: 'folder-only',
};

describe('SpecCard', () => {
  it('DB spec renders all four columns with values', () => {
    render(<SpecCard spec={mockDbSpec} onIdClick={vi.fn()} />);
    expect(screen.getByTestId('spec-card-id')).toBeInTheDocument();
    expect(screen.getByTestId('spec-card-title')).toBeInTheDocument();
    expect(screen.getByTestId('chip')).toBeInTheDocument();
    expect(screen.getByTestId('spec-card-date')).toBeInTheDocument();
  });

  it('No Tokens or Cost columns are rendered', () => {
    render(<SpecCard spec={mockDbSpec} onIdClick={vi.fn()} />);
    expect(screen.queryByTestId('spec-card-tokens')).not.toBeInTheDocument();
    expect(screen.queryByTestId('spec-card-cost')).not.toBeInTheDocument();
  });

  it('Grid template has four columns', () => {
    render(<SpecCard spec={mockDbSpec} onIdClick={vi.fn()} />);
    const card = screen.getByTestId('spec-card');
    const gridCols = card.style.gridTemplateColumns;
    // Should have 4 column segments: 80px 1fr 120px 120px
    expect(gridCols).toBe('80px 1fr 120px 120px');
  });

  it('folder-only spec renders em-dash for date', () => {
    render(<SpecCard spec={mockFolderSpec} onIdClick={vi.fn()} />);
    expect(screen.getByTestId('spec-card-date').textContent).toBe('\u2014');
  });

  it('folder-only spec ID is not clickable', async () => {
    const user = userEvent.setup();
    const onIdClick = vi.fn();
    render(<SpecCard spec={mockFolderSpec} onIdClick={onIdClick} />);
    await user.click(screen.getByTestId('spec-card-id'));
    expect(onIdClick).not.toHaveBeenCalled();
  });

  it('DB spec ID click calls onIdClick', async () => {
    const user = userEvent.setup();
    const onIdClick = vi.fn();
    render(<SpecCard spec={mockDbSpec} onIdClick={onIdClick} />);
    await user.click(screen.getByTestId('spec-card-id'));
    expect(onIdClick).toHaveBeenCalledWith(mockDbSpec.id);
  });

  it('Card body has no click handler', () => {
    render(<SpecCard spec={mockDbSpec} onIdClick={vi.fn()} />);
    const card = screen.getByTestId('spec-card');
    expect(card.getAttribute('role')).toBeNull();
    expect(card.getAttribute('tabIndex')).toBeNull();
  });

  it('Pipeline status chip shows "Done" when pipeline_status is "done"', () => {
    render(
      <SpecCard
        spec={{ ...mockDbSpec, pipeline_status: 'done' }}
        onIdClick={vi.fn()}
      />
    );
    expect(screen.getByText('Done')).toBeInTheDocument();
  });

  it('Pipeline status chip shows "Backlog" when pipeline_status is "backlog"', () => {
    render(<SpecCard spec={mockDbSpec} onIdClick={vi.fn()} />);
    expect(screen.getByText('Backlog')).toBeInTheDocument();
  });

  it('Title is truncated with ellipsis', () => {
    render(<SpecCard spec={mockDbSpec} onIdClick={vi.fn()} />);
    const titleEl = screen.getByTestId('spec-card-title');
    expect(titleEl.getAttribute('style') ?? '').toContain('ellipsis');
  });

  it('Formats creation date as readable string for DB spec', () => {
    render(<SpecCard spec={mockDbSpec} onIdClick={vi.fn()} />);
    const dateText = screen.getByTestId('spec-card-date').textContent ?? '';
    expect(dateText).toMatch(/Mar/);
    expect(dateText).toMatch(/2026/);
  });

  it('Folder-only spec card has data-source attribute', () => {
    render(<SpecCard spec={mockFolderSpec} onIdClick={vi.fn()} />);
    const card = screen.getByTestId('spec-card');
    expect(card.getAttribute('data-source')).toBe('folder-only');
  });

  it('Renders without crashing when spec has null pipeline_status', () => {
    const spec = {
      ...mockDbSpec,
      pipeline_status: null,
    } as unknown as MergedSpecListItem;
    render(<SpecCard spec={spec} onIdClick={vi.fn()} />);
    expect(screen.getByText('Backlog')).toBeInTheDocument();
  });

  it('Renders without crashing when spec has null optional fields', () => {
    const spec = {
      ...mockDbSpec,
      title: null,
      created_at: null,
    } as unknown as MergedSpecListItem;
    render(<SpecCard spec={spec} onIdClick={vi.fn()} />);
    expect(screen.getByTestId('spec-card')).toBeInTheDocument();
    expect(screen.getByTestId('spec-card-date').textContent).toBe('\u2014');
  });

  it('Card row has smooth hover transition', () => {
    render(<SpecCard spec={mockDbSpec} onIdClick={vi.fn()} />);
    const card = screen.getByTestId('spec-card');
    expect(card.className).toContain('transition-colors');
    expect(card.className).toContain('duration-fast');
  });

  it('DB spec ID shows interactive affordance', () => {
    render(<SpecCard spec={mockDbSpec} onIdClick={vi.fn()} />);
    const idEl = screen.getByTestId('spec-card-id');
    const style = idEl.getAttribute('style') ?? '';
    expect(style).toContain('primary');
    expect(style).toContain('pointer');
  });

  it('Spec ID uses monospace font styling', () => {
    render(<SpecCard spec={mockDbSpec} onIdClick={vi.fn()} />);
    const idEl = screen.getByTestId('spec-card-id');
    const style = idEl.getAttribute('style') ?? '';
    expect(style).toContain('monospace');
  });
});
