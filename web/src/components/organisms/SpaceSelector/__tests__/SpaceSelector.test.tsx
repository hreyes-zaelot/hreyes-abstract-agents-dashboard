import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/store/space', () => ({
  useSpaceStore: vi.fn(),
}));

vi.mock('@/hooks/queries/useSpaces', () => ({
  useSpaces: vi.fn(),
}));

const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

import { useSpaces } from '@/hooks/queries/useSpaces';
import { useSpaceStore } from '@/store/space';
import { SpaceSelector } from '../SpaceSelector';

const makeSpace = (id: string, name: string) => ({
  id,
  name,
  solution_directory: null,
  pipeline_entry_point: null,
  environment_activation_command: 'source venv/bin/activate',
  selected_repository: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
});

const spaceA = makeSpace('space-a', 'Space A');
const spaceB = makeSpace('space-b', 'Space B');
const spaceC = makeSpace('space-c', 'Space C');

const mockSetActiveSpace = vi.fn();

const setupStore = (activeSpace: typeof spaceA | null) => {
  vi.mocked(useSpaceStore).mockReturnValue({
    activeSpace,
    setActiveSpace: mockSetActiveSpace,
    clearActiveSpace: vi.fn(),
  } as ReturnType<typeof useSpaceStore>);
};

const setupSpaces = (spaces: (typeof spaceA)[]) => {
  vi.mocked(useSpaces).mockReturnValue({
    data: spaces,
  } as ReturnType<typeof useSpaces>);
};

describe('SpaceSelector', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupStore(spaceA);
    setupSpaces([spaceA, spaceB]);
  });

  it('renders current space name', () => {
    render(<SpaceSelector />);
    expect(screen.getByTestId('space-selector-trigger')).toHaveTextContent(
      'Space A'
    );
  });

  it('shows "Select Space" when no active space', () => {
    setupStore(null);
    render(<SpaceSelector />);
    expect(screen.getByTestId('space-selector-trigger')).toHaveTextContent(
      'Select Space'
    );
  });

  it('opens dropdown on trigger click', async () => {
    const user = userEvent.setup();
    render(<SpaceSelector />);
    expect(
      screen.queryByTestId('space-selector-dropdown')
    ).not.toBeInTheDocument();
    await user.click(screen.getByTestId('space-selector-trigger'));
    expect(screen.getByTestId('space-selector-dropdown')).toBeInTheDocument();
  });

  it('lists all user spaces in dropdown', async () => {
    setupSpaces([spaceA, spaceB, spaceC]);
    const user = userEvent.setup();
    render(<SpaceSelector />);
    await user.click(screen.getByTestId('space-selector-trigger'));
    expect(screen.getByTestId('space-selector-dropdown')).toHaveTextContent(
      'Space A'
    );
    expect(screen.getByTestId('space-selector-dropdown')).toHaveTextContent(
      'Space B'
    );
    expect(screen.getByTestId('space-selector-dropdown')).toHaveTextContent(
      'Space C'
    );
  });

  it('clicking a space switches active space', async () => {
    const user = userEvent.setup();
    render(<SpaceSelector />);
    await user.click(screen.getByTestId('space-selector-trigger'));
    await user.click(screen.getByText('Space B'));
    expect(mockSetActiveSpace).toHaveBeenCalledWith(spaceB);
  });

  it('closes dropdown after selecting a space', async () => {
    const user = userEvent.setup();
    render(<SpaceSelector />);
    await user.click(screen.getByTestId('space-selector-trigger'));
    await user.click(screen.getByText('Space B'));
    expect(
      screen.queryByTestId('space-selector-dropdown')
    ).not.toBeInTheDocument();
  });

  it('clicking "Create new Space" navigates to /create-space', async () => {
    const user = userEvent.setup();
    render(<SpaceSelector />);
    await user.click(screen.getByTestId('space-selector-trigger'));
    await user.click(screen.getByText('Create new Space'));
    expect(mockPush).toHaveBeenCalledWith('/create-space');
  });

  it('closes on outside click', async () => {
    const user = userEvent.setup();
    render(<SpaceSelector />);
    await user.click(screen.getByTestId('space-selector-trigger'));
    expect(screen.getByTestId('space-selector-dropdown')).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(
      screen.queryByTestId('space-selector-dropdown')
    ).not.toBeInTheDocument();
  });

  it('closes on Escape key', async () => {
    const user = userEvent.setup();
    render(<SpaceSelector />);
    await user.click(screen.getByTestId('space-selector-trigger'));
    expect(screen.getByTestId('space-selector-dropdown')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(
      screen.queryByTestId('space-selector-dropdown')
    ).not.toBeInTheDocument();
  });

  it('renders without crashing when activeSpace is null', () => {
    setupStore(null);
    render(<SpaceSelector />);
    expect(screen.getByTestId('space-selector-trigger')).toHaveTextContent(
      'Select Space'
    );
  });

  it('renders without crashing when spaces array is empty', async () => {
    setupSpaces([]);
    const user = userEvent.setup();
    render(<SpaceSelector />);
    await user.click(screen.getByTestId('space-selector-trigger'));
    expect(screen.getByText('Create new Space')).toBeInTheDocument();
  });

  it('handles space items with missing fields gracefully', async () => {
    const partialSpace = {
      id: 'partial',
      name: undefined,
    } as unknown as typeof spaceA;
    setupSpaces([partialSpace]);
    const user = userEvent.setup();
    render(<SpaceSelector />);
    await user.click(screen.getByTestId('space-selector-trigger'));
    expect(screen.getByTestId('space-selector-dropdown')).toBeInTheDocument();
  });
});
