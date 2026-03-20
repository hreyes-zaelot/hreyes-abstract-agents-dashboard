import { NextRequest, NextResponse } from 'next/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/server', async () => {
  const actual =
    await vi.importActual<typeof import('next/server')>('next/server');

  const mockRedirect = vi.fn(
    (url: URL | string) =>
      ({ type: 'redirect', url: url.toString() }) as unknown as NextResponse
  );
  const mockNext = vi.fn(() => ({ type: 'next' }) as unknown as NextResponse);

  return {
    ...actual,
    NextResponse: {
      ...actual.NextResponse,
      redirect: mockRedirect,
      next: mockNext,
    },
  };
});

const makeRequest = (pathname: string, cookieValue?: string): NextRequest => {
  const url = `http://localhost:3000${pathname}`;
  const req = new NextRequest(url);
  if (cookieValue !== undefined) {
    req.cookies.set('specrun-auth-token', cookieValue);
  }
  return req;
};

describe('middleware', () => {
  it('unauthenticated request to /specs redirects to /login', async () => {
    const { middleware } = await import('./middleware');
    const req = makeRequest('/specs');
    middleware(req);
    expect(NextResponse.redirect).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: '/login' })
    );
  });

  it('unauthenticated request to /login passes through', async () => {
    const { middleware } = await import('./middleware');
    const req = makeRequest('/login');
    middleware(req);
    expect(NextResponse.next).toHaveBeenCalled();
  });

  it('unauthenticated request to /create-user passes through', async () => {
    const { middleware } = await import('./middleware');
    const req = makeRequest('/create-user');
    middleware(req);
    expect(NextResponse.next).toHaveBeenCalled();
  });

  it('authenticated request to /login redirects to /specs', async () => {
    const { middleware } = await import('./middleware');
    const req = makeRequest('/login', 'sometoken');
    middleware(req);
    expect(NextResponse.redirect).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: '/specs' })
    );
  });

  it('authenticated request to /create-user redirects to /specs', async () => {
    const { middleware } = await import('./middleware');
    const req = makeRequest('/create-user', 'sometoken');
    middleware(req);
    expect(NextResponse.redirect).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: '/specs' })
    );
  });

  it('authenticated request to /specs passes through', async () => {
    const { middleware } = await import('./middleware');
    const req = makeRequest('/specs', 'sometoken');
    middleware(req);
    expect(NextResponse.next).toHaveBeenCalled();
  });
});
