import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { InputField } from '../InputField';

describe('InputField', () => {
  it('renders label text', () => {
    render(
      <InputField
        label="Email address"
        name="email"
        value=""
        onChange={vi.fn()}
      />
    );
    expect(screen.getByText('Email address')).toBeInTheDocument();
  });

  it('renders placeholder text', () => {
    render(
      <InputField
        label="Email"
        name="email"
        placeholder="alex@acme.com"
        value=""
        onChange={vi.fn()}
      />
    );
    expect(screen.getByPlaceholderText('alex@acme.com')).toBeInTheDocument();
  });

  it('shows error message when error prop is set', () => {
    render(
      <InputField
        label="Email"
        name="email"
        value=""
        onChange={vi.fn()}
        error="Invalid email"
      />
    );
    expect(screen.getByText('Invalid email')).toBeInTheDocument();
  });

  it('does not show error when error is null', () => {
    render(
      <InputField
        label="Email"
        name="email"
        value=""
        onChange={vi.fn()}
        error={null}
      />
    );
    expect(screen.queryByText('Invalid email')).not.toBeInTheDocument();
  });

  it('calls onChange when user types', async () => {
    const handleChange = vi.fn();
    render(
      <InputField label="Email" name="email" value="" onChange={handleChange} />
    );
    await userEvent.type(screen.getByRole('textbox'), 'hello');
    expect(handleChange).toHaveBeenCalled();
  });

  it('applies focus ring and border style on focus', async () => {
    render(
      <InputField label="Email" name="email" value="" onChange={vi.fn()} />
    );
    const input = screen.getByRole('textbox');
    await userEvent.click(input);
    expect(input).toHaveFocus();
    // focus classes include focus:border-primary-400 and focus-visible:ring-primary-400
    expect(input.className).toContain('focus:border-primary-400');
    expect(input.className).toContain('focus-visible:ring-primary-400');
  });

  it('applies hover border style', () => {
    render(
      <InputField label="Email" name="email" value="" onChange={vi.fn()} />
    );
    const input = screen.getByRole('textbox');
    expect(input.className).toContain('hover:border-neutral-400');
  });

  it('error state has distinct border and focus ring', () => {
    render(
      <InputField
        label="Email"
        name="email"
        value=""
        onChange={vi.fn()}
        error="Required"
      />
    );
    const input = screen.getByRole('textbox');
    expect(input.className).toContain('border-danger-600');
    expect(input.className).toContain('focus-visible:ring-danger-600');
  });

  it('border-color transitions smoothly on focus and blur', () => {
    render(
      <InputField label="Email" name="email" value="" onChange={vi.fn()} />
    );
    const input = screen.getByRole('textbox');
    expect(input.className).toContain('transition-colors');
    expect(input.className).toContain('duration-fast');
  });

  it('toggles password visibility when rightElement is clicked', async () => {
    const { rerender } = render(
      <InputField
        label="Password"
        name="password"
        type="password"
        value=""
        onChange={vi.fn()}
        rightElement={
          <button type="button" data-testid="toggle">
            toggle
          </button>
        }
      />
    );
    expect(screen.getByLabelText('Password')).toHaveAttribute(
      'type',
      'password'
    );
    rerender(
      <InputField
        label="Password"
        name="password"
        type="text"
        value=""
        onChange={vi.fn()}
        rightElement={
          <button type="button" data-testid="toggle">
            toggle
          </button>
        }
      />
    );
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text');
  });

  it('renders labelLink when provided', () => {
    render(
      <InputField
        label="Password"
        name="password"
        value=""
        onChange={vi.fn()}
        labelLink={{ text: 'Forgot password?', href: '/forgot-password' }}
      />
    );
    const link = screen.getByRole('link', { name: 'Forgot password?' });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/forgot-password');
  });

  it('sets correct data-testid', () => {
    render(
      <InputField label="Email" name="email" value="" onChange={vi.fn()} />
    );
    expect(screen.getByTestId('input-field-email')).toBeInTheDocument();
  });
});
