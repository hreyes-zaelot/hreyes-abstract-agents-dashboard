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
  useSearchParams: vi.fn(),
}));

import { usePathname, useSearchParams } from 'next/navigation';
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
  _hydrated = true,
  searchParams = null as string | null,
} = {}) => {
  vi.mocked(useSpaceStore).mockReturnValue({
    activeSpace,
    setActiveSpace: mockSetActiveSpace,
    clearActiveSpace: vi.fn(),
    _hydrated,
  } as unknown as ReturnType<typeof useSpaceStore>);
  vi.mocked(useSpaces).mockReturnValue({
    data: spaces,
    isPending,
  } as unknown as ReturnType<typeof useSpaces>);
  vi.mocked(usePathname).mockReturnValue(pathname);
  vi.mocked(useSearchParams).mockReturnValue({
    get: (key: string) => (key === 'space' ? searchParams : null),
  } as unknown as ReturnType<typeof useSearchParams>);
};

describe('SpaceGuard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns null before hydration completes', () => {
    setupSpaceGuard({
      _hydrated: false,
      spaces: [],
      activeSpace: null,
    });
    render(
      <SpaceGuard>
        <div data-testid="protected-content">Protected</div>
      </SpaceGuard>
    );
    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('does not redirect before hydration completes even with empty spaces', () => {
    setupSpaceGuard({
      _hydrated: false,
      spaces: [],
      activeSpace: null,
      pathname: '/specs',
    });
    render(
      <SpaceGuard>
        <div>Content</div>
      </SpaceGuard>
    );
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('renders children normally when user has spaces and store is hydrated', () => {
    const space = makeSpace();
    setupSpaceGuard({
      activeSpace: space,
      spaces: [space],
      _hydrated: true,
    });
    render(
      <SpaceGuard>
        <div data-testid="protected-content">Protected</div>
      </SpaceGuard>
    );
    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('redirects to /create-space when user has no spaces after hydration', () => {
    setupSpaceGuard({
      activeSpace: null,
      spaces: [],
      pathname: '/specs',
      _hydrated: true,
    });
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
      _hydrated: true,
    });
    render(
      <SpaceGuard>
        <div>Content</div>
      </SpaceGuard>
    );
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('auto-selects first space when spaces exist but no active space after hydration', () => {
    const spaceA = makeSpace('space-a', 'Space A');
    const spaceB = makeSpace('space-b', 'Space B');
    setupSpaceGuard({
      activeSpace: null,
      spaces: [spaceA, spaceB],
      _hydrated: true,
    });
    render(
      <SpaceGuard>
        <div>Content</div>
      </SpaceGuard>
    );
    expect(mockSetActiveSpace).toHaveBeenCalledWith(spaceA);
  });

  it('URL space param selects matching space', () => {
    const spaceA = makeSpace('space-a-id', 'Space A');
    const spaceB = makeSpace('space-b-id', 'Space B');
    setupSpaceGuard({
      activeSpace: null,
      spaces: [spaceA, spaceB],
      _hydrated: true,
      searchParams: 'space-b-id',
    });
    render(
      <SpaceGuard>
        <div>Content</div>
      </SpaceGuard>
    );
    expect(mockSetActiveSpace).toHaveBeenCalledWith(spaceB);
  });

  it('URL space param takes precedence over cookie space', () => {
    const spaceA = makeSpace('space-a-id', 'Space A');
    const spaceB = makeSpace('space-b-id', 'Space B');
    setupSpaceGuard({
      activeSpace: spaceA,
      spaces: [spaceA, spaceB],
      _hydrated: true,
      searchParams: 'space-b-id',
    });
    render(
      <SpaceGuard>
        <div>Content</div>
      </SpaceGuard>
    );
    expect(mockSetActiveSpace).toHaveBeenCalledWith(spaceB);
  });

  it('URL space param with non-matching ID falls back to first space', () => {
    const spaceA = makeSpace('space-a-id', 'Space A');
    const spaceB = makeSpace('space-b-id', 'Space B');
    setupSpaceGuard({
      activeSpace: null,
      spaces: [spaceA, spaceB],
      _hydrated: true,
      searchParams: 'nonexistent-id',
    });
    render(
      <SpaceGuard>
        <div>Content</div>
      </SpaceGuard>
    );
    expect(mockSetActiveSpace).toHaveBeenCalledWith(spaceA);
  });
});
