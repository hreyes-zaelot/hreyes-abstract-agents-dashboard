import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import SummaryPage, { metadata } from './page';

describe('Summary page', () => {
  it('renders the Summary heading', () => {
    render(<SummaryPage />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Summary' })
    ).toBeInTheDocument();
  });

  it('renders the Activity section with heading', () => {
    render(<SummaryPage />);
    expect(
      screen.getByRole('heading', { level: 2, name: 'Activity' })
    ).toBeInTheDocument();
  });

  it('renders the Key Metrics section with heading', () => {
    render(<SummaryPage />);
    expect(
      screen.getByRole('heading', { level: 2, name: 'Key Metrics' })
    ).toBeInTheDocument();
  });

  it('renders placeholder text for each section', () => {
    render(<SummaryPage />);
    expect(
      screen.getByText('Space overview and context will appear here.')
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Recent activity across this space will be displayed here.'
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText('Key metrics and statistics will be shown here.')
    ).toBeInTheDocument();
  });

  it('exports correct metadata title', () => {
    expect(metadata.title).toBe('Summary | SpecRun');
  });

  it('header section has a bottom border separator', () => {
    render(<SummaryPage />);
    const header = screen.getByTestId('summary-header');
    expect(header.className).toMatch(/border-b/);
  });

  it('Activity and Key Metrics sections render inside card containers', () => {
    render(<SummaryPage />);
    const activitySection = screen.getByTestId('activity-section');
    const metricsSection = screen.getByTestId('metrics-section');
    expect(activitySection.className).toMatch(/shadow-card/);
    expect(metricsSection.className).toMatch(/shadow-card/);
    expect(activitySection.className).toMatch(/rounded/);
    expect(metricsSection.className).toMatch(/rounded/);
  });

  it('placeholder body text elements are rendered', () => {
    render(<SummaryPage />);
    const activitySection = screen.getByTestId('activity-section');
    const metricsSection = screen.getByTestId('metrics-section');
    expect(activitySection).toHaveTextContent(
      'Recent activity across this space will be displayed here.'
    );
    expect(metricsSection).toHaveTextContent(
      'Key metrics and statistics will be shown here.'
    );
  });
});
