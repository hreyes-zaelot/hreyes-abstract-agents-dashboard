import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SidePanel } from '../SidePanel';

describe('SidePanel', () => {
  it('Panel is in DOM but translated off-screen when closed', () => {
    render(
      <SidePanel isOpen={false} onClose={vi.fn()}>
        Panel Content
      </SidePanel>
    );
    const sidePanel = screen.getByTestId('side-panel');
    expect(sidePanel).toBeInTheDocument();
    const innerPanel = sidePanel.querySelector('.translate-x-full');
    expect(innerPanel).not.toBeNull();
  });

  it('Container has pointer-events-none when closed', () => {
    render(
      <SidePanel isOpen={false} onClose={vi.fn()}>
        Content
      </SidePanel>
    );
    expect(screen.getByTestId('side-panel')).toHaveClass('pointer-events-none');
  });

  it('Container has aria-hidden true when closed', () => {
    render(
      <SidePanel isOpen={false} onClose={vi.fn()}>
        Content
      </SidePanel>
    );
    expect(screen.getByTestId('side-panel')).toHaveAttribute(
      'aria-hidden',
      'true'
    );
  });

  it('Backdrop has zero opacity when closed', () => {
    render(
      <SidePanel isOpen={false} onClose={vi.fn()}>
        Content
      </SidePanel>
    );
    const sidePanel = screen.getByTestId('side-panel');
    const backdrop = sidePanel.querySelector('.opacity-0');
    expect(backdrop).not.toBeNull();
  });

  it('Renders panel content when isOpen is true', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()}>
        Panel Content
      </SidePanel>
    );
    expect(screen.getByText('Panel Content')).toBeInTheDocument();
    const sidePanel = screen.getByTestId('side-panel');
    const innerPanel = sidePanel.querySelector('.translate-x-0');
    expect(innerPanel).not.toBeNull();
  });

  it('Container has pointer-events-auto when open', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()}>
        Content
      </SidePanel>
    );
    expect(screen.getByTestId('side-panel')).toHaveClass('pointer-events-auto');
  });

  it('Container has aria-hidden false when open', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()}>
        Content
      </SidePanel>
    );
    expect(screen.getByTestId('side-panel')).toHaveAttribute(
      'aria-hidden',
      'false'
    );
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
    const sidePanel = screen.getByTestId('side-panel');
    const backdrop = sidePanel.firstChild as HTMLElement;
    await user.click(backdrop);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('Applies half-width variant class when variant="half"', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()} variant="half">
        Content
      </SidePanel>
    );
    const sidePanel = screen.getByTestId('side-panel');
    const innerPanel = sidePanel.querySelector('.w-1\\/2');
    expect(innerPanel).not.toBeNull();
  });

  it('Panel content is scrollable', () => {
    render(
      <SidePanel isOpen={true} onClose={vi.fn()}>
        Content
      </SidePanel>
    );
    const sidePanel = screen.getByTestId('side-panel');
    const body = sidePanel.querySelector('.overflow-y-auto');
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
    const sidePanel = screen.getByTestId('side-panel');
    const surface = sidePanel.querySelector('.bg-white');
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

  it('Panel has transform transition classes in both open and closed states', () => {
    const { rerender } = render(
      <SidePanel isOpen={false} onClose={vi.fn()}>
        Content
      </SidePanel>
    );
    let sidePanel = screen.getByTestId('side-panel');
    expect(sidePanel.querySelector('.transition-transform')).not.toBeNull();

    rerender(
      <SidePanel isOpen={true} onClose={vi.fn()}>
        Content
      </SidePanel>
    );
    sidePanel = screen.getByTestId('side-panel');
    expect(sidePanel.querySelector('.transition-transform')).not.toBeNull();
  });

  it('Backdrop has opacity transition classes in both open and closed states', () => {
    const { rerender } = render(
      <SidePanel isOpen={false} onClose={vi.fn()}>
        Content
      </SidePanel>
    );
    let sidePanel = screen.getByTestId('side-panel');
    let backdrop = sidePanel.querySelector('.transition-opacity');
    expect(backdrop).not.toBeNull();
    expect(backdrop).toHaveClass('opacity-0');

    rerender(
      <SidePanel isOpen={true} onClose={vi.fn()}>
        Content
      </SidePanel>
    );
    sidePanel = screen.getByTestId('side-panel');
    backdrop = sidePanel.querySelector('.transition-opacity');
    expect(backdrop).not.toBeNull();
    expect(backdrop).not.toHaveClass('opacity-0');
  });
});
