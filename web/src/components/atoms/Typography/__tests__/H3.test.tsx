import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { H3 } from '../H3';

describe('H3', () => {
  it('renders children text', () => {
    render(<H3>Spec Title</H3>);
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(
      'Spec Title'
    );
  });

  it('renders an h3 element', () => {
    render(<H3>Subtitle</H3>);
    const heading = screen.getByRole('heading', { level: 3 });
    expect(heading).toBeInTheDocument();
  });

  it('applies text-h3 and font-semibold classes by default', () => {
    render(<H3>Subtitle</H3>);
    const heading = screen.getByRole('heading', { level: 3 });
    expect(heading).toHaveClass('text-h3');
    expect(heading).toHaveClass('font-semibold');
  });

  it('applies intentional line-height class for subtitle size', () => {
    render(<H3>Subtitle</H3>);
    const heading = screen.getByRole('heading', { level: 3 });
    expect(heading).toHaveClass('leading-snug');
  });

  it('applies tightened letter-spacing for subtitle size', () => {
    render(<H3>Subtitle</H3>);
    const heading = screen.getByRole('heading', { level: 3 });
    expect(heading).toHaveClass('tracking-tight');
  });

  it('weight prop overrides default semibold weight', () => {
    render(<H3 weight="bold">Subtitle</H3>);
    const heading = screen.getByRole('heading', { level: 3 });
    expect(heading).toHaveClass('font-bold');
    expect(heading).not.toHaveClass('font-semibold');
  });

  it('polymorphic as prop changes rendered element', () => {
    const { container } = render(<H3 as="h4">Subtitle</H3>);
    expect(container.querySelector('h4')).toBeInTheDocument();
    expect(container.querySelector('h3')).not.toBeInTheDocument();
  });

  it('applies data-testid when provided', () => {
    render(<H3 data-testid="my-heading">Heading</H3>);
    expect(screen.getByTestId('my-heading')).toBeInTheDocument();
  });
});
