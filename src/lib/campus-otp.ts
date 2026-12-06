import crypto from 'node:crypto';
import type { AvatarGender } from '@/lib/types';

export const CAMPUS_SESSION_COOKIE = 'studysquad_campus_session';
export const CAMPUS_OTP_CHALLENGE_COOKIE = 'studysquad_otp_challenge';
export const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
export const CAMPUS_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const OTP_COOLDOWN_MS = 30 * 1000; // 30 seconds
export const OTP_MAX_ATTEMPTS = 5;
export const IP_RATE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
export const IP_RATE_MAX_REQUESTS = 10;
export const EMAIL_RATE_MAX_REQUESTS = 5;

const SESSION_SECRET =
  process.env.CAMPUS_SESSION_SECRET?.trim() ||
  (process.env.NODE_ENV === 'production'
    ? ''
    : crypto.randomBytes(32).toString('base64url'));

export interface OtpRecord {
  email: string;
  name: string;
  gender: AvatarGender;
  otpHash: string;
  salt: string;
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

const globalForOtp = globalThis as unknown as {
  __studysquadOtpStore?: Map<string, OtpRecord>;
  __studysquadRateStore?: Map<string, number[]>;
};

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

export function normalizeCampusEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidCampusEmail(email: string): boolean {
  return /^[a-zA-Z0-9._%+-]+@gmail\.com$/.test(normalizeCampusEmail(email));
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
  return checkSlidingWindow(
    `${action}:ip:${ip.trim() || 'unknown'}`,
    limit,
    nowMs
  );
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

export function hasCampusSessionSecret(): boolean {
  return SESSION_SECRET.length >= 32;
}

function getSessionSecret(): string {
  if (!hasCampusSessionSecret()) {
    throw new Error('CAMPUS_SESSION_SECRET must contain at least 32 characters.');
  }
  return SESSION_SECRET;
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

export function hashOtp(otp: string, salt: string): string {
  return crypto
    .createHash('sha256')
    .update(`${salt}:${otp.trim()}`)
    .digest('hex');
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function issueCampusOtp(params: {
  email: string;
  name: string;
  gender: AvatarGender;
  nowMs?: number;
}):
  | { ok: true; otp: string; expiresAt: number }
  | { ok: false; error: string; retryAfterSec?: number } {
  const now = params.nowMs ?? Date.now();
  const email = normalizeCampusEmail(params.email);

  if (!isValidCampusEmail(email)) {
    return {
      ok: false,
      error: 'Enter a valid Gmail address, such as name@gmail.com.',
    };
  }

  const store = getOtpStore();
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

  const otp = crypto.randomInt(100000, 1000000).toString();
  const salt = crypto.randomBytes(12).toString('hex');
  const record: OtpRecord = {
    email,
    name: params.name.trim() || 'Scholar',
    gender: params.gender,
    otpHash: hashOtp(otp, salt),
    salt,
    expiresAt: now + OTP_TTL_MS,
    createdAt: now,
    attempts: 0,
  };
  store.set(email, record);
  return { ok: true, otp, expiresAt: record.expiresAt };
}

export function discardCampusOtp(email: string): void {
  getOtpStore().delete(normalizeCampusEmail(email));
}

export function createOtpChallengeToken(params: {
  email: string;
  name: string;
  gender: AvatarGender;
  otp: string;
  expiresAt: number;
  attempts?: number;
}): string {
  const email = normalizeCampusEmail(params.email);
  const salt = crypto.randomBytes(12).toString('hex');
  return signOtpChallengePayload({
    email,
    name: params.name.trim() || 'Scholar',
    gender: params.gender,
    otpHash: hashOtp(params.otp, salt),
    salt,
    expiresAt: params.expiresAt,
    attempts: params.attempts ?? 0,
  });
}

function signOtpChallengePayload(payload: {
  email: string;
  name: string;
  gender: AvatarGender;
  otpHash: string;
  salt: string;
  expiresAt: number;
  attempts: number;
}): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyCampusOtp(params: {
  email: string;
  otp: string;
  challengeToken?: string;
  nowMs?: number;
}):
  | { ok: true; session: CampusSessionPayload }
  | { ok: false; error: string; challengeToken?: string } {
  const now = params.nowMs ?? Date.now();
  const email = normalizeCampusEmail(params.email);
  const cleanOtp = params.otp.trim();

  if (!isValidCampusEmail(email)) {
    return { ok: false, error: 'Enter a valid Gmail address.' };
  }

  if (!/^\d{6}$/.test(cleanOtp)) {
    return { ok: false, error: 'Enter all 6 verification digits.' };
  }

  const store = getOtpStore();
  const record = store.get(email);

  if (!record && params.challengeToken && params.challengeToken.includes('.')) {
    const [encoded, sig] = params.challengeToken.split('.');
    if (encoded && sig) {
      let expected: string;
      try {
        expected = crypto
          .createHmac('sha256', getSessionSecret())
          .update(encoded)
          .digest('base64url');
      } catch {
        return { ok: false, error: 'Verification is temporarily unavailable.' };
      }
      if (timingSafeEqualStr(sig, expected)) {
        try {
          const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
            email: string;
            name: string;
            gender: AvatarGender;
            otpHash: string;
            salt: string;
            expiresAt: number;
            attempts?: number;
          };
          if (parsed.email !== email) {
            return { ok: false, error: 'Verification email mismatch. Request a new OTP.' };
          }
          if (now > parsed.expiresAt) {
            return { ok: false, error: 'Verification code expired. Request a new OTP.' };
          }
          const attemptsSoFar = parsed.attempts ?? 0;
          if (!Number.isInteger(attemptsSoFar) || attemptsSoFar < 0) {
            return { ok: false, error: 'Invalid verification request. Request a new OTP.' };
          }
          if (attemptsSoFar >= OTP_MAX_ATTEMPTS) {
            return { ok: false, error: 'Too many invalid attempts. Request a new OTP.' };
          }
          if (!timingSafeEqualStr(hashOtp(cleanOtp, parsed.salt), parsed.otpHash)) {
            const attempts = attemptsSoFar + 1;
            const challengeToken = signOtpChallengePayload({
              email: parsed.email,
              name: parsed.name,
              gender: parsed.gender,
              otpHash: parsed.otpHash,
              salt: parsed.salt,
              expiresAt: parsed.expiresAt,
              attempts,
            });
            return {
              ok: false,
              error:
                attempts < OTP_MAX_ATTEMPTS
                  ? `Invalid code. ${OTP_MAX_ATTEMPTS - attempts} attempts remaining.`
                  : 'Too many invalid attempts. Request a new OTP.',
              challengeToken,
            };
          }
          return {
            ok: true,
            session: {
              email: parsed.email,
              name: parsed.name,
              gender: parsed.gender,
              verifiedAt: now,
            },
          };
        } catch {
          // Fall through
        }
      }
    }
  }

  if (!record) {
    return { ok: false, error: 'No verification code found. Request a new OTP.' };
  }
  if (now > record.expiresAt) {
    store.delete(email);
    return { ok: false, error: 'Verification code expired. Request a new OTP.' };
  }
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    store.delete(email);
    return { ok: false, error: 'Too many invalid attempts. Request a new OTP.' };
  }

  record.attempts += 1;
  const candidateHash = hashOtp(cleanOtp, record.salt);
  if (!timingSafeEqualStr(candidateHash, record.otpHash)) {
    const left = Math.max(0, OTP_MAX_ATTEMPTS - record.attempts);
    return {
      ok: false,
      error: left > 0 ? `Invalid code. ${left} attempts remaining.` : 'Too many invalid attempts. Request a new OTP.',
      challengeToken: signOtpChallengePayload({
        email: record.email,
        name: record.name,
        gender: record.gender,
        otpHash: record.otpHash,
        salt: record.salt,
        expiresAt: record.expiresAt,
        attempts: record.attempts,
      }),
    };
  }

  store.delete(email);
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

export function signCampusSessionToken(payload: CampusSessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyCampusSessionToken(token: string | undefined): CampusSessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  let expected: string;
  try {
    expected = crypto
      .createHmac('sha256', getSessionSecret())
      .update(encoded)
      .digest('base64url');
  } catch {
    return null;
  }
  if (!timingSafeEqualStr(sig, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as CampusSessionPayload;
    if (
      !parsed.email ||
      !isValidCampusEmail(parsed.email) ||
      !Number.isFinite(parsed.verifiedAt) ||
      parsed.verifiedAt > Date.now() ||
      Date.now() - parsed.verifiedAt > CAMPUS_SESSION_TTL_MS
    ) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearOtpStoreForTests(): void {
  getOtpStore().clear();
  getRateStore().clear();
}
