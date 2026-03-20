import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import RootLayout from './layout';

vi.mock('next/font/google', () => ({
  Inter: () => ({ className: 'mock-inter' }),
}));

describe('RootLayout', () => {
  it('renders html element with lang attribute set to "en"', () => {
    render(
      <RootLayout>
        <div>Test Child</div>
      </RootLayout>
    );
    expect(document.documentElement.lang).toBe('en');
  });

  it('renders a body element', () => {
    render(
      <RootLayout>
        <div>Test Child</div>
      </RootLayout>
    );
    expect(document.body).toBeTruthy();
  });

  it('renders children within the body', () => {
    render(
      <RootLayout>
        <div>Test Child</div>
      </RootLayout>
    );
    expect(document.body).toHaveTextContent('Test Child');
  });
});
