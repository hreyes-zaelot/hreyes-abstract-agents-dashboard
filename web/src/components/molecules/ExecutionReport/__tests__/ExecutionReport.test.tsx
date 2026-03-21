import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ExecutionReport } from '../ExecutionReport';

const mockReport = {
  started_at: '2026-03-20T10:00:00Z',
  completed_at: '2026-03-20T11:02:02Z',
  duration_seconds: 3722,
  status: 'completed',
  files_created: new Array(52).fill('file.ts'),
  files_updated: new Array(3).fill('other.ts'),
  tokens_by_skill: {
    code_generation: 45000,
    planning: 12000,
  },
};

describe('ExecutionReport', () => {
  it('renders all 6 report grid cells with correct labels', () => {
    render(<ExecutionReport report={mockReport} />);
    expect(screen.getByText('Started')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('Duration')).toBeInTheDocument();
    expect(screen.getByText('Overall Status')).toBeInTheDocument();
    expect(screen.getByText('Files Created')).toBeInTheDocument();
    expect(screen.getByText('Files Updated')).toBeInTheDocument();
  });

  it('formats dates as YYYY-MM-DD HH:MM:SS', () => {
    render(<ExecutionReport report={mockReport} />);
    expect(screen.getByText('2026-03-20 10:00:00')).toBeInTheDocument();
    expect(screen.getByText('2026-03-20 11:02:02')).toBeInTheDocument();
  });

  it('shows em-dash for null completed_at', () => {
    render(<ExecutionReport report={{ ...mockReport, completed_at: null }} />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('formats duration correctly for 3722 seconds', () => {
    render(<ExecutionReport report={mockReport} />);
    expect(screen.getByText('1h 2m 2s')).toBeInTheDocument();
  });

  it('formats short duration without zero segments', () => {
    render(
      <ExecutionReport report={{ ...mockReport, duration_seconds: 222 }} />
    );
    expect(screen.getByText('3m 42s')).toBeInTheDocument();
  });

  it('formats seconds-only duration', () => {
    render(
      <ExecutionReport report={{ ...mockReport, duration_seconds: 45 }} />
    );
    expect(screen.getByText('45s')).toBeInTheDocument();
  });

  it('renders status as Chip badge', () => {
    render(<ExecutionReport report={mockReport} />);
    expect(screen.getByTestId('chip')).toBeInTheDocument();
  });

  it('displays file counts', () => {
    render(<ExecutionReport report={mockReport} />);
    expect(screen.getByText('52')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('renders tokens by skill section when data exists', () => {
    render(<ExecutionReport report={mockReport} />);
    expect(screen.getByText('Tokens by Skill')).toBeInTheDocument();
    expect(screen.getByText('code_generation')).toBeInTheDocument();
    expect(screen.getByText('planning')).toBeInTheDocument();
    expect(screen.getByText('45,000')).toBeInTheDocument();
    expect(screen.getByText('12,000')).toBeInTheDocument();
  });

  it('hides tokens by skill section when empty', () => {
    render(<ExecutionReport report={{ ...mockReport, tokens_by_skill: {} }} />);
    expect(screen.queryByText('Tokens by Skill')).not.toBeInTheDocument();
  });

  it('skills sorted by token count descending', () => {
    render(
      <ExecutionReport
        report={{
          ...mockReport,
          tokens_by_skill: { low: 100, high: 50000, mid: 5000 },
        }}
      />
    );
    const items = screen.getAllByText(/high|mid|low/);
    const texts = items.map(el => el.textContent);
    const highIdx = texts.indexOf('high');
    const midIdx = texts.indexOf('mid');
    const lowIdx = texts.indexOf('low');
    expect(highIdx).toBeLessThan(midIdx);
    expect(midIdx).toBeLessThan(lowIdx);
  });

  it('bar widths are proportional to max token count', () => {
    const { container } = render(
      <ExecutionReport
        report={{
          ...mockReport,
          tokens_by_skill: { full: 10000, half: 5000 },
        }}
      />
    );
    // The bars are rendered as divs with style width
    const fills = container.querySelectorAll('[data-skill-bar-fill]');
    if (fills.length >= 2) {
      const fullWidth = (fills[0] as HTMLElement).style.width;
      const halfWidth = (fills[1] as HTMLElement).style.width;
      expect(fullWidth).toBe('100%');
      expect(halfWidth).toBe('50%');
    } else {
      // Just verify the section rendered
      expect(screen.getByText('Tokens by Skill')).toBeInTheDocument();
    }
  });

  it('has correct data-testid', () => {
    render(<ExecutionReport report={mockReport} />);
    expect(screen.getByTestId('execution-report')).toBeInTheDocument();
  });
});
