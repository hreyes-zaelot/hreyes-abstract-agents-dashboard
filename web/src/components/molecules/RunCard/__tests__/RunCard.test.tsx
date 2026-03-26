import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RunListItem } from '@/api/runs';
import { RunCard } from '../RunCard';

const makeRun = (overrides: Partial<RunListItem> = {}): RunListItem => ({
  id: 'run-1',
  name: 'My Run',
  status: 'draft',
  spec_count: 3,
  depends_on_spec_id: null,
  created_at: '2026-03-01T10:00:00Z',
  started_at: null,
  completed_at: null,
  ...overrides,
});

describe('RunCard', () => {
  it('Renders run name, status chip, spec count, and created date', () => {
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
    expect(screen.getByText('Draft')).toBeInTheDocument();
    expect(screen.getByText(/Mar/)).toBeInTheDocument();
  });

  it('Play button visible for draft status', () => {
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

  it('Play button visible for failed status', () => {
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

  it('Play button hidden for running status', () => {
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

  it('Play button hidden for completed status', () => {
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

  it('Play button hidden for queued status', () => {
    render(
      <RunCard
        run={makeRun({ status: 'queued' })}
        onCardClick={vi.fn()}
        onPlay={vi.fn()}
        isPlayDisabled={false}
      />
    );
    expect(
      screen.queryByTestId('run-card-play-button')
    ).not.toBeInTheDocument();
  });

  it('Card click fires onCardClick', async () => {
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

  it('Play click fires onPlay without bubbling', async () => {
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

  it('Duration displays when run has started_at', () => {
    render(
      <RunCard
        run={makeRun({
          status: 'completed',
          started_at: '2026-03-01T10:00:00Z',
          completed_at: '2026-03-01T10:03:42Z',
        })}
        onCardClick={vi.fn()}
        onPlay={vi.fn()}
        isPlayDisabled={false}
      />
    );
    expect(screen.getByText('3m 42s')).toBeInTheDocument();
  });

  it('Renders without crashing when run has null optional fields', () => {
    const run = {
      id: 'run-2',
      name: null,
      status: null,
      created_at: null,
      spec_count: null,
      started_at: null,
      completed_at: null,
    } as unknown as RunListItem;
    render(
      <RunCard
        run={run}
        onCardClick={vi.fn()}
        onPlay={vi.fn()}
        isPlayDisabled={false}
      />
    );
    expect(screen.getByTestId('run-card')).toBeInTheDocument();
    expect(screen.getByText(/0 specs/)).toBeInTheDocument();
  });

  it('Handles null status gracefully', () => {
    const run = {
      ...makeRun(),
      status: null,
    } as unknown as RunListItem;
    render(
      <RunCard
        run={run}
        onCardClick={vi.fn()}
        onPlay={vi.fn()}
        isPlayDisabled={false}
      />
    );
    expect(screen.getByTestId('run-card')).toBeInTheDocument();
    expect(screen.getByTestId('run-card-play-button')).toBeInTheDocument();
  });

  it('Card has smooth hover transition', () => {
    render(
      <RunCard
        run={makeRun()}
        onCardClick={vi.fn()}
        onPlay={vi.fn()}
        isPlayDisabled={false}
      />
    );
    const card = screen.getByTestId('run-card');
    expect(card.className).toContain('transition-colors');
    expect(card.className).toContain('duration-fast');
  });

  it('Duration shows live-updating value for running runs', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-01T10:05:00Z')); // "now" is 5:00
    const startedAt = '2026-03-01T10:00:00Z'; // started 5 min ago
    render(
      <RunCard
        run={makeRun({ status: 'running', started_at: startedAt })}
        onCardClick={vi.fn()}
        onPlay={vi.fn()}
        isPlayDisabled={false}
      />
    );
    expect(screen.getByText(/5m \d+s/)).toBeInTheDocument();
    await act(async () => {
      vi.advanceTimersByTime(60000); // advance by 1 more minute
    });
    expect(screen.getByText(/6m \d+s/)).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('Duration shows fixed value for completed runs', async () => {
    vi.useFakeTimers();
    render(
      <RunCard
        run={makeRun({
          status: 'completed',
          started_at: '2026-03-01T10:00:00Z',
          completed_at: '2026-03-01T10:10:00Z',
        })}
        onCardClick={vi.fn()}
        onPlay={vi.fn()}
        isPlayDisabled={false}
      />
    );
    expect(screen.getByText('10m 0s')).toBeInTheDocument();
    await act(async () => {
      vi.advanceTimersByTime(60000);
    });
    // Duration should remain unchanged (no interval for completed)
    expect(screen.getByText('10m 0s')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('Duration falls back to current time when completed_at is null for non-running status', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-01T10:03:00Z')); // "now" is 3:00
    const startedAt = '2026-03-01T10:00:00Z'; // started 3 min ago
    render(
      <RunCard
        run={makeRun({
          status: 'failed',
          started_at: startedAt,
          completed_at: null,
        })}
        onCardClick={vi.fn()}
        onPlay={vi.fn()}
        isPlayDisabled={false}
      />
    );
    expect(screen.getByText(/3m \d+s/)).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('Action button has clear interactive affordance', () => {
    render(
      <RunCard
        run={makeRun({ status: 'draft' })}
        onCardClick={vi.fn()}
        onPlay={vi.fn()}
        isPlayDisabled={false}
      />
    );
    const playButton = screen.getByTestId('run-card-play-button');
    expect(playButton).toBeInTheDocument();
    // Button is rendered as a button element (interactive)
    expect(playButton.tagName.toLowerCase()).toBe('button');
  });
});
