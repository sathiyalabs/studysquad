import type { AvatarGender } from '@/lib/types';

export const CAMPUS_SESSION_COOKIE = 'studysquad_campus_session';
export const CAMPUS_OTP_CHALLENGE_COOKIE = 'ss_otp_challenge';
export const OTP_TTL_MS = 5 * 60 * 1000;
export const CAMPUS_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const OTP_COOLDOWN_MS = 30 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const IP_RATE_WINDOW_MS = 5 * 60 * 1000;
export const IP_RATE_MAX_REQUESTS = 10;
export const EMAIL_RATE_MAX_REQUESTS = 5;

const LOCAL_SESSION_SECRET =
  'StudySquad-localhost-only-session-signing-key-v1-not-for-deployment';
const globalForOtp = globalThis as typeof globalThis & {
  __studysquadOtpStore?: Map<string, OtpRecord>;
  __studysquadRateStore?: Map<string, number[]>;
  __studysquadSpentOtpNonces?: Map<string, number>;
  __studysquadDevSessionSecret?: string;
  __studysquadLocalSecretWarningShown?: boolean;
};

interface OtpChallengePayload {
  emailHash: string;
  codeHash: string;
  expiresAt: number;
  attempts: number;
  nonce: string;
  name: string;
  gender: AvatarGender;
}

export interface OtpRecord {
  email: string;
  name: string;
  gender: AvatarGender;
  codeHash: string;
  nonce: string;
  expiresAt: number;
  createdAt: number;
  attempts: number;
}

export interface CampusSessionPayload {
  email: string;
  name: string;
  gender: AvatarGender;
  verifiedAt: number;
}

function randomBytes(length: number): Uint8Array {
  return globalThis.crypto.getRandomValues(new Uint8Array(length));
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function encodeJson(value: unknown): string {
  return toBase64Url(new TextEncoder().encode(JSON.stringify(value)));
}

function decodeJson<T>(value: string): T {
  return JSON.parse(new TextDecoder().decode(fromBase64Url(value))) as T;
}

function randomIntBelow(limit: number): number {
  const ceiling = Math.floor(0x1_0000_0000 / limit) * limit;
  let value = 0;
  do {
    value = globalThis.crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
  } while (value >= ceiling);
  return value % limit;
}

function getSessionSecret(allowLocalFallback = false): string {
  const configured = process.env.CAMPUS_SESSION_SECRET?.trim();
  if (configured) {
    if (configured.length < 32) {
      throw new Error('CAMPUS_SESSION_SECRET must contain at least 32 characters.');
    }
    return configured;
  }

  if (process.env.NODE_ENV === 'test') {
    if (!globalForOtp.__studysquadDevSessionSecret) {
      globalForOtp.__studysquadDevSessionSecret = toBase64Url(randomBytes(32));
    }
    return globalForOtp.__studysquadDevSessionSecret;
  }

  if (allowLocalFallback) {
    if (!globalForOtp.__studysquadLocalSecretWarningShown) {
      console.warn(
        'CAMPUS_SESSION_SECRET is unset; using a localhost-only signing key. Configure it before exposing this server.'
      );
      globalForOtp.__studysquadLocalSecretWarningShown = true;
    }
    return LOCAL_SESSION_SECRET;
  }

  throw new Error('CAMPUS_SESSION_SECRET must be configured outside localhost.');
}

async function hmacBytes(value: string, secret: string): Promise<Uint8Array> {
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return new Uint8Array(
    await globalThis.crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value))
  );
}

async function verifyHmac(value: string, signature: string, secret: string): Promise<boolean> {
  try {
    const key = await globalThis.crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const signatureBytes = fromBase64Url(signature);
    const signatureBuffer = new ArrayBuffer(signatureBytes.length);
    new Uint8Array(signatureBuffer).set(signatureBytes);
    return await globalThis.crypto.subtle.verify(
      'HMAC',
      key,
      signatureBuffer,
      new TextEncoder().encode(value)
    );
  } catch {
    return false;
  }
}

function timingSafeEqual(a: string, b: string): boolean {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index++) {
    diff |= (left[index] ?? 0) ^ (right[index] ?? 0);
  }
  return diff === 0;
}

function getOtpStore(): Map<string, OtpRecord> {
  if (!globalForOtp.__studysquadOtpStore) {
    globalForOtp.__studysquadOtpStore = new Map();
  }
  return globalForOtp.__studysquadOtpStore;
}

