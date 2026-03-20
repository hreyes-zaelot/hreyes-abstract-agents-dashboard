import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Home from './page';

describe('Home page', () => {
  it('renders a welcome heading', () => {
    render(<Home />);
    expect(screen.getByRole('heading')).toBeInTheDocument();
  });

  it('renders a link to the Design System page', () => {
    render(<Home />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/design-system');
  });

  it('link text is visible', () => {
    render(<Home />);
    const link = screen.getByRole('link');
    expect(link).toHaveTextContent('Design System');
  });
});
