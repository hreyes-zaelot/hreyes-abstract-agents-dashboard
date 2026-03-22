import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/hooks/queries/useSpaces', () => ({
  useSpaces: vi.fn(),
}));

vi.mock('@/store/space', () => ({
  useSpaceStore: vi.fn(),
}));

const mockReplace = vi.fn();
vi.mock('next/navigation', () => ({
  usePathname: vi.fn(),
  useRouter: () => ({ replace: mockReplace }),
}));

import { usePathname } from 'next/navigation';
import { useSpaces } from '@/hooks/queries/useSpaces';
import { useSpaceStore } from '@/store/space';
import { SpaceGuard } from './space-guard';

const makeSpace = (id = 'space-1', name = 'Space A') => ({
  id,
  name,
  solution_directory: null,
  pipeline_entry_point: null,
  environment_activation_command: 'source venv/bin/activate',
  selected_repository: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
});

const mockSetActiveSpace = vi.fn();

const setupSpaceGuard = ({
  activeSpace = null as ReturnType<typeof makeSpace> | null,
  spaces = [] as ReturnType<typeof makeSpace>[],
  isPending = false,
  pathname = '/specs',
} = {}) => {
  vi.mocked(useSpaceStore).mockReturnValue({
    activeSpace,
    setActiveSpace: mockSetActiveSpace,
    clearActiveSpace: vi.fn(),
  } as ReturnType<typeof useSpaceStore>);
  vi.mocked(useSpaces).mockReturnValue({
    data: spaces,
    isPending,
  } as unknown as ReturnType<typeof useSpaces>);
  vi.mocked(usePathname).mockReturnValue(pathname);
};

describe('SpaceGuard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders children normally when user has spaces', () => {
    const space = makeSpace();
    setupSpaceGuard({ activeSpace: space, spaces: [space] });
    render(
      <SpaceGuard>
        <div data-testid="protected-content">Protected</div>
      </SpaceGuard>
    );
    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('redirects to /create-space when user has no spaces', () => {
    setupSpaceGuard({ activeSpace: null, spaces: [], pathname: '/specs' });
    render(
      <SpaceGuard>
        <div>Content</div>
      </SpaceGuard>
    );
    expect(mockReplace).toHaveBeenCalledWith('/create-space');
  });

  it('does not redirect when already on /create-space', () => {
    setupSpaceGuard({
      activeSpace: null,
      spaces: [],
      pathname: '/create-space',
    });
    render(
      <SpaceGuard>
        <div>Content</div>
      </SpaceGuard>
    );
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('auto-selects first space when spaces exist but no active space', () => {
    const spaceA = makeSpace('space-a', 'Space A');
    const spaceB = makeSpace('space-b', 'Space B');
    setupSpaceGuard({ activeSpace: null, spaces: [spaceA, spaceB] });
    render(
      <SpaceGuard>
        <div>Content</div>
      </SpaceGuard>
    );
    expect(mockSetActiveSpace).toHaveBeenCalledWith(spaceA);
  });
});