function getRateStore(): Map<string, number[]> {
  if (!globalForOtp.__studysquadRateStore) {
    globalForOtp.__studysquadRateStore = new Map();
  }
  return globalForOtp.__studysquadRateStore;
}

// Nonces of OTPs that were used up (verified, locked out after too many wrong
// guesses, or replaced by a newer code). The signed challenge cookie is only a
// fallback for when the in-memory record is gone, so without this list an old
// cookie could be replayed to get a fresh set of guesses or a second session.
function getSpentNonceStore(): Map<string, number> {
  if (!globalForOtp.__studysquadSpentOtpNonces) {
    globalForOtp.__studysquadSpentOtpNonces = new Map();
  }
  return globalForOtp.__studysquadSpentOtpNonces;
}

function markOtpNonceSpent(nonce: string, expiresAt: number, nowMs: number): void {
  const spent = getSpentNonceStore();
  for (const [storedNonce, until] of spent) {
    if (until <= nowMs) spent.delete(storedNonce);
  }
  spent.set(nonce, expiresAt);
}

function isOtpNonceSpent(nonce: string): boolean {
  return getSpentNonceStore().has(nonce);
}

export function normalizeCampusEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidCampusEmail(email: string): boolean {
  return /^[a-zA-Z0-9._%+-]+@gmail\.com$/.test(normalizeCampusEmail(email));
}

export function isLocalhostRequest(request: Request): boolean {
  const hostname = new URL(request.url).hostname.toLowerCase();
  return ['localhost', '127.0.0.1', '::1', '[::1]'].includes(hostname);
}

export function hasCampusSessionSecret(allowLocalFallback = false): boolean {
  try {
    getSessionSecret(allowLocalFallback);
    return true;
  } catch {
    return false;
  }
}

function checkSlidingWindow(
  key: string,
  limit: number,
  nowMs: number = Date.now()
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const store = getRateStore();
  const windowStart = nowMs - IP_RATE_WINDOW_MS;
  const recent = (store.get(key) ?? []).filter((ts) => ts > windowStart);

  if (recent.length >= limit) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + IP_RATE_WINDOW_MS - nowMs) / 1000));
    store.set(key, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(nowMs);
  store.set(key, recent);
  return { allowed: true };
}

export function checkIpRateLimit(
  ip: string,
  nowMs: number = Date.now(),
  action: 'send' | 'verify' = 'send'
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const limit = action === 'send' ? IP_RATE_MAX_REQUESTS : 20;
  return checkSlidingWindow(`${action}:ip:${ip.trim() || 'unknown'}`, limit, nowMs);
}

export function checkEmailRateLimit(
  email: string,
  action: 'send' | 'verify' = 'send',
  nowMs: number = Date.now()
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  return checkSlidingWindow(
    `${action}:email:${normalizeCampusEmail(email)}`,
    action === 'send' ? EMAIL_RATE_MAX_REQUESTS : 15,
    nowMs
  );
}

export function verifyRequestOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (!origin || !host) return true;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    return originHost === host.toLowerCase();
  } catch {
    return false;
  }
}

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip')?.trim() || '127.0.0.1';
}

