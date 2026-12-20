import { NextResponse } from 'next/server';
import { checkIpRateLimit, extractClientIp, verifyRequestOrigin } from '@/lib/campus-otp';
import { cleanGuestName, GUEST_COOKIE, newGuestId } from '@/lib/guest-session';

/**
 * Starts a guest visit: a cookie with a random id and no email or account behind it.
 * Everything a guest makes stays in their own browser; nothing is stored on the server,
 * and no API treats a guest as signed in. That's why it needs no session secret.
 */
export async function POST(request: Request) {
  if (!verifyRequestOrigin(request)) {
    return NextResponse.json({ ok: false, error: 'This request came from another site.' }, { status: 403 });
  }

  const limit = checkIpRateLimit(extractClientIp(request), Date.now(), 'verify');
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: `Too many tries. Please wait ${limit.retryAfterSec} seconds.` },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
    );
  }

  let body: { name?: unknown; gender?: unknown } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    // An empty body is fine: the guest gets the default name.
  }

  const id = newGuestId();
  const session = {
    guest: true as const,
    name: cleanGuestName(body.name),
    gender: body.gender === 'male' ? ('male' as const) : ('female' as const),
  };
  const response = NextResponse.json({ ok: true, session });
  const isHttps =
    new URL(request.url).protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';
  response.cookies.set(GUEST_COOKIE, id, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
    secure: isHttps,
  });
  return response;
}
