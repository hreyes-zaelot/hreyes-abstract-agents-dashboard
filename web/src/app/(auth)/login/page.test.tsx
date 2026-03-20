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
});
