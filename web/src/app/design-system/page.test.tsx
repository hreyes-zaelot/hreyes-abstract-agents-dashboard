import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import DesignSystemPage from './page';

vi.mock('@/components/atoms/Button', () => ({
  Button: ({ children }: { children: ReactNode }) => (
    <button type="button">{children}</button>
  ),
}));

vi.mock('@/components/atoms/Chip', () => ({
  Chip: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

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

  it('renders Colors section heading', () => {
    render(<DesignSystemPage />);
    const section = screen.getByTestId('colors-section');
    expect(section.querySelector('h2')).toHaveTextContent('Colors');
  });

  it('renders Typography section heading', () => {
    render(<DesignSystemPage />);
    const section = screen.getByTestId('typography-section');
    expect(section.querySelector('h2')).toHaveTextContent('Typography');
  });

  it('renders Borders section heading', () => {
    render(<DesignSystemPage />);
    const section = screen.getByTestId('borders-section');
    expect(section.querySelector('h2')).toHaveTextContent('Borders');
  });

  it('renders Buttons section heading', () => {
    render(<DesignSystemPage />);
    const section = screen.getByTestId('buttons-section');
    expect(section.querySelector('h2')).toHaveTextContent('Buttons');
  });

  it('renders Chips section heading', () => {
    render(<DesignSystemPage />);
    const section = screen.getByTestId('chips-section');
    expect(section.querySelector('h2')).toHaveTextContent('Chips');
  });

  it('renders color swatches with labels', () => {
    render(<DesignSystemPage />);
    const section = screen.getByTestId('colors-section');
    expect(section).toHaveTextContent('primary-400');
    expect(section).toHaveTextContent('neutral-950');
  });

  it('renders typography samples at each defined level', () => {
    render(<DesignSystemPage />);
    const section = screen.getByTestId('typography-section');
    expect(section).toHaveTextContent('SpecRun Platform');
    expect(section).toHaveTextContent('Spec Dashboard');
    expect(section).toHaveTextContent('Run Dashboard');
    expect(section).toHaveTextContent('The quick brown fox');
    expect(section).toHaveTextContent('SPEC STATUS');
  });

  it('renders border radius examples with labels', () => {
    render(<DesignSystemPage />);
    const section = screen.getByTestId('borders-section');
    expect(section).toHaveTextContent('XS 4px');
    expect(section).toHaveTextContent('SM 6px');
    expect(section).toHaveTextContent('MD 8px');
    expect(section).toHaveTextContent('LG 12px');
    expect(section).toHaveTextContent('Pill 999px');
  });

  it('renders button variants', () => {
    render(<DesignSystemPage />);
    const section = screen.getByTestId('buttons-section');
    expect(section).toHaveTextContent('Primary Button');
    expect(section).toHaveTextContent('Secondary Button');
    expect(section).toHaveTextContent('Outline Button');
    expect(section).toHaveTextContent('Ghost Button');
  });

  it('renders chip status variants', () => {
    render(<DesignSystemPage />);
    const section = screen.getByTestId('chips-section');
    expect(section).toHaveTextContent('Backlog');
    expect(section).toHaveTextContent('In Progress');
    expect(section).toHaveTextContent('Ready for Review');
    expect(section).toHaveTextContent('Need Attention');
    expect(section).toHaveTextContent('Done');
  });
});
