import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { RunListItem } from '@/api/runs';
import { RunCard } from '../RunCard';

const makeRun = (overrides: Partial<RunListItem> = {}): RunListItem => ({
  id: 'run-1',
  name: 'My Run',
  status: 'draft',
  spec_count: 3,
  created_at: '2026-03-01T10:00:00Z',
  started_at: null,
  completed_at: null,
  space_id: 'space-1',
  ...overrides,
});

describe('RunCard', () => {
  it('renders run name and spec count', () => {
    render(
      <RunCard
        run={makeRun()}
        onCardClick={vi.fn()}
        onPlay={vi.fn()}
        isPlayDisabled={false}
      />
    );
    expect(screen.getByTestId('run-card')).toBeInTheDocument();
    expect(screen.getByText('My Run')).toBeInTheDocument();
    expect(screen.getByText(/3 specs/)).toBeInTheDocument();
  });

  it('shows play button for draft status', () => {
    render(
      <RunCard
        run={makeRun({ status: 'draft' })}
        onCardClick={vi.fn()}
        onPlay={vi.fn()}
        isPlayDisabled={false}
      />
    );
    expect(screen.getByTestId('run-card-play-button')).toBeInTheDocument();
  });

  it('shows play button for failed status', () => {
    render(
      <RunCard
        run={makeRun({ status: 'failed' })}
        onCardClick={vi.fn()}
        onPlay={vi.fn()}
        isPlayDisabled={false}
      />
    );
    expect(screen.getByTestId('run-card-play-button')).toBeInTheDocument();
  });

  it('shows active indicator for running status', () => {
    render(
      <RunCard
        run={makeRun({ status: 'running' })}
        onCardClick={vi.fn()}
        onPlay={vi.fn()}
        isPlayDisabled={false}
      />
    );
    expect(screen.getByTestId('run-card-active-indicator')).toBeInTheDocument();
    expect(
      screen.queryByTestId('run-card-play-button')
    ).not.toBeInTheDocument();
  });

  it('does not show play or active indicator for completed', () => {
    render(
      <RunCard
        run={makeRun({ status: 'completed' })}
        onCardClick={vi.fn()}
        onPlay={vi.fn()}
        isPlayDisabled={false}
      />
    );
    expect(
      screen.queryByTestId('run-card-play-button')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('run-card-active-indicator')
    ).not.toBeInTheDocument();
  });

  it('calls onCardClick with run id when card is clicked', async () => {
    const user = userEvent.setup();
    const onCardClick = vi.fn();
    render(
      <RunCard
        run={makeRun()}
        onCardClick={onCardClick}
        onPlay={vi.fn()}
        isPlayDisabled={false}
      />
    );
    await user.click(screen.getByTestId('run-card'));
    expect(onCardClick).toHaveBeenCalledWith('run-1');
  });

  it('calls onPlay with run id when play button is clicked', async () => {
    const user = userEvent.setup();
    const onPlay = vi.fn();
    const onCardClick = vi.fn();
    render(
      <RunCard
        run={makeRun({ status: 'draft' })}
        onCardClick={onCardClick}
        onPlay={onPlay}
        isPlayDisabled={false}
      />
    );
    await user.click(screen.getByTestId('run-card-play-button'));
    expect(onPlay).toHaveBeenCalledWith('run-1');
    expect(onCardClick).not.toHaveBeenCalled();
  });

  it('play button is disabled when isPlayDisabled is true', () => {
    render(
      <RunCard
        run={makeRun({ status: 'draft' })}
        onCardClick={vi.fn()}
        onPlay={vi.fn()}
        isPlayDisabled={true}
        disabledTooltip="Missing config"
      />
    );
    expect(screen.getByTestId('run-card-play-button')).toBeDisabled();
  });

  it('shows "1 spec" singular when spec_count is 1', () => {
    render(
      <RunCard
        run={makeRun({ spec_count: 1 })}
        onCardClick={vi.fn()}
        onPlay={vi.fn()}
        isPlayDisabled={false}
      />
    );
    expect(screen.getByText('1 spec')).toBeInTheDocument();
  });
});
