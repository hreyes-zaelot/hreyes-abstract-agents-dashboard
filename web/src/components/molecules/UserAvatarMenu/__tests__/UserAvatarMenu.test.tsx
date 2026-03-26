import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { UserAvatarMenu } from '../UserAvatarMenu';

const mockPush = vi.fn();
const mockClearAuth = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock('@/store/auth', () => ({
  useAuthStore: vi.fn(),
}));

import type { UserResponse } from '@/api/auth/types';
import { useAuthStore } from '@/store/auth';

const mockUser: UserResponse = {
  id: '1',
  name: 'John Smith',
  email: 'john@example.com',
  created_at: '2024-01-01',
};

const setupLoggedIn = (name = 'John Smith') => {
  // biome-ignore lint/suspicious/noExplicitAny: test mock — only partial state needed
  vi.mocked(useAuthStore).mockImplementation((selector: any) =>
    selector({ user: { ...mockUser, name }, clearAuth: mockClearAuth })
  );
};

const setupLoggedOut = () => {
  // biome-ignore lint/suspicious/noExplicitAny: test mock — only partial state needed
  vi.mocked(useAuthStore).mockImplementation((selector: any) =>
    selector({ user: null, clearAuth: mockClearAuth })
  );
};

describe('UserAvatarMenu', () => {
  it('renders avatar with correct initials for two-part name', () => {
    setupLoggedIn('John Smith');
    render(<UserAvatarMenu />);
    expect(screen.getByTestId('user-avatar')).toHaveTextContent('JS');
  });

  it('renders avatar with correct initials for three-part name', () => {
    setupLoggedIn('Ana Clara Lopez');
    render(<UserAvatarMenu />);
    expect(screen.getByTestId('user-avatar')).toHaveTextContent('AL');
  });

  it('clicking avatar opens the menu', async () => {
    setupLoggedIn();
    const user = userEvent.setup();
    render(<UserAvatarMenu />);
    expect(screen.queryByTestId('avatar-menu')).not.toBeInTheDocument();
    await user.click(screen.getByTestId('user-avatar'));
    expect(screen.getByTestId('avatar-menu')).toBeInTheDocument();
  });

  it('menu shows Profile and Logout options', async () => {
    setupLoggedIn();
    const user = userEvent.setup();
    render(<UserAvatarMenu />);
    await user.click(screen.getByTestId('user-avatar'));
    const menu = screen.getByTestId('avatar-menu');
    expect(menu).toHaveTextContent('Profile');
    expect(menu).toHaveTextContent('Logout');
  });

  it('clicking Logout calls clearAuth and navigates to /login', async () => {
    setupLoggedIn();
    const user = userEvent.setup();
    render(<UserAvatarMenu />);
    await user.click(screen.getByTestId('user-avatar'));
    await user.click(screen.getByText('Logout'));
    expect(mockClearAuth).toHaveBeenCalledOnce();
    expect(mockPush).toHaveBeenCalledWith('/login');
  });

  it('clicking outside closes menu', async () => {
    setupLoggedIn();
    const user = userEvent.setup();
    render(<UserAvatarMenu />);
    await user.click(screen.getByTestId('user-avatar'));
    expect(screen.getByTestId('avatar-menu')).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByTestId('avatar-menu')).not.toBeInTheDocument();
  });

  it('pressing Escape closes menu', async () => {
    setupLoggedIn();
    const user = userEvent.setup();
    render(<UserAvatarMenu />);
    await user.click(screen.getByTestId('user-avatar'));
    expect(screen.getByTestId('avatar-menu')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('avatar-menu')).not.toBeInTheDocument();
  });

  it('when not logged in, renders Login button', () => {
    setupLoggedOut();
    render(<UserAvatarMenu />);
    expect(screen.queryByTestId('user-avatar')).not.toBeInTheDocument();
    expect(screen.getByText('Login')).toBeInTheDocument();
  });

  it('clicking Login navigates to /login', async () => {
    setupLoggedOut();
    const user = userEvent.setup();
    render(<UserAvatarMenu />);
    await user.click(screen.getByTestId('login-button'));
    expect(mockPush).toHaveBeenCalledWith('/login');
  });

  it('menu has fade+scale open animation classes', async () => {
    setupLoggedIn();
    const user = userEvent.setup();
    render(<UserAvatarMenu />);
    await user.click(screen.getByTestId('user-avatar'));
    const menu = screen.getByTestId('avatar-menu');
    expect(menu.className).toContain('transition-all');
    expect(menu.className).toContain('duration-fast');
  });

  it('menu items have smooth hover transitions', async () => {
    setupLoggedIn();
    const user = userEvent.setup();
    render(<UserAvatarMenu />);
    await user.click(screen.getByTestId('user-avatar'));
    const menu = screen.getByTestId('avatar-menu');
    const buttons = menu.querySelectorAll('button');
    for (const btn of buttons) {
      expect(btn.className).toContain('transition-colors');
      expect(btn.className).toContain('duration-fast');
    }
  });

  it('visual separator exists between profile info and logout action', async () => {
    setupLoggedIn();
    const user = userEvent.setup();
    render(<UserAvatarMenu />);
    await user.click(screen.getByTestId('user-avatar'));
    const menu = screen.getByTestId('avatar-menu');
    const divider = menu.querySelector('hr');
    expect(divider).toBeInTheDocument();
  });
});
