export const DEFAULT_GUEST_NAME = 'Guest scholar';

/**
 * Guest visits use their own cookie, holding only a random id. It is not signed because it
 * grants nothing on the server: a guest's work lives in their browser, and no API trusts it.
 * That keeps guest visits working even before CAMPUS_SESSION_SECRET is configured.
 */
export const GUEST_COOKIE = 'studysquad_guest';
const GUEST_ID_RE = /^guest-[a-f0-9]{12}$/;

export function newGuestId(): string {
  return `guest-${Array.from(globalThis.crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

export function isValidGuestId(value: string | undefined | null): value is string {
  return typeof value === 'string' && GUEST_ID_RE.test(value);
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
