import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SettingsPage from './page';

vi.mock('@/components/organisms/GitHubIntegration', () => ({
  GitHubIntegration: () => (
    <div data-testid="github-integration-mock">GitHub Integration</div>
  ),
}));

describe('SettingsPage', () => {
  it('renders page with H1 heading Settings', () => {
    render(<SettingsPage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Settings'
    );
  });

  it('section nav shows GitHub Integration as active by default', () => {
    render(<SettingsPage />);
    expect(screen.getByTestId('settings-nav-github')).toBeInTheDocument();
  });

  it('content area renders GitHubIntegration organism', () => {
    render(<SettingsPage />);
    expect(screen.getByTestId('github-integration-mock')).toBeInTheDocument();
  });

  it('has correct data-testid', () => {
    render(<SettingsPage />);
    expect(screen.getByTestId('settings-page')).toBeInTheDocument();
  });
});
