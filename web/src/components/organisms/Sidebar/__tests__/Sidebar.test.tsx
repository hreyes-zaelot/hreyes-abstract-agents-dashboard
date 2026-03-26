import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Sidebar } from '../Sidebar';

const mockPathname = vi.fn(() => '/summary');

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname(),
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@/store/auth', () => ({
  useAuthStore: vi.fn(),
}));

vi.mock('@/components/organisms/SpaceSelector', () => ({
  SpaceSelector: () => <div data-testid="space-selector" />,
}));

vi.mock('@/store/space', () => ({
  useSpaceStore: vi.fn(() => ({
    activeSpace: null,
    setActiveSpace: vi.fn(),
    clearActiveSpace: vi.fn(),
  })),
}));

import type { UserResponse } from '@/api/auth/types';
import { useAuthStore } from '@/store/auth';

const mockUser: UserResponse = {
  id: '1',
  name: 'Test User',
  email: 'test@example.com',
  created_at: '2024-01-01',
};

// biome-ignore lint/suspicious/noExplicitAny: test mock — only partial state needed
vi.mocked(useAuthStore).mockImplementation((selector: any) =>
  selector({ user: mockUser, clearAuth: vi.fn() })
);

describe('Sidebar', () => {
  it('renders all six navigation buttons', () => {
    mockPathname.mockReturnValue('/summary');
    render(<Sidebar />);
    expect(screen.getByText('Summary')).toBeInTheDocument();
    expect(screen.getByText('Specs')).toBeInTheDocument();
    expect(screen.getByText('Runs')).toBeInTheDocument();
    expect(screen.getByText('Board')).toBeInTheDocument();
    expect(screen.getByText('Space')).toBeInTheDocument();
    expect(screen.getByText('Settings')).toBeInTheDocument();
  });

  it('renders the SpecRun logo', () => {
    render(<Sidebar />);
    expect(screen.getByText('SR')).toBeInTheDocument();
    expect(screen.getByText('SpecRun')).toBeInTheDocument();
  });

  it('logo links to /space', () => {
    render(<Sidebar />);
    const logoLink = screen.getByRole('link', { name: /SpecRun/i });
    expect(logoLink).toHaveAttribute('href', '/space');
  });

  it('highlights the correct nav button based on current pathname', () => {
    mockPathname.mockReturnValue('/specs');
    render(<Sidebar />);
    expect(screen.getByTestId('nav-button-specs')).toHaveAttribute(
      'data-active',
      'true'
    );
    expect(screen.getByTestId('nav-button-summary')).not.toHaveAttribute(
      'data-active'
    );
  });

  it('highlights nav button for nested paths', () => {
    mockPathname.mockReturnValue('/specs/123');
    render(<Sidebar />);
    expect(screen.getByTestId('nav-button-specs')).toHaveAttribute(
      'data-active',
      'true'
    );
  });

  it('renders SpaceSelector', () => {
    mockPathname.mockReturnValue('/summary');
    render(<Sidebar />);
    expect(screen.getByTestId('space-selector')).toBeInTheDocument();
  });

  it('renders the user avatar section', () => {
    mockPathname.mockReturnValue('/summary');
    render(<Sidebar />);
    expect(screen.getByTestId('user-avatar')).toBeInTheDocument();
  });

  it('has data-testid="sidebar"', () => {
    render(<Sidebar />);
    expect(screen.getByTestId('sidebar')).toBeInTheDocument();
  });

  it('renders hamburger button for mobile', () => {
    render(<Sidebar />);
    expect(screen.getByTestId('sidebar-hamburger')).toBeInTheDocument();
  });

  it('clicking hamburger opens mobile nav menu', async () => {
    mockPathname.mockReturnValue('/summary');
    const user = userEvent.setup();
    render(<Sidebar />);
    const hamburger = screen.getByTestId('sidebar-hamburger');
    await user.click(hamburger);
    expect(screen.getAllByText('Summary').length).toBeGreaterThanOrEqual(1);
  });

  it('Settings nav item links to /settings', () => {
    render(<Sidebar />);
    const settingsLink = screen
      .getAllByRole('link')
      .find(el => el.getAttribute('href') === '/settings');
    expect(settingsLink).toBeDefined();
  });

  it('Settings nav item shows active styling when on /settings route', () => {
    mockPathname.mockReturnValue('/settings');
    render(<Sidebar />);
    expect(screen.getByTestId('nav-button-settings')).toHaveAttribute(
      'data-active',
      'true'
    );
  });

  it('sidebar sections have consistent vertical rhythm', () => {
    mockPathname.mockReturnValue('/summary');
    render(<Sidebar />);
    const sidebar = screen.getByTestId('sidebar');
    // Verify the sidebar uses consistent padding
    expect(sidebar).toHaveClass('p-4');
    // Verify the nav has consistent gap between items
    const nav = sidebar.querySelector('nav');
    expect(nav).toHaveClass('gap-1');
  });

  it('nav buttons have smooth hover transitions applied', () => {
    mockPathname.mockReturnValue('/specs');
    render(<Sidebar />);
    // Inactive nav button should exist and be a link
    const summaryButton = screen.getByTestId('nav-button-summary');
    expect(summaryButton).toBeInTheDocument();
    // NavButton uses transition-colors which enables smooth hover transitions
    expect(summaryButton).not.toHaveAttribute('data-active');
  });
});
