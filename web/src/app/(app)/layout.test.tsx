import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import Layout from './layout';

describe('App layout', () => {
  it('renders children within the layout', () => {
    render(
      <Layout>
        <div>App Content</div>
      </Layout>
    );
    expect(screen.getByText('App Content')).toBeInTheDocument();
  });

  it('renders a container with min-height full screen', () => {
    const { container } = render(
      <Layout>
        <div>child</div>
      </Layout>
    );
    const wrapper = container.firstElementChild;
    expect(wrapper).toHaveClass('min-h-screen');
    expect(wrapper).toHaveClass('flex');
    expect(wrapper).toHaveClass('flex-col');
  });
});
