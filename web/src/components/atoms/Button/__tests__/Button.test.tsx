import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../Button';

describe('Button', () => {
  it('renders with default (primary) variant', () => {
    render(<Button>Click me</Button>);
    expect(
      screen.getByRole('button', { name: 'Click me' })
    ).toBeInTheDocument();
  });

  it('renders primary variant with correct styling classes', () => {
    render(<Button variant="primary">Primary</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('bg-primary-400');
    expect(button).toHaveClass('text-neutral-950');
  });

  it('renders secondary variant', () => {
    render(<Button variant="secondary">Secondary</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('bg-neutral-950');
    expect(button).toHaveClass('text-white');
  });

  it('renders tertiary (outline) variant', () => {
    render(<Button variant="tertiary">Outline</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('bg-white');
    expect(button).toHaveClass('border');
    expect(button).toHaveClass('text-neutral-700');
  });

  it('renders ghost variant', () => {
    render(<Button variant="ghost">Ghost</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('bg-neutral-50');
    expect(button).toHaveClass('text-neutral-500');
  });

  it('renders icon variant with square padding', () => {
    render(
      <Button variant="icon" aria-label="Settings">
        ★
      </Button>
    );
    const button = screen.getByRole('button');
    expect(button).toHaveClass('p-4');
  });

  it('renders children text content', () => {
    render(<Button>Submit</Button>);
    expect(screen.getByText('Submit')).toBeInTheDocument();
  });

  it('button text is wrapped in a Body component rendered as span', () => {
    render(<Button variant="primary">Click me</Button>);
    const button = screen.getByRole('button');
    const span = button.querySelector('span');
    expect(span).toBeInTheDocument();
    expect(span).toHaveTextContent('Click me');
  });

  it('handles click events', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Click me</Button>);
    await user.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalledOnce();
  });

  it('disabled state prevents clicks', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    render(
      <Button disabled onClick={handleClick}>
        Disabled
      </Button>
    );
    await user.click(screen.getByRole('button'));
    expect(handleClick).not.toHaveBeenCalled();
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('disabled state shows correct styling', () => {
    render(<Button disabled>Disabled</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('opacity-50');
    expect(button).toHaveClass('cursor-not-allowed');
  });

  it('loading state shows loading indicator', () => {
    const { container } = render(<Button loading>Loading...</Button>);
    expect(
      container.querySelector('svg[aria-hidden="true"]')
    ).toBeInTheDocument();
  });

  it('loading state disables interaction', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    render(
      <Button loading onClick={handleClick}>
        Loading
      </Button>
    );
    await user.click(screen.getByRole('button'));
    expect(handleClick).not.toHaveBeenCalled();
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('loading state sets aria-busy', () => {
    render(<Button loading>Loading</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
  });

  it('passes through additional HTML button attributes', () => {
    render(
      <Button type="submit" aria-label="Send form">
        Submit
      </Button>
    );
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('type', 'submit');
    expect(button).toHaveAttribute('aria-label', 'Send form');
  });

  it('applies smooth transition classes for interactive states', () => {
    render(<Button>Default</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('transition-colors');
    expect(button).toHaveClass('duration-fast');
    expect(button).toHaveClass('ease-out-quart');
  });

  it('applies consistent focus-visible ring', () => {
    render(<Button>Default</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('focus-visible:outline-2');
    expect(button).toHaveClass('focus-visible:outline-offset-2');
  });

  it('all variants have transition classes', () => {
    const variants = [
      'primary',
      'secondary',
      'tertiary',
      'ghost',
      'icon',
    ] as const;
    for (const variant of variants) {
      const { unmount } = render(
        <Button variant={variant} aria-label={variant}>
          {variant}
        </Button>
      );
      const button = screen.getByRole('button', { name: variant });
      expect(button).toHaveClass('transition-colors');
      expect(button).toHaveClass('duration-fast');
      unmount();
    }
  });
});
