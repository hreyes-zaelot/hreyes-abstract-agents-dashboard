import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { H1 } from '../H1';

describe('H1', () => {
  it('renders an h1 element by default', () => {
    render(<H1>Page Title</H1>);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Page Title'
    );
  });

  it('applies text-h1 and font-bold classes by default', () => {
    render(<H1>Page Title</H1>);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveClass('text-h1');
    expect(heading).toHaveClass('font-bold');
  });

  it('applies leading-tight line-height class', () => {
    render(<H1>Page Title</H1>);
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass(
      'leading-tight'
    );
  });

  it('weight prop overrides default bold weight', () => {
    render(<H1 weight="regular">Page Title</H1>);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveClass('font-normal');
    expect(heading).not.toHaveClass('font-bold');
  });

  it('polymorphic as prop changes rendered element', () => {
    const { container } = render(<H1 as="span">Page Title</H1>);
    expect(container.querySelector('span')).toBeInTheDocument();
    expect(container.querySelector('h1')).not.toBeInTheDocument();
  });

  it('className prop is appended to base classes', () => {
    render(<H1 className="mt-4">Page Title</H1>);
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('mt-4');
  });
});
