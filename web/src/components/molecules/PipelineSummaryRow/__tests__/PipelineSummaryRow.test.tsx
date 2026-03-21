import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PipelineSummaryRow } from '../PipelineSummaryRow';

const mockPipelineState = {
  step: 'plan',
  status: 'in_progress',
  iteration: 3,
  branch_name: 'spec/sp-01-feature',
  spec_id: 'sp-01',
  spec_name: 'Feature Spec',
};

describe('PipelineSummaryRow', () => {
  it('renders all 4 summary items with correct labels', () => {
    render(
      <PipelineSummaryRow
        pipelineState={mockPipelineState}
        repositoryFullName="acme/dashboard"
      />
    );
    expect(screen.getByText('Current Step')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Iteration')).toBeInTheDocument();
    expect(screen.getByText('Branch')).toBeInTheDocument();
  });

  it('displays step name', () => {
    render(
      <PipelineSummaryRow
        pipelineState={mockPipelineState}
        repositoryFullName="acme/dashboard"
      />
    );
    expect(screen.getByText('plan')).toBeInTheDocument();
  });

  it('renders status as Chip', () => {
    render(
      <PipelineSummaryRow
        pipelineState={mockPipelineState}
        repositoryFullName="acme/dashboard"
      />
    );
    expect(screen.getByTestId('chip')).toBeInTheDocument();
  });

  it('displays iteration number', () => {
    render(
      <PipelineSummaryRow
        pipelineState={mockPipelineState}
        repositoryFullName="acme/dashboard"
      />
    );
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('renders branch link with correct GitHub URL', () => {
    render(
      <PipelineSummaryRow
        pipelineState={{
          ...mockPipelineState,
          branch_name: 'spec/sp-01-feature',
        }}
        repositoryFullName="acme/dashboard"
      />
    );
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute(
      'href',
      'https://github.com/acme/dashboard/tree/spec/sp-01-feature'
    );
  });

  it('branch name is truncated when long', () => {
    render(
      <PipelineSummaryRow
        pipelineState={{
          ...mockPipelineState,
          branch_name: 'spec/sp-01-very-long-feature-branch-name',
        }}
        repositoryFullName="acme/dashboard"
      />
    );
    // The link text should be truncated to ~20 chars
    const link = screen.getByRole('link');
    expect(link.textContent?.length).toBeLessThanOrEqual(24); // allows for ellipsis char
  });

  it('link opens in new tab', () => {
    render(
      <PipelineSummaryRow
        pipelineState={mockPipelineState}
        repositoryFullName="acme/dashboard"
      />
    );
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('has correct data-testid', () => {
    render(
      <PipelineSummaryRow
        pipelineState={mockPipelineState}
        repositoryFullName="acme/dashboard"
      />
    );
    expect(screen.getByTestId('pipeline-summary-row')).toBeInTheDocument();
  });
});
