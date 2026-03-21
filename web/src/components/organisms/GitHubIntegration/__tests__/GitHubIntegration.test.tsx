import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GitHubIntegration } from '../GitHubIntegration';

// Mock hooks
vi.mock('@/hooks/queries/useGitHubConnection', () => ({
  useGitHubConnection: vi.fn(),
}));
vi.mock('@/hooks/queries/useRepositories', () => ({
  useRepositories: vi.fn(),
}));
vi.mock('@/hooks/mutations/useGitHubActions', () => ({
  useConnectGitHub: vi.fn(),
  useDisconnectGitHub: vi.fn(),
  useSelectRepository: vi.fn(),
}));

import {
  useConnectGitHub,
  useDisconnectGitHub,
  useSelectRepository,
} from '@/hooks/mutations/useGitHubActions';
import { useGitHubConnection } from '@/hooks/queries/useGitHubConnection';
import { useRepositories } from '@/hooks/queries/useRepositories';

const mockConnect = vi.fn();
const mockDisconnect = vi.fn();
const mockSelectRepo = vi.fn();

const setupNotConnected = () => {
  vi.mocked(useGitHubConnection).mockReturnValue({
    data: { connected: false },
    isLoading: false,
  } as ReturnType<typeof useGitHubConnection>);
  vi.mocked(useRepositories).mockReturnValue({
    data: undefined,
  } as ReturnType<typeof useRepositories>);
  vi.mocked(useConnectGitHub).mockReturnValue({ connect: mockConnect });
  vi.mocked(useDisconnectGitHub).mockReturnValue({
    mutate: mockDisconnect,
  } as unknown as ReturnType<typeof useDisconnectGitHub>);
  vi.mocked(useSelectRepository).mockReturnValue({
    mutate: mockSelectRepo,
  } as unknown as ReturnType<typeof useSelectRepository>);
};

const setupConnected = (username = 'octocat', repos: string[] = []) => {
  vi.mocked(useGitHubConnection).mockReturnValue({
    data: { connected: true, username, selected_repository: '' },
    isLoading: false,
  } as ReturnType<typeof useGitHubConnection>);
  vi.mocked(useRepositories).mockReturnValue({
    data: repos.map(r => ({
      full_name: r,
      private: false,
      default_branch: 'main',
    })),
  } as ReturnType<typeof useRepositories>);
  vi.mocked(useConnectGitHub).mockReturnValue({ connect: mockConnect });
  vi.mocked(useDisconnectGitHub).mockReturnValue({
    mutate: mockDisconnect,
  } as unknown as ReturnType<typeof useDisconnectGitHub>);
  vi.mocked(useSelectRepository).mockReturnValue({
    mutate: mockSelectRepo,
  } as unknown as ReturnType<typeof useSelectRepository>);
};

describe('GitHubIntegration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders not-connected state with connect button', () => {
    setupNotConnected();
    render(<GitHubIntegration />);
    expect(screen.getByText('Connect to GitHub')).toBeInTheDocument();
    expect(
      screen.getByText('Authorize read access to your repository contents')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /connect/i })
    ).toBeInTheDocument();
  });

  it('renders connected state with username and repo dropdown', () => {
    setupConnected('octocat');
    render(<GitHubIntegration />);
    expect(screen.getByText('Connected as octocat')).toBeInTheDocument();
    expect(
      screen.getByText('Repository access authorized')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /disconnect/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('combobox')).toBeInTheDocument();
    expect(screen.getByText('Select a repository')).toBeInTheDocument();
  });

  it('clicking Connect calls connect', async () => {
    setupNotConnected();
    render(<GitHubIntegration />);
    fireEvent.click(screen.getByRole('button', { name: /connect/i }));
    // connect is async — just verify it was called
    expect(mockConnect).toHaveBeenCalled();
  });

  it('selecting repo calls selectRepository', () => {
    setupConnected('octocat', ['org/repo-a', 'org/repo-b']);
    render(<GitHubIntegration />);
    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'org/repo-a' } });
    expect(mockSelectRepo).toHaveBeenCalledWith('org/repo-a');
  });

  it('clicking Disconnect opens ConfirmDialog', () => {
    setupConnected('octocat');
    render(<GitHubIntegration />);
    fireEvent.click(screen.getByRole('button', { name: /disconnect/i }));
    expect(screen.getByText('Disconnect GitHub')).toBeInTheDocument();
    expect(screen.getByTestId('confirm-dialog')).toBeInTheDocument();
  });

  it('confirming disconnect calls disconnectGitHub', () => {
    setupConnected('octocat');
    render(<GitHubIntegration />);
    fireEvent.click(screen.getByRole('button', { name: /disconnect/i }));
    // After dialog opens there are two "Disconnect" buttons; click the dialog's confirm button (last one)
    const disconnectButtons = screen.getAllByRole('button', {
      name: /disconnect/i,
    });
    fireEvent.click(disconnectButtons[disconnectButtons.length - 1]);
    expect(mockDisconnect).toHaveBeenCalled();
  });

  it('canceling disconnect closes dialog', () => {
    setupConnected('octocat');
    render(<GitHubIntegration />);
    fireEvent.click(screen.getByRole('button', { name: /^disconnect$/i }));
    expect(screen.getByTestId('confirm-dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument();
  });

  it('repo dropdown shows placeholder when no repo selected', () => {
    setupConnected('octocat', []);
    render(<GitHubIntegration />);
    expect(screen.getByText('Select a repository')).toBeInTheDocument();
  });

  it('repo dropdown shows repositories from useRepositories', () => {
    setupConnected('octocat', ['org/repo-a', 'org/repo-b', 'org/repo-c']);
    render(<GitHubIntegration />);
    expect(screen.getByText('org/repo-a')).toBeInTheDocument();
    expect(screen.getByText('org/repo-b')).toBeInTheDocument();
    expect(screen.getByText('org/repo-c')).toBeInTheDocument();
  });

  it('has correct data-testid', () => {
    setupNotConnected();
    render(<GitHubIntegration />);
    expect(screen.getByTestId('github-integration')).toBeInTheDocument();
  });
});
