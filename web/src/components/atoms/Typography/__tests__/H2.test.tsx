import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { H2 } from '../H2';

describe('H2', () => {
  it('renders an h2 element by default', () => {
    render(<H2>Section Title</H2>);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'Section Title'
    );
  });

  it('applies text-h2 and font-semibold classes by default', () => {
    render(<H2>Section Title</H2>);
    const heading = screen.getByRole('heading', { level: 2 });
    expect(heading).toHaveClass('text-h2');
    expect(heading).toHaveClass('font-semibold');
  });

  it('applies intentional line-height class for section-heading size', () => {
    render(<H2>Section Title</H2>);
    expect(screen.getByRole('heading', { level: 2 })).toHaveClass(
      'leading-snug'
    );
  });

  it('applies tightened letter-spacing for section-heading size', () => {
    render(<H2>Section Title</H2>);
    const heading = screen.getByRole('heading', { level: 2 });
    expect(heading).toHaveClass('tracking-tight');
  });

  it('weight prop overrides default semibold weight', () => {
    render(<H2 weight="bold">Section Title</H2>);
    const heading = screen.getByRole('heading', { level: 2 });
    expect(heading).toHaveClass('font-bold');
    expect(heading).not.toHaveClass('font-semibold');
  });

  it('polymorphic as prop changes rendered element', () => {
    const { container } = render(<H2 as="h3">Section Title</H2>);
    expect(container.querySelector('h3')).toBeInTheDocument();
    expect(container.querySelector('h2')).not.toBeInTheDocument();
  });
});
