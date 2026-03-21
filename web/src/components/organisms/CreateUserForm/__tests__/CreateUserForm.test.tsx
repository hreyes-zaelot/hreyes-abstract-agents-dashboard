import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/api/auth', () => ({
  register: vi.fn(),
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
import { register } from '@/api/auth';
import { useAuthStore } from '@/store/auth';
import { CreateUserForm } from '../CreateUserForm';

const mockRegister = vi.mocked(register);
const mockUseAuthStore = vi.mocked(useAuthStore);
const mockUseRouter = vi.mocked(useRouter);

const makeUser = () => ({
  id: '1',
  name: 'Jane Smith',
  email: 'jane@acme.com',
  created_at: '',
});

describe('CreateUserForm', () => {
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
    render(<CreateUserForm />);
    expect(screen.getByText('Create account')).toBeInTheDocument();
    expect(screen.getByText('Set up your SpecRun account')).toBeInTheDocument();
  });

  it('renders name, email, and password input fields', () => {
    render(<CreateUserForm />);
    expect(screen.getByTestId('input-field-name')).toBeInTheDocument();
    expect(screen.getByTestId('input-field-email')).toBeInTheDocument();
    expect(screen.getByTestId('input-field-password')).toBeInTheDocument();
  });

  it('create account button is disabled when fields are empty', () => {
    render(<CreateUserForm />);
    expect(screen.getByTestId('create-user-submit-button')).toBeDisabled();
  });

  it('create account button is enabled when all fields are valid', async () => {
    render(<CreateUserForm />);
    await userEvent.type(screen.getByLabelText('Name'), 'Jane Smith');
    await userEvent.type(
      screen.getByRole('textbox', { name: /email/i }),
      'jane@acme.com'
    );
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    expect(screen.getByTestId('create-user-submit-button')).not.toBeDisabled();
  });

  it('button stays disabled with short password', async () => {
    render(<CreateUserForm />);
    await userEvent.type(screen.getByLabelText('Name'), 'Jane');
    await userEvent.type(
      screen.getByRole('textbox', { name: /email/i }),
      'jane@acme.com'
    );
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    expect(screen.getByTestId('create-user-submit-button')).toBeDisabled();
  });

  it('shows error on duplicate email', async () => {
    mockRegister.mockResolvedValueOnce({
      ok: false,
      status: 409,
      error: 'Email already in use',
      details: null,
      data: null,
    });
    render(<CreateUserForm />);
    await userEvent.type(screen.getByLabelText('Name'), 'Jane Smith');
    await userEvent.type(
      screen.getByRole('textbox', { name: /email/i }),
      'jane@acme.com'
    );
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.click(screen.getByTestId('create-user-submit-button'));
    await waitFor(() => {
      expect(screen.getByText('Email already in use')).toBeInTheDocument();
    });
  });

  it('calls register API with correct payload', async () => {
    mockRegister.mockResolvedValueOnce({
      ok: true,
      status: 201,
      error: null,
      details: null,
      data: { access_token: 'xyz', refresh_token: 'ref456', user: makeUser() },
    });
    render(<CreateUserForm />);
    await userEvent.type(screen.getByLabelText('Name'), 'Jane Smith');
    await userEvent.type(
      screen.getByRole('textbox', { name: /email/i }),
      'jane@acme.com'
    );
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.click(screen.getByTestId('create-user-submit-button'));
    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        name: 'Jane Smith',
        email: 'jane@acme.com',
        password: 'password123',
      });
    });
  });

  it('stores auth and redirects on success', async () => {
    const user = makeUser();
    mockRegister.mockResolvedValueOnce({
      ok: true,
      status: 201,
      error: null,
      details: null,
      data: { access_token: 'xyz', refresh_token: 'ref456', user },
    });
    render(<CreateUserForm />);
    await userEvent.type(screen.getByLabelText('Name'), 'Jane Smith');
    await userEvent.type(
      screen.getByRole('textbox', { name: /email/i }),
      'jane@acme.com'
    );
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.click(screen.getByTestId('create-user-submit-button'));
    await waitFor(() => {
      expect(mockSetAuth).toHaveBeenCalledWith('xyz', 'ref456', user);
      expect(mockPush).toHaveBeenCalledWith('/specs');
    });
  });

  it('renders sign in link pointing to /login', () => {
    render(<CreateUserForm />);
    const link = screen.getByRole('link', { name: 'Sign in' });
    expect(link).toHaveAttribute('href', '/login');
  });

  it('has correct data-testid', () => {
    render(<CreateUserForm />);
    expect(screen.getByTestId('create-user-form')).toBeInTheDocument();
  });
});
