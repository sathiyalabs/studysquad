import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseEnv, isSupabaseConfigured } from '@/lib/env';

const PROTECTED_PREFIXES = ['/dashboard', '/room', '/common-room'];
const CAMPUS_SESSION_COOKIE = 'studysquad_campus_session';

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function buildLoginRedirectUrl(requestUrl: URL): URL {
  const redirectUrl = new URL('/', requestUrl.origin);
  const intendedPath = `${requestUrl.pathname}${requestUrl.search}`;
  redirectUrl.searchParams.set('next', intendedPath);
  return redirectUrl;
}

export function hasValidCampusSessionCookie(token: string | undefined): boolean {
  if (!token || !token.includes('.')) return false;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig || sig.length < 16) return false;
  try {
    const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const jsonStr =
      typeof atob === 'function'
        ? atob(normalized)
        : Buffer.from(encoded, 'base64url').toString('utf8');
    const payload = JSON.parse(jsonStr) as { email?: string; verifiedAt?: number };
    const cleanEmail = payload?.email?.trim().toLowerCase() ?? '';
    return Boolean(
      cleanEmail &&
        /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(cleanEmail) &&
        typeof payload.verifiedAt === 'number'
    );
  } catch {
    return false;
  }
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
  if (params.hasCampusSession) {
    return 'allow';
  }
  if (!params.isConfigured) {
    return 'redirect_login';
  }
  return params.isAuthenticated ? 'allow' : 'redirect_login';
}

export async function updateSession(request: NextRequest) {
  const campusToken = request.cookies.get(CAMPUS_SESSION_COOKIE)?.value;
  const hasCampusSession = hasValidCampusSessionCookie(campusToken);

  if (!isSupabaseConfigured()) {
    const decision = resolveRouteAccess({
      pathname: request.nextUrl.pathname,
      isConfigured: false,
      isAuthenticated: false,
      hasCampusSession,
    });
    if (decision === 'redirect_login') {
      return NextResponse.redirect(buildLoginRedirectUrl(request.nextUrl));
    }
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });
  const { url, anonKey } = getSupabaseEnv();

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const decision = resolveRouteAccess({
    pathname: request.nextUrl.pathname,
    isConfigured: true,
    isAuthenticated: Boolean(user),
    hasCampusSession,
  });

  if (decision === 'redirect_login') {
    const loginUrl = buildLoginRedirectUrl(request.nextUrl);
    return NextResponse.redirect(loginUrl);
  }

  return supabaseResponse;
}
