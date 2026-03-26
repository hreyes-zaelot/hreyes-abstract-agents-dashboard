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
import { CreateUserForm } from '../CreateUserForm';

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
    mockMutationState = {
      isPending: false,
      isError: true,
      error: new Error('Email already in use'),
    };
    render(<CreateUserForm />);
    await waitFor(() => {
      expect(
        screen.getByTestId('create-user-error-message')
      ).toBeInTheDocument();
      expect(screen.getByTestId('create-user-error-message')).toHaveTextContent(
        'Email already in use'
      );
    });
  });

  it('calls register mutation with correct payload', async () => {
    render(<CreateUserForm />);
    await userEvent.type(screen.getByLabelText('Name'), 'Jane Smith');
    await userEvent.type(
      screen.getByRole('textbox', { name: /email/i }),
      'jane@acme.com'
    );
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.click(screen.getByTestId('create-user-submit-button'));
    expect(mockMutate).toHaveBeenCalledWith({
      name: 'Jane Smith',
      email: 'jane@acme.com',
      password: 'password123',
    });
  });

  it('stores auth and redirects on success', async () => {
    const user = makeUser();
    const { useMutation } = await import('@tanstack/react-query');
    vi.mocked(useMutation).mockImplementationOnce(options => {
      const opts = options as {
        mutationFn?: (v: unknown) => Promise<unknown>;
        onSuccess?: (d: unknown) => void;
      };
      return {
        mutate: async (vars: unknown) => {
          mockMutate(vars);
          const data = { access_token: 'xyz', refresh_token: 'ref456', user };
          opts.onSuccess?.(data);
        },
        mutateAsync: opts.mutationFn ?? vi.fn(),
        isPending: false,
        isError: false,
        error: null,
      } as unknown as ReturnType<typeof useMutation>;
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

  it('error banner appears with animated height expansion', async () => {
    mockMutationState = {
      isPending: false,
      isError: true,
      error: new Error('Server error'),
    };
    render(<CreateUserForm />);
    const errorContainer = screen.getByTestId('create-user-error-message')
      .parentElement?.parentElement;
    expect(errorContainer).toHaveClass('grid');
    expect(errorContainer?.className).toContain(
      'transition-[grid-template-rows]'
    );
  });

  it('form fields have consistent vertical spacing', () => {
    render(<CreateUserForm />);
    const form = screen.getByTestId('create-user-form').querySelector('form');
    expect(form).toHaveClass('gap-4');
  });

  it('submit button has clear visual separation from form fields', () => {
    render(<CreateUserForm />);
    const submitWrapper = screen.getByTestId(
      'create-user-submit-button'
    ).parentElement;
    expect(submitWrapper).toHaveClass('pt-2');
  });
});
