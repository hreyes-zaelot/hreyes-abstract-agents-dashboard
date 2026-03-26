import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/organisms/LoginForm', () => ({
  LoginForm: () => <div data-testid="login-form-mock">LoginForm</div>,
}));

import LoginPage, { metadata } from './page';

describe('Login page', () => {
  it('renders LoginForm component', () => {
    render(<LoginPage />);
    expect(screen.getByTestId('login-form-mock')).toBeInTheDocument();
  });

  it('exports correct metadata title', () => {
    expect(metadata.title).toBe('Sign In | SpecRun');
  });

  it('page does not introduce extra wrapper elements that break auth layout centering', () => {
    const { container } = render(<LoginPage />);
    // The LoginForm should be the direct or near-direct child without extra margin/padding wrappers
    const loginForm = screen.getByTestId('login-form-mock');
    // Should not be wrapped in a div with explicit margin/padding classes
    expect(loginForm.parentElement?.tagName).not.toBe('MAIN');
    // The rendered output should be minimal — just the form component
    expect(container.firstChild).toBe(loginForm);
  });
});
