import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Label } from '../Label';

describe('Label', () => {
  it('renders a span element by default', () => {
    const { container } = render(<Label>Status</Label>);
    expect(container.querySelector('span')).toHaveTextContent('Status');
  });

  it('applies text-label and font-semibold classes by default', () => {
    const { container } = render(<Label>Status</Label>);
    expect(container.querySelector('span')).toHaveClass('text-label');
    expect(container.querySelector('span')).toHaveClass('font-semibold');
  });

  it('applies leading-none line-height class (not leading-tight)', () => {
    const { container } = render(<Label>Status</Label>);
    expect(container.querySelector('span')).toHaveClass('leading-none');
    expect(container.querySelector('span')).not.toHaveClass('leading-tight');
  });

  it('weight prop overrides default semibold weight with bold', () => {
    const { container } = render(<Label weight="bold">Status</Label>);
    expect(container.querySelector('span')).toHaveClass('font-bold');
    expect(container.querySelector('span')).not.toHaveClass('font-semibold');
  });

  it('weight prop applies regular weight', () => {
    const { container } = render(<Label weight="regular">Status</Label>);
    expect(container.querySelector('span')).toHaveClass('font-normal');
  });

  it('polymorphic as prop changes rendered element to p', () => {
    const { container } = render(<Label as="p">Status</Label>);
    expect(container.querySelector('p')).toBeInTheDocument();
    expect(container.querySelector('span')).not.toBeInTheDocument();
  });

  it('className prop is appended to base classes', () => {
    const { container } = render(<Label className="uppercase">Status</Label>);
    expect(container.querySelector('span')).toHaveClass('uppercase');
  });
});
