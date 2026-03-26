import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock Sidebar
vi.mock('@/components/organisms/Sidebar', () => ({
  Sidebar: () => <div data-testid="sidebar" />,
}));

// Mock Providers (passes through children)
vi.mock('./providers', () => ({
  Providers: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Mock SpaceGuard so we can test layout structure independently
vi.mock('./space-guard', () => ({
  SpaceGuard: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import AppLayout from './layout';

describe('AppLayout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders children within the layout', () => {
    render(
      <AppLayout>
        <div data-testid="child-content">Hello</div>
      </AppLayout>
    );
    expect(screen.getByTestId('child-content')).toBeInTheDocument();
  });

  it('renders the Sidebar component', () => {
    render(
      <AppLayout>
        <div />
      </AppLayout>
    );
    expect(screen.getByTestId('sidebar')).toBeInTheDocument();
  });

  it('main content area has flex-1 class', () => {
    render(
      <AppLayout>
        <div />
      </AppLayout>
    );
    const main = screen.getByRole('main');
    expect(main.className).toContain('flex-1');
  });

  it('outermost wrapper has min-h-screen and flex classes', () => {
    render(
      <AppLayout>
        <div />
      </AppLayout>
    );
    const sidebar = screen.getByTestId('sidebar');
    const wrapper = sidebar.parentElement!;
    expect(wrapper.className).toContain('min-h-screen');
    expect(wrapper.className).toContain('flex');
  });

  it('main content area has light background', () => {
    render(
      <AppLayout>
        <div />
      </AppLayout>
    );
    const main = screen.getByRole('main');
    expect(main.className).toContain('bg-white');
  });

  it('main content area has consistent padding', () => {
    render(
      <AppLayout>
        <div />
      </AppLayout>
    );
    const main = screen.getByRole('main');
    expect(main.className).toMatch(/p-\d/);
  });
});
