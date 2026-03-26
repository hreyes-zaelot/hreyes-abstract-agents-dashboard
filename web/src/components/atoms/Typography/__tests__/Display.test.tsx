import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Display } from '../Display';

describe('Display', () => {
  it('renders an h1 element by default', () => {
    render(<Display>Hero Text</Display>);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Hero Text'
    );
  });

  it('applies text-display and font-bold classes by default', () => {
    render(<Display>Hero Text</Display>);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveClass('text-display');
    expect(heading).toHaveClass('font-bold');
  });

  it('applies intentional line-height class for display size', () => {
    render(<Display>Hero Text</Display>);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveClass('leading-tight');
  });

  it('applies tightened letter-spacing for display size', () => {
    render(<Display>Hero Text</Display>);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveClass('tracking-tight');
  });

  it('renders children text content', () => {
    render(<Display>SpecRun Platform</Display>);
    expect(screen.getByText('SpecRun Platform')).toBeInTheDocument();
  });

  it('weight prop overrides default bold weight', () => {
    render(<Display weight="regular">Hero Text</Display>);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveClass('font-normal');
    expect(heading).not.toHaveClass('font-bold');
  });

  it('weight prop applies medium weight', () => {
    render(<Display weight="medium">Hero Text</Display>);
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass(
      'font-medium'
    );
  });

  it('weight prop applies semibold weight', () => {
    render(<Display weight="semibold">Hero Text</Display>);
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass(
      'font-semibold'
    );
  });

  it('polymorphic as prop changes rendered element', () => {
    const { container } = render(<Display as="span">Hero Text</Display>);
    expect(container.querySelector('span')).toBeInTheDocument();
    expect(container.querySelector('h1')).not.toBeInTheDocument();
  });

  it('uses currentColor for text color', () => {
    render(<Display>Hero Text</Display>);
    const heading = screen.getByRole('heading', { level: 1 });
    // currentColor means no hardcoded text color class is added
    expect(heading).not.toHaveClass('text-black');
    expect(heading).not.toHaveClass('text-white');
  });

  it('uses only design tokens for typographic values', () => {
    render(<Display>Hero Text</Display>);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveClass('text-display');
    expect(heading).toHaveClass('font-bold');
    expect(heading).toHaveClass('leading-tight');
    expect(heading).toHaveClass('tracking-tight');
  });
});
