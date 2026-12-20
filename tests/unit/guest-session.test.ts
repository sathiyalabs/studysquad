import { describe, expect, it } from 'vitest';
import { cleanGuestName, DEFAULT_GUEST_NAME, isValidGuestId, newGuestId } from '@/lib/guest-session';
import { resolveRouteAccess } from '@/lib/supabase/middleware';

describe('guest visits', () => {
  it('makes a random guest id in a strict format', () => {
    const a = newGuestId();
    const b = newGuestId();
    expect(isValidGuestId(a)).toBe(true);
    expect(a).not.toBe(b);
    expect(isValidGuestId('guest-<script>')).toBe(false);
    expect(isValidGuestId('guest-123')).toBe(false);
    expect(isValidGuestId(undefined)).toBe(false);
  });

  it('cleans names and falls back to a default', () => {
    expect(cleanGuestName('  Priya  R. ')).toBe('Priya R.');
    expect(cleanGuestName('<script>alert(1)</script>')).toBe('scriptalert1script');
    expect(cleanGuestName('')).toBe(DEFAULT_GUEST_NAME);
    expect(cleanGuestName(42)).toBe(DEFAULT_GUEST_NAME);
    expect(cleanGuestName('a'.repeat(100))).toHaveLength(40);
  });

  it('lets a guest reach app pages the same way a session does', () => {
    expect(resolveRouteAccess({ pathname: '/dashboard', isConfigured: false, isAuthenticated: false, hasCampusSession: true })).toBe('allow');
    expect(resolveRouteAccess({ pathname: '/dashboard', isConfigured: false, isAuthenticated: false, hasCampusSession: false })).toBe('redirect_login');
  });
});
