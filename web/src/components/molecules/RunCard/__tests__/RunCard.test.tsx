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
  ...overrides,
});

describe('RunCard', () => {
  it('renders run name, status chip, spec count, and created date', () => {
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

  it('play button visible for draft status', () => {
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

  it('play button visible for failed status', () => {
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

  it('play button hidden for running status', () => {
    render(
      <RunCard
        run={makeRun({ status: 'running' })}
        onCardClick={vi.fn()}
        onPlay={vi.fn()}
        isPlayDisabled={false}
      />
    );
    expect(
      screen.getByTestId('run-card-active-indicator')
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId('run-card-play-button')
    ).not.toBeInTheDocument();
  });

  it('play button hidden for completed status', () => {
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

  it('play button hidden for queued status', () => {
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

  it('card click fires onCardClick', async () => {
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

  it('play click fires onPlay without bubbling', async () => {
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

  it('duration displays when run has started_at', () => {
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

  it('renders without crashing when run has null optional fields', () => {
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

  it('handles null status gracefully', () => {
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