export async function hashOtp(
  otp: string,
  email: string,
  nonce: string,
  allowLocalFallback = false
): Promise<string> {
  const secret = getSessionSecret(allowLocalFallback);
  const digest = await hmacBytes(
    `otp:${normalizeCampusEmail(email)}:${nonce}:${otp}`,
    secret
  );
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function hashEmail(email: string, secret: string): Promise<string> {
  const digest = await hmacBytes(`email:${normalizeCampusEmail(email)}`, secret);
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function signChallenge(
  payload: OtpChallengePayload,
  secret: string
): Promise<string> {
  const encoded = encodeJson(payload);
  const signature = toBase64Url(await hmacBytes(encoded, secret));
  return `${encoded}.${signature}`;
}

export async function issueCampusOtp(params: {
  email: string;
  name: string;
  gender: AvatarGender;
  nowMs?: number;
  allowLocalFallback?: boolean;
}):
  Promise<
    | { ok: true; otp: string; expiresAt: number; nonce: string }
    | { ok: false; error: string; retryAfterSec?: number }
  > {
  const now = params.nowMs ?? Date.now();
  const email = normalizeCampusEmail(params.email);

  if (!isValidCampusEmail(email)) {
    return { ok: false, error: 'Enter a valid Gmail address, such as name@gmail.com.' };
  }

  const store = getOtpStore();
  for (const [storedEmail, record] of store) {
    if (record.expiresAt <= now) store.delete(storedEmail);
  }
  if (store.size >= 10_000 && !store.has(email)) {
    return { ok: false, error: 'Too many active verification requests. Try again shortly.' };
  }

  const existing = store.get(email);
  if (existing && now - existing.createdAt < OTP_COOLDOWN_MS) {
    const retryAfterSec = Math.ceil(
      (OTP_COOLDOWN_MS - (now - existing.createdAt)) / 1000
    );
    return {
      ok: false,
      error: `Please wait ${retryAfterSec}s before requesting a new code.`,
      retryAfterSec,
    };
  }

  if (existing) markOtpNonceSpent(existing.nonce, existing.expiresAt, now);

  const otp = randomIntBelow(1_000_000).toString().padStart(6, '0');
  const nonce = toBase64Url(randomBytes(16));
  const codeHash = await hashOtp(otp, email, nonce, params.allowLocalFallback);
  store.set(email, {
    email,
    name: params.name.trim() || 'Scholar',
    gender: params.gender,
    codeHash,
    nonce,
    expiresAt: now + OTP_TTL_MS,
    createdAt: now,
    attempts: 0,
  });
  return { ok: true, otp, expiresAt: now + OTP_TTL_MS, nonce };
}

export function discardCampusOtp(email: string): void {
  getOtpStore().delete(normalizeCampusEmail(email));
}

export async function createOtpChallengeToken(params: {
  email: string;
  name: string;
  gender: AvatarGender;
  otp: string;
  expiresAt: number;
  attempts?: number;
  nonce?: string;
  allowLocalFallback?: boolean;
}): Promise<string> {
  const email = normalizeCampusEmail(params.email);
  const secret = getSessionSecret(params.allowLocalFallback);
  const nonce = params.nonce ?? toBase64Url(randomBytes(16));
  const payload: OtpChallengePayload = {
    emailHash: await hashEmail(email, secret),
    codeHash: await hashOtp(params.otp, email, nonce, params.allowLocalFallback),
    expiresAt: params.expiresAt,
    attempts: params.attempts ?? 0,
    nonce,
    name: params.name.trim() || 'Scholar',
    gender: params.gender,
  };
  return signChallenge(payload, secret);
}

function isOtpChallengePayload(value: unknown): value is OtpChallengePayload {
  if (!value || typeof value !== 'object') return false;
  const payload = value as Partial<OtpChallengePayload>;
  return (
    typeof payload.emailHash === 'string' &&
    /^[a-f0-9]{64}$/.test(payload.emailHash) &&
    typeof payload.codeHash === 'string' &&
    /^[a-f0-9]{64}$/.test(payload.codeHash) &&
    Number.isFinite(payload.expiresAt) &&
    Number.isInteger(payload.attempts) &&
    (payload.attempts ?? -1) >= 0 &&
    typeof payload.nonce === 'string' &&
    typeof payload.name === 'string' &&
    (payload.gender === 'male' || payload.gender === 'female')
  );
}

export async function verifyCampusOtp(params: {
  email: string;
  otp: string;
  challengeToken?: string;
  nowMs?: number;
  allowLocalFallback?: boolean;
}):
  Promise<
    | { ok: true; session: CampusSessionPayload }
    | { ok: false; error: string; challengeToken?: string }
  > {
  const now = params.nowMs ?? Date.now();
  const email = normalizeCampusEmail(params.email);
  const cleanOtp = params.otp.trim();

  if (!isValidCampusEmail(email)) {
    return { ok: false, error: 'Enter a valid Gmail address.' };
  }
  if (!/^\d{6}$/.test(cleanOtp)) {
    return { ok: false, error: 'Enter all 6 verification digits.' };
  }

  const secret = getSessionSecret(params.allowLocalFallback);
  const emailHash = await hashEmail(email, secret);
  const store = getOtpStore();
  const record = store.get(email);

  if (record) {
    if (now > record.expiresAt) {
      store.delete(email);
      return { ok: false, error: 'Verification code expired. Request a new OTP.' };
    }
    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      store.delete(email);
      markOtpNonceSpent(record.nonce, record.expiresAt, now);
      return { ok: false, error: 'Too many invalid attempts. Request a new OTP.' };
    }

    record.attempts += 1;
    const candidateHash = await hashOtp(
      cleanOtp,
      email,
      record.nonce,
      params.allowLocalFallback
    );
    if (!timingSafeEqual(candidateHash, record.codeHash)) {
      const attemptsLeft = Math.max(0, OTP_MAX_ATTEMPTS - record.attempts);
      if (attemptsLeft === 0) {
        store.delete(email);
        markOtpNonceSpent(record.nonce, record.expiresAt, now);
      }
      const payload: OtpChallengePayload = {
        emailHash,
        codeHash: record.codeHash,
        expiresAt: record.expiresAt,
        attempts: record.attempts,
        nonce: record.nonce,
        name: record.name,
        gender: record.gender,
      };
      return {
        ok: false,
        error:
          attemptsLeft > 0
            ? `Invalid code. ${attemptsLeft} attempts remaining.`
            : 'Too many invalid attempts. Request a new OTP.',
        challengeToken: await signChallenge(payload, secret),
      };
    }

    store.delete(email);
    markOtpNonceSpent(record.nonce, record.expiresAt, now);
    return {
      ok: true,
      session: {
        email: record.email,
        name: record.name,
        gender: record.gender,
        verifiedAt: now,
      },
    };
  }

  if (!params.challengeToken || !params.challengeToken.includes('.')) {
    return { ok: false, error: 'No verification code found. Request a new OTP.' };
  }

  const [encoded, signature] = params.challengeToken.split('.');
  if (!encoded || !signature || !(await verifyHmac(encoded, signature, secret))) {
    return { ok: false, error: 'Invalid verification request. Request a new OTP.' };
  }

  let payload: OtpChallengePayload;
  try {
    const parsed: unknown = decodeJson(encoded);
    if (!isOtpChallengePayload(parsed)) {
      return { ok: false, error: 'Invalid verification request. Request a new OTP.' };
    }
    payload = parsed;
  } catch {
    return { ok: false, error: 'Invalid verification request. Request a new OTP.' };
  }

  if (!timingSafeEqual(payload.emailHash, emailHash)) {
    return { ok: false, error: 'Verification email mismatch. Request a new OTP.' };
  }
  if (now > payload.expiresAt) {
    return { ok: false, error: 'Verification code expired. Request a new OTP.' };
  }
  if (payload.attempts >= OTP_MAX_ATTEMPTS || isOtpNonceSpent(payload.nonce)) {
    return { ok: false, error: 'Too many invalid attempts. Request a new OTP.' };
  }

  const candidateHash = await hashOtp(
    cleanOtp,
    email,
    payload.nonce,
    params.allowLocalFallback
  );
  if (!timingSafeEqual(candidateHash, payload.codeHash)) {
    const attempts = payload.attempts + 1;
    const updatedPayload = { ...payload, attempts };
    return {
      ok: false,
      error:
        attempts < OTP_MAX_ATTEMPTS
          ? `Invalid code. ${OTP_MAX_ATTEMPTS - attempts} attempts remaining.`
          : 'Too many invalid attempts. Request a new OTP.',
      challengeToken: await signChallenge(updatedPayload, secret),
    };
  }

  markOtpNonceSpent(payload.nonce, payload.expiresAt, now);
  return {
    ok: true,
    session: {
      email,
      name: payload.name,
      gender: payload.gender,
      verifiedAt: now,
    },
  };
}

export async function signCampusSessionToken(
  payload: CampusSessionPayload,
  allowLocalFallback = false
): Promise<string> {
  const encoded = encodeJson(payload);
  const signature = toBase64Url(
    await hmacBytes(encoded, getSessionSecret(allowLocalFallback))
  );
  return `${encoded}.${signature}`;
}

export async function verifyCampusSessionToken(
  token: string | undefined,
  allowLocalFallback = false
): Promise<CampusSessionPayload | null> {
  if (!token || !token.includes('.')) return null;
  const [encoded, signature] = token.split('.');
  if (!encoded || !signature) return null;

  let secret: string;
  try {
    secret = getSessionSecret(allowLocalFallback);
  } catch {
    return null;
  }
  if (!(await verifyHmac(encoded, signature, secret))) return null;

  try {
    const parsed = decodeJson<CampusSessionPayload>(encoded);
    const now = Date.now();
    if (
      !parsed.email ||
      !isValidCampusEmail(parsed.email) ||
      !Number.isFinite(parsed.verifiedAt) ||
      parsed.verifiedAt > now ||
      now - parsed.verifiedAt > CAMPUS_SESSION_TTL_MS
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearOtpStoreForTests(): void {
  getOtpStore().clear();
  getRateStore().clear();
  getSpentNonceStore().clear();
}
