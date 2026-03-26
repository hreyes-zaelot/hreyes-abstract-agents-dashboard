import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SegmentedControl } from '../SegmentedControl';

const defaultOptions = [
  { value: 'a', label: 'Option A' },
  { value: 'b', label: 'Option B' },
];

describe('SegmentedControl', () => {
  it('renders two segments with correct labels', () => {
    render(
      <SegmentedControl options={defaultOptions} value="a" onChange={vi.fn()} />
    );
    expect(screen.getByText('Option A')).toBeInTheDocument();
    expect(screen.getByText('Option B')).toBeInTheDocument();
  });

  it('highlights the selected segment', () => {
    render(
      <SegmentedControl options={defaultOptions} value="a" onChange={vi.fn()} />
    );
    const optionABtn = screen.getByRole('button', { name: 'Option A' });
    const optionBBtn = screen.getByRole('button', { name: 'Option B' });
    expect(optionABtn.getAttribute('style')).toContain('#ffffff');
    expect(optionBBtn.getAttribute('style')).toContain('transparent');
  });

  it('calls onChange when clicking the unselected segment', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SegmentedControl
        options={defaultOptions}
        value="a"
        onChange={onChange}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Option B' }));
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('does not call onChange when clicking the already-selected segment', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SegmentedControl
        options={defaultOptions}
        value="a"
        onChange={onChange}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Option A' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('applies correct styling to selected vs unselected when value is b', () => {
    render(
      <SegmentedControl options={defaultOptions} value="b" onChange={vi.fn()} />
    );
    const optionABtn = screen.getByRole('button', { name: 'Option A' });
    const optionBBtn = screen.getByRole('button', { name: 'Option B' });
    expect(optionBBtn.getAttribute('style')).toContain('#ffffff');
    expect(optionABtn.getAttribute('style')).toContain('transparent');
  });

  it('renders with data-testid="segmented-control"', () => {
    render(
      <SegmentedControl options={defaultOptions} value="a" onChange={vi.fn()} />
    );
    expect(screen.getByTestId('segmented-control')).toBeInTheDocument();
  });

  it('applies smooth transition classes on segments', () => {
    render(
      <SegmentedControl options={defaultOptions} value="a" onChange={vi.fn()} />
    );
    const buttons = screen.getAllByRole('button');
    for (const button of buttons) {
      expect(button).toHaveClass('transition-colors');
      expect(button).toHaveClass('duration-fast');
      expect(button).toHaveClass('ease-out-quart');
    }
  });

  it('segments have focus-visible ring', () => {
    render(
      <SegmentedControl options={defaultOptions} value="a" onChange={vi.fn()} />
    );
    const buttons = screen.getAllByRole('button');
    for (const button of buttons) {
      expect(button).toHaveClass('focus-visible:outline-2');
      expect(button).toHaveClass('focus-visible:outline-offset-2');
    }
  });

  it('selected segment has elevation shadow', () => {
    render(
      <SegmentedControl options={defaultOptions} value="a" onChange={vi.fn()} />
    );
    const selectedBtn = screen.getByRole('button', { name: 'Option A' });
    expect(selectedBtn.getAttribute('style')).toContain('box-shadow');
    expect(selectedBtn.getAttribute('style')).not.toContain('box-shadow: none');
  });
});
