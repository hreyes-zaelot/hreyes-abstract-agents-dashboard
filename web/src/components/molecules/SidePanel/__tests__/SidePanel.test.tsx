import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SidePanel } from '../SidePanel';

describe('SidePanel', () => {
  it('Renders nothing when isOpen is false', () => {
    const { container } = render(
      <SidePanel isOpen={false} onClose={vi.fn()}>
        Panel Content
      </SidePanel>
    );
    expect(container.querySelector('[data-testid="side-panel"]')).toBeNull();
  });

  it('Renders panel content when isOpen is true', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()}>
        Panel Content
      </SidePanel>
    );
    expect(screen.getByText('Panel Content')).toBeInTheDocument();
  });

  it('Calls onClose when close button is clicked', async () => {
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

  it('Calls onClose when backdrop is clicked', async () => {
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

  it('Applies half-width variant class when variant="half"', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()} variant="half">
        Content
      </SidePanel>
    );
    const panel = screen.getByTestId('side-panel');
    const innerPanel = panel.querySelector('.w-1\\/2');
    expect(innerPanel).not.toBeNull();
  });

  it('Panel content is scrollable', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()}>
        Content
      </SidePanel>
    );
    const panel = screen.getByTestId('side-panel');
    const body = panel.querySelector('.overflow-y-auto');
    expect(body).not.toBeNull();
  });

  it('Renders title when provided', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()} title="My Panel">
        Content
      </SidePanel>
    );
    expect(screen.getByText('My Panel')).toBeInTheDocument();
  });

  it('Uses light theme — white background', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()}>
        Content
      </SidePanel>
    );
    const panel = screen.getByTestId('side-panel');
    const surface = panel.querySelector('.bg-white');
    expect(surface).not.toBeNull();
  });

  it('Header has border-bottom separator', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()} title="Test">
        Content
      </SidePanel>
    );
    const header = screen.getByText('Test').closest('div[style]');
    expect(header).not.toBeNull();
    expect(header?.getAttribute('style')).toContain('border-bottom');
  });

  it('Panel has slide-in transform transition', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()}>
        Content
      </SidePanel>
    );
    const panel = screen.getByTestId('side-panel');
    // Inner panel div should have transition-transform class
    const innerPanel = panel.querySelector('.transition-transform');
    expect(innerPanel).not.toBeNull();
    expect(innerPanel?.className).toContain('duration-normal');
    expect(innerPanel?.className).toContain('ease-out-quart');
  });

  it('Backdrop has opacity transition', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()}>
        Content
      </SidePanel>
    );
    const panel = screen.getByTestId('side-panel');
    const backdrop = panel.querySelector('.transition-opacity');
    expect(backdrop).not.toBeNull();
  });
});
