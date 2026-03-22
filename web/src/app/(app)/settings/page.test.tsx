import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
      screen.getByRole('heading', { name: /settings/i })
    ).toBeInTheDocument();
  });

  it('has correct data-testid', () => {
    render(<SettingsPage />);
    expect(screen.getByTestId('settings-page')).toBeInTheDocument();
  });

  it('section nav shows "Space Settings" option', () => {
    render(<SettingsPage />);
    expect(screen.getByTestId('settings-nav-space')).toHaveTextContent(
      'Space Settings'
    );
  });

  it('shows SpaceSettingsForm by default (space section active)', () => {
    render(<SettingsPage />);
    expect(screen.getByTestId('space-settings-form-mock')).toBeInTheDocument();
    expect(
      screen.queryByTestId('github-integration-mock')
    ).not.toBeInTheDocument();
  });

  it('passes active space to SpaceSettingsForm', () => {
    render(<SettingsPage />);
    expect(screen.getByTestId('space-settings-form-mock')).toHaveAttribute(
      'data-space-id',
      'space-1'
    );
  });

  it('renders GitHubIntegration when GitHub section is selected', async () => {
    const user = userEvent.setup();
    render(<SettingsPage />);
    await user.click(screen.getByTestId('settings-nav-github'));
    expect(screen.getByTestId('github-integration-mock')).toBeInTheDocument();
    expect(
      screen.queryByTestId('space-settings-form-mock')
    ).not.toBeInTheDocument();
  });
});
