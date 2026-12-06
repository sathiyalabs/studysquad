import { describe, expect, it } from 'vitest';
import {
  buildLoginRedirectUrl,
  hasValidCampusSessionCookie,
  isProtectedPath,
  resolveRouteAccess,
} from '@/lib/supabase/middleware';
import { sanitizeNextPath } from '@/lib/auth-redirect';
import { signCampusSessionToken } from '@/lib/campus-otp';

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

  it('defaults post-auth navigation to the Common Room and rejects external destinations', () => {
    expect(sanitizeNextPath(null)).toBe('/common-room');
    expect(sanitizeNextPath('/dashboard')).toBe('/dashboard');
    expect(sanitizeNextPath('/common-room?floor=1')).toBe('/common-room?floor=1');
    expect(sanitizeNextPath('//example.com')).toBe('/common-room');
    expect(sanitizeNextPath('/\\example.com')).toBe('/common-room');
    expect(sanitizeNextPath('/common-room\r\nSet-Cookie: x')).toBe('/common-room');
  });

  it('allows only a valid signed Gmail Campus session on protected routes', () => {
    const token = signCampusSessionToken({
      email: 'alex.chen@gmail.com',
      name: 'Alex',
      gender: 'male',
      verifiedAt: Date.now(),
    });
    expect(hasValidCampusSessionCookie(token)).toBe(true);
    expect(hasValidCampusSessionCookie(`${token}tampered`)).toBe(false);
    expect(hasValidCampusSessionCookie('invalid')).toBe(false);
    expect(
      hasValidCampusSessionCookie(
        signCampusSessionToken({
          email: 'alex@outlook.com',
          name: 'Alex',
          gender: 'male',
          verifiedAt: Date.now(),
        })
      )
    ).toBe(false);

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
    ).toBe('redirect_login');
  });
});
