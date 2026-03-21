import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SidePanel } from '../SidePanel';

describe('SidePanel', () => {
  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <SidePanel isOpen={false} onClose={vi.fn()}>
        Panel Content
      </SidePanel>
    );
    expect(container.querySelector('[data-testid="side-panel"]')).toBeNull();
  });

  it('renders panel content when isOpen is true', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()}>
        Panel Content
      </SidePanel>
    );
    expect(screen.getByText('Panel Content')).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <SidePanel isOpen={true} onClose={onClose}>
        Content
      </SidePanel>
    );
    await user.click(screen.getByRole('button', { name: 'Close panel' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('calls onClose when backdrop is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <SidePanel isOpen={true} onClose={onClose}>
        Content
      </SidePanel>
    );
    // The backdrop is the first child of the fixed container
    const panel = screen.getByTestId('side-panel');
    const backdrop = panel.firstChild as HTMLElement;
    await user.click(backdrop);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('applies half-width variant class when variant="half"', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()} variant="half">
        Content
      </SidePanel>
    );
    const panel = screen.getByTestId('side-panel');
    // The inner panel div should have w-1/2 class
    const innerPanel = panel.querySelector('.w-1\\/2');
    expect(innerPanel).not.toBeNull();
  });

  it('panel body has overflow-y auto styling', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()}>
        Content
      </SidePanel>
    );
    const panel = screen.getByTestId('side-panel');
    const body = panel.querySelector('.overflow-y-auto');
    expect(body).not.toBeNull();
  });

  it('renders title when provided', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()} title="My Panel">
        Content
      </SidePanel>
    );
    expect(screen.getByText('My Panel')).toBeInTheDocument();
  });

  it('uses light theme — white background', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()}>
        Content
      </SidePanel>
    );
    const panel = screen.getByTestId('side-panel');
    const surface = panel.querySelector('.bg-white');
    expect(surface).not.toBeNull();
  });

  it('header has border-bottom separator', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()} title="Test">
        Content
      </SidePanel>
    );
    // Header is the direct parent of the title
    const header = screen.getByText('Test').closest('div[style]');
    expect(header).not.toBeNull();
    expect(header?.getAttribute('style')).toContain('border-bottom');
  });
});
