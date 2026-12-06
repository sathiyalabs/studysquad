import { describe, expect, it } from 'vitest';
import {
  buildLoginRedirectUrl,
  hasValidCampusSessionCookie,
  isProtectedPath,
  resolveRouteAccess,
} from '@/lib/supabase/middleware';

describe('Auth Middleware Protection & Redirect Flow', () => {
  it('identifies protected /dashboard, /room/*, and /common-room routes', () => {
    expect(isProtectedPath('/dashboard')).toBe(true);
    expect(isProtectedPath('/room/SEM1-9X4')).toBe(true);
    expect(isProtectedPath('/common-room')).toBe(true);
    expect(isProtectedPath('/')).toBe(false);
    expect(isProtectedPath('/auth/callback')).toBe(false);
  });

  it('redirects unverified users to / with ?next= preserving intended route', () => {
    const decision = resolveRouteAccess({
      pathname: '/room/SEM1-9X4',
      isConfigured: false,
      isAuthenticated: false,
      hasCampusSession: false,
    });
    expect(decision).toBe('redirect_login');

    const redirectUrl = buildLoginRedirectUrl(
      new URL('http://localhost:3000/common-room')
    );
    expect(redirectUrl.pathname).toBe('/');
    expect(redirectUrl.searchParams.get('next')).toBe('/common-room');
  });

  it('allows verified universal Campus OTP session or Supabase authenticated users', () => {
    const encoded = Buffer.from(
      JSON.stringify({ email: 'alex.chen@gmail.com', verifiedAt: 1700000000000 })
    ).toString('base64url');
    expect(hasValidCampusSessionCookie(`${encoded}.validSignatureHere123`)).toBe(true);
    expect(hasValidCampusSessionCookie('invalid')).toBe(false);

    expect(
      resolveRouteAccess({
        pathname: '/common-room',
        isConfigured: false,
        isAuthenticated: false,
        hasCampusSession: true,
      })
    ).toBe('allow');

    expect(
      resolveRouteAccess({
        pathname: '/dashboard',
        isConfigured: true,
        isAuthenticated: true,
        hasCampusSession: false,
      })
    ).toBe('allow');
  });
});
