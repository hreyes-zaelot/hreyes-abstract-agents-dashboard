import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import Layout from './layout';

vi.mock('@/components/organisms/Sidebar', () => ({
  Sidebar: () => <div data-testid="sidebar" />,
}));

vi.mock('./providers', () => ({
  Providers: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('App layout', () => {
  it('renders children within the layout', () => {
    render(
      <Layout>
        <div>App Content</div>
      </Layout>
    );
    expect(screen.getByText('App Content')).toBeInTheDocument();
  });

  it('renders a container with min-height full screen and row direction', () => {
    const { container } = render(
      <Layout>
        <div>child</div>
      </Layout>
    );
    const wrapper = container.firstElementChild;
    expect(wrapper).toHaveClass('min-h-screen');
    expect(wrapper).toHaveClass('flex');
    expect(wrapper).toHaveClass('flex-row');
  });

  it('renders the Sidebar component', () => {
    render(
      <Layout>
        <div>child</div>
      </Layout>
    );
    expect(screen.getByTestId('sidebar')).toBeInTheDocument();
  });

  it('renders children in the main content area alongside the sidebar', () => {
    render(
      <Layout>
        <div>Page Content</div>
      </Layout>
    );
    const main = screen.getByRole('main');
    expect(main).toHaveTextContent('Page Content');
    expect(main).toHaveClass('flex-1');
  });

  it('main content area fills remaining space', () => {
    render(
      <Layout>
        <div>child</div>
      </Layout>
    );
    const main = screen.getByRole('main');
    expect(main).toHaveClass('flex-1');
  });

  it('main content area has light background', () => {
    render(
      <Layout>
        <div>child</div>
      </Layout>
    );
    const main = screen.getByRole('main');
    expect(main).toHaveClass('bg-white');
  });

  it('main content area has consistent padding', () => {
    render(
      <Layout>
        <div>child</div>
      </Layout>
    );
    const main = screen.getByRole('main');
    expect(main).toHaveClass('p-6');
  });
});
