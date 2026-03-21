import { type NextRequest, NextResponse } from 'next/server';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');

  if (!code || !state) {
    return NextResponse.redirect(
      new URL('/settings?error=missing_params', request.url)
    );
  }

  const token = request.cookies.get('specrun-auth-token')?.value;
  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const backendUrl = `${API_URL}/api/github/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`;
  const res = await fetch(backendUrl, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    return NextResponse.redirect(
      new URL('/settings?error=connect_failed', request.url)
    );
  }

  return NextResponse.redirect(new URL('/settings', request.url));
}
