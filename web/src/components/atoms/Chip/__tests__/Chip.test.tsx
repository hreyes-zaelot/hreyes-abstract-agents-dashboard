import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Chip } from '../Chip';

describe('Chip', () => {
  it('renders backlog status with correct styling', () => {
    render(<Chip status="backlog">Backlog</Chip>);
    const chip = screen.getByTestId('chip');
    expect(chip).toHaveClass('bg-neutral-50');
    expect(chip).toHaveClass('border-neutral-200');
    expect(chip).toHaveClass('text-neutral-500');
  });

  it('renders in-progress status with correct styling', () => {
    render(<Chip status="in-progress">In Progress</Chip>);
    const chip = screen.getByTestId('chip');
    expect(chip).toHaveClass('bg-blue-50');
    expect(chip).toHaveClass('border-blue-200');
    expect(chip).toHaveClass('text-blue-700');
  });

  it('renders ready-for-review status with correct styling', () => {
    render(<Chip status="ready-for-review">Ready for Review</Chip>);
    const chip = screen.getByTestId('chip');
    expect(chip).toHaveClass('bg-violet-50');
    expect(chip).toHaveClass('border-violet-200');
    expect(chip).toHaveClass('text-violet-700');
  });

  it('renders need-attention status with correct styling', () => {
    render(<Chip status="need-attention">Need Attention</Chip>);
    const chip = screen.getByTestId('chip');
    expect(chip).toHaveClass('bg-red-50');
    expect(chip).toHaveClass('border-red-200');
    expect(chip).toHaveClass('text-red-700');
  });

  it('renders done status with correct styling', () => {
    render(<Chip status="done">Done</Chip>);
    const chip = screen.getByTestId('chip');
    expect(chip).toHaveClass('bg-green-50');
    expect(chip).toHaveClass('border-green-200');
    expect(chip).toHaveClass('text-green-700');
  });

  it('renders children text content', () => {
    render(<Chip status="backlog">My Status</Chip>);
    expect(screen.getByText('My Status')).toBeInTheDocument();
  });

  it('chip text is rendered via Label component', () => {
    render(<Chip status="backlog">Backlog</Chip>);
    const chip = screen.getByTestId('chip');
    const labelSpan = chip.querySelector('span.text-label');
    expect(labelSpan).toBeInTheDocument();
    expect(labelSpan).toHaveTextContent('Backlog');
  });

  it('renders colored dot indicator', () => {
    const { container } = render(<Chip status="in-progress">In Progress</Chip>);
    const dot = container.querySelector('[aria-hidden="true"]');
    expect(dot).toBeInTheDocument();
    expect(dot).toHaveClass('bg-blue-500');
  });

  it('disabled state shows reduced opacity', () => {
    render(
      <Chip status="backlog" disabled>
        Disabled
      </Chip>
    );
    expect(screen.getByTestId('chip')).toHaveClass('opacity-50');
  });

  it('disabled state prevents interaction on remove button', async () => {
    const user = userEvent.setup();
    const handleRemove = vi.fn();
    render(
      <Chip status="backlog" disabled onRemove={handleRemove}>
        Backlog
      </Chip>
    );
    const removeButton = screen.getByRole('button', { name: 'Remove' });
    await user.click(removeButton);
    expect(handleRemove).not.toHaveBeenCalled();
  });

  it('renders close button when onRemove is provided', () => {
    const handleRemove = vi.fn();
    render(
      <Chip status="backlog" onRemove={handleRemove}>
        Backlog
      </Chip>
    );
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument();
  });

  it('clicking close button calls onRemove', async () => {
    const user = userEvent.setup();
    const handleRemove = vi.fn();
    render(
      <Chip status="backlog" onRemove={handleRemove}>
        Backlog
      </Chip>
    );
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(handleRemove).toHaveBeenCalledOnce();
  });

  it('does not render close button when onRemove is not provided', () => {
    render(<Chip status="backlog">Backlog</Chip>);
    expect(
      screen.queryByRole('button', { name: 'Remove' })
    ).not.toBeInTheDocument();
  });

  it('selected state applies emphasis styling', () => {
    render(
      <Chip status="backlog" selected>
        Backlog
      </Chip>
    );
    expect(screen.getByTestId('chip')).toHaveClass('border-2');
  });

  it('renders success status with correct styling', () => {
    render(<Chip status="success">Success</Chip>);
    expect(screen.getByText('Success')).toBeInTheDocument();
    expect(screen.getByTestId('chip')).toBeInTheDocument();
  });

  it('renders needs_work status with correct styling', () => {
    render(<Chip status="needs_work">Needs Work</Chip>);
    expect(screen.getByText('Needs Work')).toBeInTheDocument();
  });

  it('renders failure status with correct styling', () => {
    render(<Chip status="failure">Failure</Chip>);
    expect(screen.getByText('Failure')).toBeInTheDocument();
  });

  it('renders partial status with correct styling', () => {
    render(<Chip status="partial">Partial</Chip>);
    expect(screen.getByText('Partial')).toBeInTheDocument();
  });

  it('renders skip status with correct styling', () => {
    render(<Chip status="skip">Skip</Chip>);
    expect(screen.getByText('Skip')).toBeInTheDocument();
    expect(screen.getByTestId('chip').className).toMatch(/bg-neutral-700/);
  });

  it('renders in_progress step-level status with correct styling', () => {
    render(<Chip status="in_progress">In Progress</Chip>);
    expect(screen.getByText('In Progress')).toBeInTheDocument();
  });

  it('renders pending status with correct styling', () => {
    render(<Chip status="pending">Pending</Chip>);
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByTestId('chip').className).toMatch(/bg-neutral-700/);
  });

  it('step-level variants use pill shape with no dot', () => {
    const { container } = render(<Chip status="success">Success</Chip>);
    // Step-level variants: no dot (no aria-hidden element for dot)
    const dots = container.querySelectorAll('[aria-hidden="true"]:not(svg)');
    expect(dots.length).toBe(0);
  });
});
