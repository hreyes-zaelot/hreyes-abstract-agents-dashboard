import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { NavButton } from '../NavButton';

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

describe('NavButton', () => {
  it('renders the label text', () => {
    render(
      <NavButton
        icon={<span>icon</span>}
        label="Summary"
        href="/summary"
        isActive={false}
      />
    );
    expect(screen.getByText('Summary')).toBeInTheDocument();
  });

  it('renders the icon', () => {
    render(
      <NavButton
        icon={<span data-testid="test-icon">icon</span>}
        label="Summary"
        href="/summary"
        isActive={false}
      />
    );
    expect(screen.getByTestId('test-icon')).toBeInTheDocument();
  });

  it('links to the correct href', () => {
    render(
      <NavButton
        icon={<span>icon</span>}
        label="Specs"
        href="/specs"
        isActive={false}
      />
    );
    expect(screen.getByRole('link')).toHaveAttribute('href', '/specs');
  });

  it('applies active styling when isActive is true', () => {
    render(
      <NavButton
        icon={<span>icon</span>}
        label="Summary"
        href="/summary"
        isActive={true}
      />
    );
    const link = screen.getByTestId('nav-button-summary');
    expect(link).toHaveClass('bg-neutral-700');
    expect(link).toHaveAttribute('data-active', 'true');
    expect(link.querySelector('.bg-primary-400')).toBeInTheDocument();
  });

  it('applies inactive styling when isActive is false', () => {
    render(
      <NavButton
        icon={<span>icon</span>}
        label="Specs"
        href="/specs"
        isActive={false}
      />
    );
    const link = screen.getByTestId('nav-button-specs');
    expect(link).toHaveClass('bg-transparent');
    expect(link).not.toHaveAttribute('data-active');
    expect(link.querySelector('.bg-primary-400')).not.toBeInTheDocument();
  });

  it('has correct data-testid attribute', () => {
    render(
      <NavButton
        icon={<span>icon</span>}
        label="Specs"
        href="/specs"
        isActive={false}
      />
    );
    expect(screen.getByTestId('nav-button-specs')).toBeInTheDocument();
  });

  it('has background-color transition for smooth hover feedback', () => {
    render(
      <NavButton
        icon={<span>icon</span>}
        label="Summary"
        href="/summary"
        isActive={false}
      />
    );
    const link = screen.getByTestId('nav-button-summary');
    expect(link.className).toContain('transition-colors');
    expect(link.className).toContain('duration-fast');
  });

  it('active state indicator is visually clear', () => {
    render(
      <NavButton
        icon={<span>icon</span>}
        label="Summary"
        href="/summary"
        isActive={true}
      />
    );
    const link = screen.getByTestId('nav-button-summary');
    const accentBar = link.querySelector('.bg-primary-400');
    expect(accentBar).toBeInTheDocument();
    expect(accentBar).toHaveClass('h-5');
    expect(accentBar).toHaveClass('w-1');
  });
});
