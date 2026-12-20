import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { sanitizeNextPath } from '@/lib/auth-redirect';
import {
  CAMPUS_SESSION_COOKIE,
  CAMPUS_SESSION_TTL_MS,
  hasCampusSessionSecret,
  isLocalhostRequest,
  signCampusSessionToken,
} from '@/lib/campus-otp';
import { buildGoogleCampusSession, isGoogleSignInEnabled } from '@/lib/google-auth';

/**
 * Google OAuth comes back here with ?code=…  We exchange the code with Supabase (PKCE), read the
 * verified Google account, and give the browser the same signed StudySquad session cookie that the
 * email-code sign-in uses, so the rest of the app works the same either way.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const { searchParams, origin } = url;
  const code = searchParams.get('code');
  const nextPath = sanitizeNextPath(searchParams.get('next'), '/dashboard');
  const failure = (reason: string) =>
    NextResponse.redirect(`${origin}/sign-in?error=${encodeURIComponent(reason)}&next=${encodeURIComponent(nextPath)}`);

  if (searchParams.get('error')) {
    return failure('google_cancelled');
  }
  if (!isGoogleSignInEnabled()) {
    return failure('google_not_configured');
  }
  const allowLocalFallback = isLocalhostRequest(request);
  if (!hasCampusSessionSecret(allowLocalFallback)) {
    return failure('session_not_configured');
  }
  if (!code) {
    return failure('google_failed');
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) {
      return failure('google_failed');
    }
    const session = buildGoogleCampusSession(data.user, searchParams.get('g'));
    if (!session) {
      return failure('google_email_unverified');
    }
    const token = await signCampusSessionToken(session, allowLocalFallback);
    const response = NextResponse.redirect(`${origin}${nextPath}`);
    response.cookies.set(CAMPUS_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: Math.floor(CAMPUS_SESSION_TTL_MS / 1000),
      secure: url.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https',
    });
    return response;
  } catch {
    return failure('google_failed');
  }
}
