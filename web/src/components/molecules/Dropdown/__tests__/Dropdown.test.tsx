import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Dropdown } from '../Dropdown';

const defaultOptions = [
  { value: 'opt1', label: 'Option 1' },
  { value: 'opt2', label: 'Option 2' },
  { value: 'opt3', label: 'Option 3' },
];

describe('Dropdown', () => {
  it('renders with placeholder when no value selected', () => {
    render(
      <Dropdown
        options={defaultOptions}
        value={null}
        onChange={vi.fn()}
        placeholder="Select..."
      />
    );
    expect(screen.getByText('Select...')).toBeInTheDocument();
  });

  it('renders selected option label', () => {
    render(
      <Dropdown options={defaultOptions} value="opt1" onChange={vi.fn()} />
    );
    expect(screen.getByText('Option 1')).toBeInTheDocument();
  });

  it('opens menu on trigger click', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown options={defaultOptions} value={null} onChange={vi.fn()} />
    );
    await user.click(screen.getByTestId('dropdown-trigger'));
    expect(screen.getByTestId('dropdown-menu')).toBeInTheDocument();
  });

  it('displays all options in the menu', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown options={defaultOptions} value={null} onChange={vi.fn()} />
    );
    await user.click(screen.getByTestId('dropdown-trigger'));
    expect(screen.getAllByTestId('dropdown-option')).toHaveLength(3);
  });

  it('filters options on search input', async () => {
    const user = userEvent.setup();
    const searchOptions = [
      { value: 'a1', label: 'Alpha' },
      { value: 'b1', label: 'Beta' },
      { value: 'a2', label: 'Alphabet' },
    ];
    render(
      <Dropdown
        options={searchOptions}
        value={null}
        onChange={vi.fn()}
        searchable={true}
      />
    );
    await user.click(screen.getByTestId('dropdown-trigger'));
    await user.type(screen.getByTestId('dropdown-search'), 'Alp');
    const options = screen.getAllByTestId('dropdown-option');
    expect(options).toHaveLength(2);
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.getByText('Alphabet')).toBeInTheDocument();
    expect(screen.queryByText('Beta')).not.toBeInTheDocument();
  });

  it('selects option on click and closes menu', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Dropdown options={defaultOptions} value={null} onChange={onChange} />
    );
    await user.click(screen.getByTestId('dropdown-trigger'));
    await user.click(screen.getAllByTestId('dropdown-option')[0]);
    expect(onChange).toHaveBeenCalledWith('opt1');
    expect(screen.queryByTestId('dropdown-menu')).not.toBeInTheDocument();
  });

  it('closes menu on Escape key', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown options={defaultOptions} value={null} onChange={vi.fn()} />
    );
    await user.click(screen.getByTestId('dropdown-trigger'));
    expect(screen.getByTestId('dropdown-menu')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('dropdown-menu')).not.toBeInTheDocument();
  });

  it('closes menu on outside click', async () => {
    const user = userEvent.setup();
    render(
      <div>
        <Dropdown options={defaultOptions} value={null} onChange={vi.fn()} />
        <div data-testid="outside">Outside</div>
      </div>
    );
    await user.click(screen.getByTestId('dropdown-trigger'));
    expect(screen.getByTestId('dropdown-menu')).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByTestId('outside'));
    expect(screen.queryByTestId('dropdown-menu')).not.toBeInTheDocument();
  });

  it('keyboard navigation — ArrowDown moves highlight', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown
        options={defaultOptions}
        value={null}
        onChange={vi.fn()}
        searchable={false}
      />
    );
    await user.click(screen.getByTestId('dropdown-trigger'));
    await user.keyboard('{ArrowDown}');
    const options = screen.getAllByTestId('dropdown-option');
    // Second option (index 1) should have highlighted class bg-neutral-100
    expect(options[1].className).toContain('bg-neutral-100');
  });

  it('keyboard navigation — ArrowUp wraps to last option', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown
        options={defaultOptions}
        value={null}
        onChange={vi.fn()}
        searchable={false}
      />
    );
    await user.click(screen.getByTestId('dropdown-trigger'));
    await user.keyboard('{ArrowUp}');
    const options = screen.getAllByTestId('dropdown-option');
    // Last option (index 2) should be highlighted
    expect(options[2].className).toContain('bg-neutral-100');
  });

  it('keyboard navigation — Enter selects highlighted option', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Dropdown
        options={defaultOptions}
        value={null}
        onChange={onChange}
        searchable={false}
      />
    );
    await user.click(screen.getByTestId('dropdown-trigger'));
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith('opt2');
  });

  it('shows selected state (checkmark) for current value', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown options={defaultOptions} value="opt2" onChange={vi.fn()} />
    );
    await user.click(screen.getByTestId('dropdown-trigger'));
    const options = screen.getAllByTestId('dropdown-option');
    expect(options[1].getAttribute('aria-selected')).toBe('true');
    expect(options[0].getAttribute('aria-selected')).toBe('false');
  });

  it('disabled state prevents opening', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown
        options={defaultOptions}
        value={null}
        onChange={vi.fn()}
        disabled={true}
      />
    );
    await user.click(screen.getByTestId('dropdown-trigger'));
    expect(screen.queryByTestId('dropdown-menu')).not.toBeInTheDocument();
  });

  it('renders label when provided', () => {
    render(
      <Dropdown
        options={defaultOptions}
        value={null}
        onChange={vi.fn()}
        label="Branch"
      />
    );
    expect(screen.getByText('Branch')).toBeInTheDocument();
  });

  it('option hover transitions are smooth', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown options={defaultOptions} value={null} onChange={vi.fn()} />
    );
    await user.click(screen.getByTestId('dropdown-trigger'));
    const options = screen.getAllByTestId('dropdown-option');
    expect(options[0].className).toContain('transition-colors');
    expect(options[0].className).toContain('duration-fast');
  });

  it('chevron rotates smoothly when menu opens', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown options={defaultOptions} value={null} onChange={vi.fn()} />
    );
    const trigger = screen.getByTestId('dropdown-trigger');
    const chevron = trigger.querySelector('svg');
    expect(chevron).not.toBeNull();
    expect(chevron?.className).toContain('transition-transform');
    await user.click(trigger);
    expect(chevron?.className).toContain('rotate-180');
  });
});
