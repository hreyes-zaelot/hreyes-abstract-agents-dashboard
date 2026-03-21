import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/api/auth', () => ({
  login: vi.fn(),
}));

vi.mock('@/store/auth', () => ({
  useAuthStore: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(),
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

import { useRouter } from 'next/navigation';
import { login } from '@/api/auth';
import { useAuthStore } from '@/store/auth';
import { LoginForm } from '../LoginForm';

const mockLogin = vi.mocked(login);
const mockUseAuthStore = vi.mocked(useAuthStore);
const mockUseRouter = vi.mocked(useRouter);

const makeUser = () => ({
  id: '1',
  name: 'Alex',
  email: 'alex@acme.com',
  created_at: '',
});

describe('LoginForm', () => {
  let mockSetAuth: ReturnType<typeof vi.fn>;
  let mockPush: ReturnType<typeof vi.fn>;

  const setupMocks = () => {
    mockSetAuth = vi.fn();
    mockPush = vi.fn();
    (
      mockUseAuthStore as unknown as {
        mockImplementation: (fn: (s: unknown) => unknown) => void;
      }
    ).mockImplementation(selector =>
      (selector as (s: unknown) => unknown)({
        token: null,
        refresh_token: null,
        user: null,
        setAuth: mockSetAuth,
        clearAuth: vi.fn(),
        isAuthenticated: vi.fn(),
      })
    );
    mockUseRouter.mockReturnValue({
      push: mockPush,
      back: vi.fn(),
      forward: vi.fn(),
      refresh: vi.fn(),
      replace: vi.fn(),
      prefetch: vi.fn(),
    } as unknown as ReturnType<typeof useRouter>);
    return { mockSetAuth, mockPush };
  };

  beforeEach(() => {
    vi.clearAllMocks();
    setupMocks();
  });

  it('renders heading and subtitle', () => {
    render(<LoginForm />);
    expect(screen.getByText('Welcome back')).toBeInTheDocument();
    expect(screen.getByText('Sign in to your account')).toBeInTheDocument();
  });

  it('renders email and password input fields', () => {
    render(<LoginForm />);
    expect(screen.getByTestId('input-field-email')).toBeInTheDocument();
    expect(screen.getByTestId('input-field-password')).toBeInTheDocument();
  });

  it('sign in button is disabled when fields are empty', () => {
    render(<LoginForm />);
    expect(screen.getByTestId('login-submit-button')).toBeDisabled();
  });

  it('sign in button is enabled when email is valid and password is non-empty', async () => {
    render(<LoginForm />);
    await userEvent.type(
      screen.getByRole('textbox', { name: /email/i }),
      'alex@acme.com'
    );
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    expect(screen.getByTestId('login-submit-button')).not.toBeDisabled();
  });

  it('sign in button remains disabled with invalid email', async () => {
    render(<LoginForm />);
    await userEvent.type(
      screen.getByRole('textbox', { name: /email/i }),
      'invalid-email'
    );
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    expect(screen.getByTestId('login-submit-button')).toBeDisabled();
  });

  it('shows error message on failed login', async () => {
    mockLogin.mockResolvedValueOnce({
      ok: false,
      status: 401,
      error: 'Invalid credentials',
      details: null,
      data: null,
    });
    render(<LoginForm />);
    await userEvent.type(
      screen.getByRole('textbox', { name: /email/i }),
      'alex@acme.com'
    );
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.click(screen.getByTestId('login-submit-button'));
    await waitFor(() => {
      expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
    });
  });

  it('calls login API with correct payload on submit', async () => {
    mockLogin.mockResolvedValueOnce({
      ok: true,
      status: 200,
      error: null,
      details: null,
      data: { access_token: 'abc', refresh_token: 'ref123', user: makeUser() },
    });
    render(<LoginForm />);
    await userEvent.type(
      screen.getByRole('textbox', { name: /email/i }),
      'alex@acme.com'
    );
    await userEvent.type(screen.getByLabelText('Password'), 'pass123');
    await userEvent.click(screen.getByTestId('login-submit-button'));
    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: 'alex@acme.com',
        password: 'pass123',
      });
    });
  });

  it('stores auth and redirects on successful login', async () => {
    const user = makeUser();
    mockLogin.mockResolvedValueOnce({
      ok: true,
      status: 200,
      error: null,
      details: null,
      data: { access_token: 'abc', refresh_token: 'ref123', user },
    });
    render(<LoginForm />);
    await userEvent.type(
      screen.getByRole('textbox', { name: /email/i }),
      'alex@acme.com'
    );
    await userEvent.type(screen.getByLabelText('Password'), 'pass123');
    await userEvent.click(screen.getByTestId('login-submit-button'));
    await waitFor(() => {
      expect(mockSetAuth).toHaveBeenCalledWith('abc', 'ref123', user);
      expect(mockPush).toHaveBeenCalledWith('/specs');
    });
  });

  it('SSO button is rendered and disabled', () => {
    render(<LoginForm />);
    expect(screen.getByText('Continue with SSO')).toBeInTheDocument();
    expect(
      screen.getByText('Continue with SSO').closest('button')
    ).toBeDisabled();
  });

  it('renders create account link pointing to /create-user', () => {
    render(<LoginForm />);
    const link = screen.getByRole('link', { name: 'Create account' });
    expect(link).toHaveAttribute('href', '/create-user');
  });

  it('renders forgot password link pointing to /forgot-password', () => {
    render(<LoginForm />);
    const link = screen.getByRole('link', { name: 'Forgot password?' });
    expect(link).toHaveAttribute('href', '/forgot-password');
  });

  it('has correct data-testid', () => {
    render(<LoginForm />);
    expect(screen.getByTestId('login-form')).toBeInTheDocument();
  });
});
