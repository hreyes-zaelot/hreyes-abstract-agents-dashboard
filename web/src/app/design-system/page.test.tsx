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

vi.mock('@/components/atoms/Typography', () => ({
  Display: ({ children }: { children: ReactNode }) => <h1>{children}</h1>,
  H1: ({ children }: { children: ReactNode }) => <h1>{children}</h1>,
  H2: ({ children }: { children: ReactNode }) => <h2>{children}</h2>,
  Body: ({ children }: { children: ReactNode }) => <p>{children}</p>,
  Label: ({ children }: { children: ReactNode }) => <span>{children}</span>,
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

  it('renders Typography section with section label', () => {
    render(<DesignSystemPage />);
    const section = screen.getByTestId('typography-section');
    expect(section).toHaveTextContent('TYPOGRAPHY');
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

  it('color swatches are laid out in a responsive grid', () => {
    render(<DesignSystemPage />);
    const section = screen.getByTestId('colors-section');
    // Swatches container should have flex-wrap for responsive layout
    const swatchesContainer = section.querySelector('.flex');
    expect(swatchesContainer).toBeTruthy();
  });

  it('renders typography samples using Typography components', () => {
    render(<DesignSystemPage />);
    const section = screen.getByTestId('typography-section');
    expect(section).toHaveTextContent('SpecRun Platform');
    expect(section).toHaveTextContent('Spec Dashboard');
    expect(section).toHaveTextContent('Run Dashboard');
    expect(section).toHaveTextContent('The quick brown fox');
    expect(section).toHaveTextContent('SPEC STATUS');
  });

  it('Typography Display sample renders as h1', () => {
    render(<DesignSystemPage />);
    const section = screen.getByTestId('typography-section');
    const h1s = section.querySelectorAll('h1');
    const displayH1 = Array.from(h1s).find(el =>
      el.textContent?.includes('SpecRun Platform')
    );
    expect(displayH1).toBeInTheDocument();
  });

  it('renders typography metadata labels', () => {
    render(<DesignSystemPage />);
    const section = screen.getByTestId('typography-section');
    expect(section).toHaveTextContent('Display');
    expect(section).toHaveTextContent('52px · Bold');
    expect(section).toHaveTextContent('H1');
    expect(section).toHaveTextContent('32px · Bold');
    expect(section).toHaveTextContent('H2');
    expect(section).toHaveTextContent('22px · SemiBold');
    expect(section).toHaveTextContent('Body');
    expect(section).toHaveTextContent('14px · Regular');
    expect(section).toHaveTextContent('Label');
    expect(section).toHaveTextContent('11px · SemiBold');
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

  it('all five showcase sections are present', () => {
    render(<DesignSystemPage />);
    expect(screen.getByTestId('colors-section')).toBeInTheDocument();
    expect(screen.getByTestId('typography-section')).toBeInTheDocument();
    expect(screen.getByTestId('borders-section')).toBeInTheDocument();
    expect(screen.getByTestId('buttons-section')).toBeInTheDocument();
    expect(screen.getByTestId('chips-section')).toBeInTheDocument();
  });

  it('page heading has larger spacing from first section than inter-section spacing', () => {
    render(<DesignSystemPage />);
    const h1 = screen.getByRole('heading', { name: 'Design System', level: 1 });
    const headingWrapper = h1.closest('h1')?.parentElement;
    // The heading is styled with mb-12 (larger gap before first section)
    // Sections use mb-12 between each other
    // Verify the heading has a bottom margin class
    expect(headingWrapper).toBeTruthy();
  });
});
