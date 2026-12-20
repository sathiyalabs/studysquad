import type { CampusSessionPayload } from '@/lib/campus-otp';
import type { AvatarGender } from '@/lib/types';

/** Guests get an address on the reserved .invalid domain, so it can never reach a real inbox. */
export const GUEST_EMAIL_DOMAIN = 'guest.invalid';
export const DEFAULT_GUEST_NAME = 'Guest scholar';

export function isGuestEmail(email: string | null | undefined): boolean {
  return typeof email === 'string' && email.toLowerCase().endsWith(`@${GUEST_EMAIL_DOMAIN}`);
}

export function cleanGuestName(raw: unknown): string {
  if (typeof raw !== 'string') return DEFAULT_GUEST_NAME;
  // Letters, numbers, spaces and simple punctuation only; collapse whitespace.
  const cleaned = raw
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N} .'-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
  return cleaned || DEFAULT_GUEST_NAME;
}

export function buildGuestSession(input: { name?: unknown; gender?: unknown }, now = Date.now()): CampusSessionPayload {
  const id = Array.from(globalThis.crypto.getRandomValues(new Uint8Array(6)), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');
  const gender: AvatarGender = input.gender === 'male' ? 'male' : 'female';
  return {
    email: `guest-${id}@${GUEST_EMAIL_DOMAIN}`,
    name: cleanGuestName(input.name),
    gender,
    verifiedAt: now,
    guest: true,
  };
}
