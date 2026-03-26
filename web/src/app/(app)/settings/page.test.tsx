import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/components/organisms/GitHubIntegration', () => ({
  GitHubIntegration: () => (
    <div data-testid="github-integration-mock">GitHub Integration</div>
  ),
}));

vi.mock('@/components/organisms/SpaceSettingsForm', () => ({
  SpaceSettingsForm: ({ space }: { space: unknown }) => (
    <div
      data-testid="space-settings-form-mock"
      data-space-id={(space as { id?: string })?.id}
    >
      Space Settings Form
    </div>
  ),
}));

vi.mock('@/store/space', () => ({
  useSpaceStore: vi.fn(),
}));

import { useSpaceStore } from '@/store/space';
import SettingsPage from './page';

const makeSpace = () => ({
  id: 'space-1',
  name: 'Test Space',
  solution_directory: null,
  pipeline_entry_point: null,
  environment_activation_command: 'source venv/bin/activate',
  selected_repository: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
});

describe('SettingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useSpaceStore).mockReturnValue({
      activeSpace: makeSpace(),
      setActiveSpace: vi.fn(),
      clearActiveSpace: vi.fn(),
    } as ReturnType<typeof useSpaceStore>);
  });

  it('renders page with H1 heading "Settings"', () => {
    render(<SettingsPage />);
    expect(
      screen.getByRole('heading', { name: /^settings$/i, level: 1 })
    ).toBeInTheDocument();
  });

  it('has correct data-testid', () => {
    render(<SettingsPage />);
    expect(screen.getByTestId('settings-page')).toBeInTheDocument();
  });

  it('section nav shows "Space Settings" as active by default', () => {
    render(<SettingsPage />);
    expect(screen.getByTestId('settings-nav-space')).toHaveTextContent(
      'Space Settings'
    );
  });

  it('active nav item has primary border accent styling', () => {
    render(<SettingsPage />);
    const navItem = screen.getByTestId('settings-nav-space');
    expect(navItem.className).toMatch(/border-primary-400/);
  });

  it('nav item has transition classes for hover state', () => {
    render(<SettingsPage />);
    const navItem = screen.getByTestId('settings-nav-space');
    expect(navItem.className).toMatch(/transition-colors/);
  });

  it('renders SpaceSettingsForm with active space', () => {
    render(<SettingsPage />);
    expect(screen.getByTestId('space-settings-form-mock')).toBeInTheDocument();
    expect(screen.getByTestId('space-settings-form-mock')).toHaveAttribute(
      'data-space-id',
      'space-1'
    );
  });

  it('renders GitHubIntegration below SpaceSettingsForm', () => {
    render(<SettingsPage />);
    expect(screen.getByTestId('github-integration-mock')).toBeInTheDocument();
    expect(screen.getByTestId('space-settings-form-mock')).toBeInTheDocument();
  });

  it('does not crash when activeSpace is null', () => {
    vi.mocked(useSpaceStore).mockReturnValue({
      activeSpace: null,
      setActiveSpace: vi.fn(),
      clearActiveSpace: vi.fn(),
    } as ReturnType<typeof useSpaceStore>);

    render(<SettingsPage />);
    expect(screen.getByTestId('settings-page')).toBeInTheDocument();
    expect(
      screen.queryByTestId('space-settings-form-mock')
    ).not.toBeInTheDocument();
  });

  it('renders "No space selected" when activeSpace is null', () => {
    vi.mocked(useSpaceStore).mockReturnValue({
      activeSpace: null,
      setActiveSpace: vi.fn(),
      clearActiveSpace: vi.fn(),
    } as ReturnType<typeof useSpaceStore>);

    render(<SettingsPage />);
    expect(screen.getByTestId('settings-no-space')).toBeInTheDocument();
    expect(screen.getByText('No space selected')).toBeInTheDocument();
  });

  it('section heading shows "Space Settings" as an h2', () => {
    render(<SettingsPage />);
    expect(
      screen.getByRole('heading', { name: 'Space Settings', level: 2 })
    ).toBeInTheDocument();
  });

  it('layout has two columns with left nav at fixed width', () => {
    render(<SettingsPage />);
    const nav = screen.getByTestId('settings-nav-space').closest('nav');
    expect(nav).toBeTruthy();
    expect(nav?.className).toMatch(/w-48/);
  });

  it('right content area has border separator and generous padding', () => {
    render(<SettingsPage />);
    const nav = screen.getByTestId('settings-nav-space').closest('nav');
    const contentArea = nav?.nextElementSibling as HTMLElement | null;
    expect(contentArea?.className).toMatch(/border-l/);
    expect(contentArea?.className).toMatch(/p-8/);
  });

  it('page heading has generous bottom spacing from content columns', () => {
    render(<SettingsPage />);
    const h1Wrapper = screen
      .getByRole('heading', { name: /^settings$/i, level: 1 })
      .closest('div');
    expect(h1Wrapper?.className).toMatch(/mb-/);
  });
});
