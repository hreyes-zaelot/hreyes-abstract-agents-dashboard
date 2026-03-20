import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BrandPanel } from '../BrandPanel';

describe('BrandPanel', () => {
  it('renders logo with SR text', () => {
    render(<BrandPanel />);
    expect(screen.getByText('SR')).toBeInTheDocument();
  });

  it('renders product name SpecRun', () => {
    render(<BrandPanel />);
    expect(screen.getByText('SpecRun')).toBeInTheDocument();
  });

  it('renders headline text', () => {
    render(<BrandPanel />);
    expect(screen.getByText('QA testing,')).toBeInTheDocument();
    expect(screen.getByText('streamlined.')).toBeInTheDocument();
  });

  it('renders description paragraph', () => {
    render(<BrandPanel />);
    expect(screen.getByText(/Run your end-to-end specs/)).toBeInTheDocument();
  });

  it('renders all three feature list items', () => {
    render(<BrandPanel />);
    expect(screen.getByText('AI-generated test scenarios')).toBeInTheDocument();
    expect(screen.getByText('Parallel spec execution')).toBeInTheDocument();
    expect(screen.getByText('Instant failure analysis')).toBeInTheDocument();
  });

  it('renders stats card with run count', () => {
    render(<BrandPanel />);
    expect(screen.getByText('3 runs completed today')).toBeInTheDocument();
    expect(screen.getByText('12 specs passed · 0 failed')).toBeInTheDocument();
  });

  it('has correct data-testid', () => {
    render(<BrandPanel />);
    expect(screen.getByTestId('brand-panel')).toBeInTheDocument();
  });
});
