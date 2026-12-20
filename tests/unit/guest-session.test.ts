import { describe, expect, it } from 'vitest';
import { buildGuestSession, cleanGuestName, DEFAULT_GUEST_NAME, isGuestEmail } from '@/lib/guest-session';
import { isValidCampusEmail, signCampusSessionToken, verifyCampusSessionToken } from '@/lib/campus-otp';

describe('guest visits', () => {
  it('builds a signed-session payload that can never reach a real inbox', async () => {
    const session = buildGuestSession({ name: '  Priya  R. ', gender: 'female' });
    expect(session.guest).toBe(true);
    expect(session.name).toBe('Priya R.');
    expect(isGuestEmail(session.email)).toBe(true);
    expect(session.email.endsWith('@guest.invalid')).toBe(true);
    expect(isValidCampusEmail(session.email)).toBe(true);

    const token = await signCampusSessionToken(session);
    const verified = await verifyCampusSessionToken(token);
    expect(verified?.guest).toBe(true);
    expect(verified?.email).toBe(session.email);
  });

  it('gives each guest a different address', () => {
    const a = buildGuestSession({});
    const b = buildGuestSession({});
    expect(a.email).not.toBe(b.email);
  });

  it('cleans names and falls back to a default', () => {
    expect(cleanGuestName('<script>alert(1)</script>')).toBe('scriptalert1script');
    expect(cleanGuestName('')).toBe(DEFAULT_GUEST_NAME);
    expect(cleanGuestName(42)).toBe(DEFAULT_GUEST_NAME);
    expect(cleanGuestName('a'.repeat(100))).toHaveLength(40);
    expect(buildGuestSession({ gender: 'robot' }).gender).toBe('female');
    expect(buildGuestSession({ gender: 'male' }).gender).toBe('male');
  });
});
