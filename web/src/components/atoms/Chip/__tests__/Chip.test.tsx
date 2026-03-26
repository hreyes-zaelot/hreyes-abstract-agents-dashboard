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
    const dot = container.querySelector('[aria-hidden="true"]:not(svg)');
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

  it('renders success status with correct styling', () => {
    render(<Chip status="success">Success</Chip>);
    const chip = screen.getByTestId('chip');
    expect(chip).toHaveClass('bg-green-500/15');
    expect(chip).toHaveClass('text-green-500');
  });

  it('renders needs_work status with correct styling', () => {
    render(<Chip status="needs_work">Needs Work</Chip>);
    const chip = screen.getByTestId('chip');
    expect(chip).toHaveClass('bg-yellow-500/15');
    expect(chip).toHaveClass('text-yellow-500');
  });

  it('renders failure status with correct styling', () => {
    render(<Chip status="failure">Failure</Chip>);
    const chip = screen.getByTestId('chip');
    expect(chip).toHaveClass('bg-red-500/15');
    expect(chip).toHaveClass('text-red-500');
  });

  it('renders partial status with correct styling', () => {
    render(<Chip status="partial">Partial</Chip>);
    const chip = screen.getByTestId('chip');
    expect(chip).toHaveClass('bg-yellow-500/15');
    expect(chip).toHaveClass('text-yellow-500');
  });

  it('renders skip status with correct styling', () => {
    render(<Chip status="skip">Skip</Chip>);
    const chip = screen.getByTestId('chip');
    expect(chip).toHaveClass('bg-neutral-700');
    expect(chip).toHaveClass('text-neutral-400');
  });

  it('renders in_progress step-level status with correct styling', () => {
    render(<Chip status="in_progress">In Progress</Chip>);
    const chip = screen.getByTestId('chip');
    expect(chip).toHaveClass('bg-primary-400/15');
    expect(chip).toHaveClass('text-primary-400');
  });

  it('renders pending status with correct styling', () => {
    render(<Chip status="pending">Pending</Chip>);
    const chip = screen.getByTestId('chip');
    expect(chip).toHaveClass('bg-neutral-700');
    expect(chip).toHaveClass('text-neutral-500');
  });

  it('step-level variants use pill shape with no dot', () => {
    const { container } = render(<Chip status="success">Success</Chip>);
    // Step-level variants: no dot (no non-SVG aria-hidden element for dot)
    const dots = container.querySelectorAll('[aria-hidden="true"]:not(svg)');
    expect(dots.length).toBe(0);
  });

  it('selected state applies emphasis styling', () => {
    render(
      <Chip status="backlog" selected>
        Backlog
      </Chip>
    );
    expect(screen.getByTestId('chip')).toHaveClass('border-2');
  });

  it('applies smooth transition classes for color changes', () => {
    render(<Chip status="backlog">Backlog</Chip>);
    const chip = screen.getByTestId('chip');
    expect(chip).toHaveClass('transition-colors');
    expect(chip).toHaveClass('duration-fast');
    expect(chip).toHaveClass('ease-out-quart');
  });

  it('chip uses refined pill shape and compact padding', () => {
    render(<Chip status="in-progress">In Progress</Chip>);
    const chip = screen.getByTestId('chip');
    expect(chip).toHaveClass('rounded-full');
    expect(chip).toHaveClass('py-1.5');
    expect(chip).toHaveClass('px-2');
  });

  it('status variants have distinct color palettes', () => {
    const variants = [
      { status: 'backlog' as const, bg: 'bg-neutral-50' },
      { status: 'in-progress' as const, bg: 'bg-blue-50' },
      { status: 'ready-for-review' as const, bg: 'bg-violet-50' },
      { status: 'need-attention' as const, bg: 'bg-red-50' },
      { status: 'done' as const, bg: 'bg-green-50' },
    ];
    for (const { status, bg } of variants) {
      const { unmount } = render(<Chip status={status}>{status}</Chip>);
      expect(screen.getByTestId('chip')).toHaveClass(bg);
      unmount();
    }
  });
});
