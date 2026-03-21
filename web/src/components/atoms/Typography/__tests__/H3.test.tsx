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

  it('applies data-testid when provided', () => {
    render(<H3 data-testid="my-heading">Heading</H3>);
    expect(screen.getByTestId('my-heading')).toBeInTheDocument();
  });
});
