import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/organisms/CreateUserForm', () => ({
  CreateUserForm: () => (
    <div data-testid="create-user-form-mock">CreateUserForm</div>
  ),
}));

import CreateUserPage, { metadata } from './page';

describe('Create User page', () => {
  it('renders CreateUserForm component', () => {
    render(<CreateUserPage />);
    expect(screen.getByTestId('create-user-form-mock')).toBeInTheDocument();
  });

  it('exports correct metadata title', () => {
    expect(metadata.title).toBe('Create Account | SpecRun');
  });

  it('page does not introduce extra wrapper elements that break auth layout centering', () => {
    const { container } = render(<CreateUserPage />);
    const createUserForm = screen.getByTestId('create-user-form-mock');
    // Should not be wrapped in a div with extra margin/padding — direct render
    expect(container.firstChild).toBe(createUserForm);
  });
});
