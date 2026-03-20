import { describe, expect, it, vi } from 'vitest';
import Home from './page';

vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('NEXT_REDIRECT');
  }),
}));

describe('Home page', () => {
  it('redirects to /login', async () => {
    const { redirect } = await import('next/navigation');
    try {
      Home();
    } catch {
      // redirect throws in Next.js
    }
    expect(redirect).toHaveBeenCalledWith('/login');
  });
});
