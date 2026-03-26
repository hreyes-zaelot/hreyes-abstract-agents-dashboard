import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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

// Mock TanStack Query's useMutation
const mockMutate = vi.fn();
let mockMutationState: {
  isPending: boolean;
  isError: boolean;
  error: Error | null;
} = { isPending: false, isError: false, error: null };

vi.mock('@tanstack/react-query', () => ({
  useMutation: vi.fn(
    (options: {
      mutationFn: (vars: unknown) => Promise<unknown>;
      onSuccess?: (data: unknown) => void;
    }) => ({
      mutate: (vars: unknown) => {
        mockMutate(vars);
        // Invoke mutationFn to allow onSuccess/onError simulation in tests
      },
      mutateAsync: options.mutationFn,
      isPending: mockMutationState.isPending,
      isError: mockMutationState.isError,
      error: mockMutationState.error,
    })
  ),
}));

import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { LoginForm } from '../LoginForm';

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
    mockMutationState = { isPending: false, isError: false, error: null };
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
    mockMutationState = {
      isPending: false,
      isError: true,
      error: new Error('Invalid credentials'),
    };
    render(<LoginForm />);
    await waitFor(() => {
      expect(screen.getByTestId('login-error-message')).toBeInTheDocument();
      expect(screen.getByTestId('login-error-message')).toHaveTextContent(
        'Invalid credentials'
      );
    });
  });

  it('calls login mutation with correct payload on submit', async () => {
    render(<LoginForm />);
    await userEvent.type(
      screen.getByRole('textbox', { name: /email/i }),
      'alex@acme.com'
    );
    await userEvent.type(screen.getByLabelText('Password'), 'pass123');
    await userEvent.click(screen.getByTestId('login-submit-button'));
    expect(mockMutate).toHaveBeenCalledWith({
      email: 'alex@acme.com',
      password: 'pass123',
    });
  });

  it('stores auth and redirects on successful login', async () => {
    const user = makeUser();
    // Simulate onSuccess being called by overriding useMutation
    const { useMutation } = await import('@tanstack/react-query');
    vi.mocked(useMutation).mockImplementationOnce(options => {
      const opts = options as {
        mutationFn?: (v: unknown) => Promise<unknown>;
        onSuccess?: (d: unknown) => void;
      };
      return {
        mutate: async (vars: unknown) => {
          mockMutate(vars);
          const data = { access_token: 'abc', refresh_token: 'ref123', user };
          opts.onSuccess?.(data);
        },
        mutateAsync: opts.mutationFn ?? vi.fn(),
        isPending: false,
        isError: false,
        error: null,
      } as unknown as ReturnType<typeof useMutation>;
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

  it('error banner appears with animated height expansion', async () => {
    mockMutationState = {
      isPending: false,
      isError: true,
      error: new Error('Server error'),
    };
    render(<LoginForm />);
    // The error container uses grid-template-rows transition
    const errorContainer = screen.getByTestId('login-error-message')
      .parentElement?.parentElement;
    expect(errorContainer).toHaveClass('grid');
    expect(errorContainer?.className).toContain(
      'transition-[grid-template-rows]'
    );
  });

  it('form fields have consistent vertical spacing', () => {
    render(<LoginForm />);
    const form = screen.getByTestId('login-form').querySelector('form');
    expect(form).toHaveClass('gap-4');
  });

  it('submit button has clear visual separation from form fields', () => {
    render(<LoginForm />);
    const submitWrapper = screen.getByTestId(
      'login-submit-button'
    ).parentElement;
    expect(submitWrapper).toHaveClass('pt-2');
  });
});
