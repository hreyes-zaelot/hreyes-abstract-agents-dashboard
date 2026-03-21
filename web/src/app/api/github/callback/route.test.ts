import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('GET /api/github/callback', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('redirects to /settings?error=missing_params when code is missing', async () => {
    const req = new NextRequest(
      'http://localhost:3000/api/github/callback?state=abc'
    );
    const res = await GET(req);
    const location = res.headers.get('location') ?? '';
    expect(location).toContain('/settings?error=missing_params');
  });

  it('redirects to /settings?error=missing_params when state is missing', async () => {
    const req = new NextRequest(
      'http://localhost:3000/api/github/callback?code=abc'
    );
    const res = await GET(req);
    const location = res.headers.get('location') ?? '';
    expect(location).toContain('/settings?error=missing_params');
  });

  it('redirects to /login when auth cookie is missing', async () => {
    const req = new NextRequest(
      'http://localhost:3000/api/github/callback?code=abc&state=xyz'
    );
    const res = await GET(req);
    const location = res.headers.get('location') ?? '';
    expect(location).toContain('/login');
  });

  it('redirects to /settings?error=connect_failed when backend returns error', async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });
    const req = new NextRequest(
      'http://localhost:3000/api/github/callback?code=abc&state=xyz',
      { headers: { cookie: 'specrun-auth-token=test_token' } }
    );
    const res = await GET(req);
    const location = res.headers.get('location') ?? '';
    expect(location).toContain('/settings?error=connect_failed');
  });

  it('redirects to /settings on successful backend response', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, status: 200 });
    const req = new NextRequest(
      'http://localhost:3000/api/github/callback?code=abc&state=xyz',
      { headers: { cookie: 'specrun-auth-token=test_token' } }
    );
    const res = await GET(req);
    const location = res.headers.get('location') ?? '';
    const url = new URL(location);
    expect(url.pathname).toBe('/settings');
    expect(url.search).toBe('');
  });

  it('forwards Authorization Bearer header to backend', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true });
    const req = new NextRequest(
      'http://localhost:3000/api/github/callback?code=test_code&state=test_state',
      { headers: { cookie: 'specrun-auth-token=my_jwt' } }
    );
    await GET(req);
    expect(mockFetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer my_jwt' }),
      })
    );
  });

  it('forwards code and state as query params to backend', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true });
    const req = new NextRequest(
      'http://localhost:3000/api/github/callback?code=test_code&state=test_state',
      { headers: { cookie: 'specrun-auth-token=jwt_token' } }
    );
    await GET(req);
    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain('code=test_code');
    expect(calledUrl).toContain('state=test_state');
  });
});
