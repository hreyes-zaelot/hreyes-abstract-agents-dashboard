import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import DesignSystemPage from './page';

describe('DesignSystemPage', () => {
  it('renders a heading with text "Design System"', () => {
    render(<DesignSystemPage />);
    expect(
      screen.getByRole('heading', { name: 'Design System' })
    ).toBeInTheDocument();
  });

  it('the heading is an h1 element', () => {
    render(<DesignSystemPage />);
    expect(
      screen.getByRole('heading', { name: 'Design System', level: 1 })
    ).toBeInTheDocument();
  });
});
