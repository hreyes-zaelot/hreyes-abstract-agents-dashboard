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
const mockReplace = vi.fn();
let mockPathnameValue = '/specs';
let mockSearchParamsValue = '';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  usePathname: () => mockPathnameValue,
  useSearchParams: () => new URLSearchParams(mockSearchParamsValue),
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
    mockPathnameValue = '/specs';
    mockSearchParamsValue = '';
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

  it('active space has checkmark in dropdown', async () => {
    setupStore(spaceA);
    setupSpaces([spaceA, spaceB]);
    const user = userEvent.setup();
    render(<SpaceSelector />);
    await user.click(screen.getByTestId('space-selector-trigger'));
    // The checkmark SVG is rendered next to Space A (the active space)
    const dropdown = screen.getByTestId('space-selector-dropdown');
    // Active space row contains an SVG checkmark path
    const spaceAButtons = Array.from(
      dropdown.querySelectorAll('button')
    ).filter(btn => btn.textContent?.includes('Space A'));
    expect(spaceAButtons.length).toBeGreaterThan(0);
    expect(spaceAButtons[0].querySelector('svg')).toBeInTheDocument();
  });

  it('clicking a space switches active space and updates URL', async () => {
    mockPathnameValue = '/specs';
    mockSearchParamsValue = 'space=space-a';
    const user = userEvent.setup();
    render(<SpaceSelector />);
    await user.click(screen.getByTestId('space-selector-trigger'));
    await user.click(screen.getByText('Space B'));
    expect(mockSetActiveSpace).toHaveBeenCalledWith(spaceB);
    expect(mockReplace).toHaveBeenCalledWith(
      expect.stringContaining('space=space-b')
    );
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

  it('router.replace called with updated ?space= param when space is selected', async () => {
    mockPathnameValue = '/specs';
    mockSearchParamsValue = 'tab=active';
    setupSpaces([spaceA, makeSpace('space-123', 'Space 123')]);
    const space123 = makeSpace('space-123', 'Space 123');
    setupSpaces([spaceA, space123]);
    const user = userEvent.setup();
    render(<SpaceSelector />);
    await user.click(screen.getByTestId('space-selector-trigger'));
    await user.click(screen.getByText('Space 123'));
    expect(mockReplace).toHaveBeenCalledWith(
      expect.stringMatching(/tab=active/)
    );
    expect(mockReplace).toHaveBeenCalledWith(
      expect.stringMatching(/space=space-123/)
    );
  });

  it('router.replace replaces existing ?space= param', async () => {
    mockPathnameValue = '/specs';
    mockSearchParamsValue = 'space=old-id';
    setupSpaces([spaceA, makeSpace('new-id', 'New Space')]);
    const user = userEvent.setup();
    render(<SpaceSelector />);
    await user.click(screen.getByTestId('space-selector-trigger'));
    await user.click(screen.getByText('New Space'));
    expect(mockReplace).toHaveBeenCalledWith('/specs?space=new-id');
  });

  it('URL sync works when no existing query params', async () => {
    mockPathnameValue = '/runs';
    mockSearchParamsValue = '';
    setupSpaces([spaceA, makeSpace('space-456', 'Space 456')]);
    const user = userEvent.setup();
    render(<SpaceSelector />);
    await user.click(screen.getByTestId('space-selector-trigger'));
    await user.click(screen.getByText('Space 456'));
    expect(mockReplace).toHaveBeenCalledWith('/runs?space=space-456');
  });

  it('long space names truncate with ellipsis in trigger', () => {
    const longNameSpace = makeSpace(
      'long-id',
      'This Is A Very Long Space Name That Should Be Truncated'
    );
    setupStore(longNameSpace);
    render(<SpaceSelector />);
    const trigger = screen.getByTestId('space-selector-trigger');
    const nameSpan = trigger.querySelector('span[style*="text-overflow"]');
    expect(nameSpan).toBeInTheDocument();
  });

  it('dropdown opens upward from trigger', async () => {
    const user = userEvent.setup();
    render(<SpaceSelector />);
    await user.click(screen.getByTestId('space-selector-trigger'));
    const dropdown = screen.getByTestId('space-selector-dropdown');
    // Dropdown is positioned with bottom: 100% meaning it opens upward
    expect(dropdown).toHaveStyle({ bottom: '100%' });
  });
});
