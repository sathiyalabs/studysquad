import { GUEST_COOKIE, isValidGuestId } from '@/lib/guest-session';
import { NextResponse, type NextRequest } from 'next/server';
import {
  isLocalhostRequest,
  verifyCampusSessionToken,
} from '@/lib/campus-otp';

const PROTECTED_PREFIXES = ['/dashboard', '/room', '/common-room'];
const CAMPUS_SESSION_COOKIE = 'studysquad_campus_session';

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function buildLoginRedirectUrl(requestUrl: URL): URL {
  const redirectUrl = new URL('/sign-in', requestUrl.origin);
  const intendedPath = `${requestUrl.pathname}${requestUrl.search}`;
  redirectUrl.searchParams.set('next', intendedPath);
  return redirectUrl;
}

export async function hasValidCampusSessionCookie(
  token: string | undefined,
  allowLocalFallback = false
): Promise<boolean> {
  return (await verifyCampusSessionToken(token, allowLocalFallback)) !== null;
}

export function resolveRouteAccess(params: {
  pathname: string;
  isConfigured: boolean;
  isAuthenticated: boolean;
  hasCampusSession?: boolean;
}): 'allow' | 'redirect_login' {
  if (!isProtectedPath(params.pathname)) {
    return 'allow';
  }
  return params.hasCampusSession ? 'allow' : 'redirect_login';
}

export async function updateSession(request: NextRequest) {
  const campusToken = request.cookies.get(CAMPUS_SESSION_COOKIE)?.value;
  const hasCampusSession =
    (await hasValidCampusSessionCookie(campusToken, isLocalhostRequest(request))) ||
    isValidGuestId(request.cookies.get(GUEST_COOKIE)?.value);
  const decision = resolveRouteAccess({
    pathname: request.nextUrl.pathname,
    isConfigured: false,
    isAuthenticated: false,
    hasCampusSession,
  });

  if (decision === 'redirect_login') {
    const loginUrl = buildLoginRedirectUrl(request.nextUrl);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next({ request });
}
