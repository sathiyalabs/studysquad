import { NextResponse } from 'next/server';
import {
  CAMPUS_SESSION_COOKIE,
  checkIpRateLimit,
  extractClientIp,
  hasCampusSessionSecret,
  isLocalhostRequest,
  signCampusSessionToken,
  verifyRequestOrigin,
} from '@/lib/campus-otp';
import { buildGuestSession } from '@/lib/guest-session';

/**
 * Starts a guest visit: a signed session cookie with no email or account behind it.
 * Everything a guest makes stays in their own browser; nothing is stored on the server.
 */
export async function POST(request: Request) {
  if (!verifyRequestOrigin(request)) {
    return NextResponse.json({ ok: false, error: 'This request came from another site.' }, { status: 403 });
  }

  const allowLocalFallback = isLocalhostRequest(request);
  if (!hasCampusSessionSecret(allowLocalFallback)) {
    return NextResponse.json(
      { ok: false, error: 'Guest visits aren’t switched on for this copy of StudySquad yet.' },
      { status: 503 }
    );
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

  const session = buildGuestSession({ name: body.name, gender: body.gender });
  const token = await signCampusSessionToken(session, allowLocalFallback);
  const response = NextResponse.json({ ok: true, session });
  const isHttps =
    new URL(request.url).protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';
  response.cookies.set(CAMPUS_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
    secure: isHttps,
  });
  return response;
}
