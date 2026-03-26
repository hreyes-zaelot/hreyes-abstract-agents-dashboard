import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Body } from '../Body';

describe('Body', () => {
  it('renders a p element by default', () => {
    const { container } = render(<Body>Some text</Body>);
    expect(container.querySelector('p')).toHaveTextContent('Some text');
  });

  it('applies text-sm and font-normal classes by default', () => {
    const { container } = render(<Body>Some text</Body>);
    expect(container.querySelector('p')).toHaveClass('text-sm');
    expect(container.querySelector('p')).toHaveClass('font-normal');
  });

  it('applies relaxed line-height class for comfortable body text reading', () => {
    const { container } = render(<Body>Some text</Body>);
    expect(container.querySelector('p')).toHaveClass('leading-relaxed');
  });

  it('weight prop overrides default regular weight with bold', () => {
    const { container } = render(<Body weight="bold">Some text</Body>);
    expect(container.querySelector('p')).toHaveClass('font-bold');
    expect(container.querySelector('p')).not.toHaveClass('font-normal');
  });

  it('weight prop applies semibold weight', () => {
    const { container } = render(<Body weight="semibold">Some text</Body>);
    expect(container.querySelector('p')).toHaveClass('font-semibold');
  });

  it('polymorphic as prop changes rendered element to span', () => {
    const { container } = render(<Body as="span">Some text</Body>);
    expect(container.querySelector('span')).toBeInTheDocument();
    expect(container.querySelector('p')).not.toBeInTheDocument();
  });
});
