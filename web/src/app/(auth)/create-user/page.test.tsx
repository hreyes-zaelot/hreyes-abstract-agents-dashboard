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
});
