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

// Mock Dropdown molecule — renders a simple select for testing
vi.mock('@/components/molecules/Dropdown', () => ({
  Dropdown: ({
    options,
    value,
    onChange,
    placeholder,
  }: {
    options: { value: string; label: string }[];
    value: string | null;
    onChange: (v: string) => void;
    placeholder?: string;
  }) => (
    <select
      data-testid="dropdown-select"
      value={value ?? ''}
      onChange={e => onChange(e.target.value)}
    >
      <option value="">{placeholder ?? 'Select...'}</option>
      {options.map(opt => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  ),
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
    isPending: false,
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
    isPending: false,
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
      screen.getByRole('button', { name: /connect/i })
    ).toBeInTheDocument();
  });

  it('renders connected state with username and Dropdown', () => {
    setupConnected('octocat');
    render(<GitHubIntegration />);
    expect(screen.getByText('Connected as octocat')).toBeInTheDocument();
    expect(screen.getByTestId('dropdown-select')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /disconnect/i })
    ).toBeInTheDocument();
  });

  it('clicking Connect calls connectGitHub', () => {
    setupNotConnected();
    render(<GitHubIntegration />);
    fireEvent.click(screen.getByRole('button', { name: /connect/i }));
    expect(mockConnect).toHaveBeenCalled();
  });

  it('selecting repo via Dropdown calls selectRepository', () => {
    setupConnected('octocat', ['org/repo-a', 'org/repo-b']);
    render(<GitHubIntegration />);
    const select = screen.getByTestId('dropdown-select');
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
    fireEvent.click(screen.getByRole('button', { name: /^disconnect$/i }));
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

  it('Dropdown shows placeholder when no repo selected', () => {
    setupConnected('octocat', []);
    render(<GitHubIntegration />);
    expect(screen.getByText('Select a repository')).toBeInTheDocument();
  });

  it('Dropdown shows repository options', () => {
    setupConnected('octocat', ['org/repo-a', 'org/repo-b']);
    render(<GitHubIntegration />);
    expect(screen.getByText('org/repo-a')).toBeInTheDocument();
    expect(screen.getByText('org/repo-b')).toBeInTheDocument();
  });

  it('has correct data-testid', () => {
    setupNotConnected();
    render(<GitHubIntegration />);
    expect(screen.getByTestId('github-integration')).toBeInTheDocument();
  });

  it('uses Dropdown molecule not native select', () => {
    setupConnected('octocat');
    render(<GitHubIntegration />);
    expect(screen.getByTestId('dropdown-select')).toBeInTheDocument();
  });

  it('does not crash when connection data is null', () => {
    vi.mocked(useGitHubConnection).mockReturnValue({
      data: null,
      isLoading: true,
    } as unknown as ReturnType<typeof useGitHubConnection>);
    vi.mocked(useRepositories).mockReturnValue({
      data: undefined,
    } as unknown as ReturnType<typeof useRepositories>);
    vi.mocked(useConnectGitHub).mockReturnValue({ connect: mockConnect });
    vi.mocked(useDisconnectGitHub).mockReturnValue({
      mutate: mockDisconnect,
      isPending: false,
    } as unknown as ReturnType<typeof useDisconnectGitHub>);
    vi.mocked(useSelectRepository).mockReturnValue({
      mutate: mockSelectRepo,
    } as unknown as ReturnType<typeof useSelectRepository>);
    render(<GitHubIntegration />);
    expect(screen.getByTestId('github-integration')).toBeInTheDocument();
  });

  it('handles empty repositories array', () => {
    setupConnected('octocat', []);
    render(<GitHubIntegration />);
    expect(screen.getByTestId('dropdown-select')).toBeInTheDocument();
  });

  it('handles pending mutation states', () => {
    vi.mocked(useGitHubConnection).mockReturnValue({
      data: { connected: true, username: 'octocat', selected_repository: '' },
      isLoading: false,
    } as ReturnType<typeof useGitHubConnection>);
    vi.mocked(useRepositories).mockReturnValue({
      data: [],
    } as unknown as ReturnType<typeof useRepositories>);
    vi.mocked(useConnectGitHub).mockReturnValue({ connect: mockConnect });
    vi.mocked(useDisconnectGitHub).mockReturnValue({
      mutate: mockDisconnect,
      isPending: true,
    } as unknown as ReturnType<typeof useDisconnectGitHub>);
    vi.mocked(useSelectRepository).mockReturnValue({
      mutate: mockSelectRepo,
    } as unknown as ReturnType<typeof useSelectRepository>);
    render(<GitHubIntegration />);
    expect(screen.getByTestId('github-integration')).toBeInTheDocument();
    const disconnectBtn = screen.getByRole('button', {
      name: /disconnect/i,
    });
    expect(disconnectBtn).toBeDisabled();
  });

  it('connection card layout has balanced alignment', () => {
    setupNotConnected();
    render(<GitHubIntegration />);
    // Card contains icon text and button in a flex row
    const card = screen
      .getByText('Connect to GitHub')
      .closest('[class*="flex"]');
    expect(card).toBeInTheDocument();
    expect(card).toHaveClass('items-center');
  });

  it('connected state shows status indicator next to username', () => {
    setupConnected('octocat');
    render(<GitHubIntegration />);
    expect(
      screen.getByTestId('github-connected-indicator')
    ).toBeInTheDocument();
    expect(screen.getByText('Connected as octocat')).toBeInTheDocument();
  });
});
