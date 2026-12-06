import crypto from 'node:crypto';
import type { AvatarGender } from '@/lib/types';

export const CAMPUS_SESSION_COOKIE = 'studysquad_campus_session';
export const CAMPUS_OTP_CHALLENGE_COOKIE = 'studysquad_otp_challenge';
export const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
export const OTP_COOLDOWN_MS = 30 * 1000; // 30 seconds
export const OTP_MAX_ATTEMPTS = 5;
export const IP_RATE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
export const IP_RATE_MAX_REQUESTS = 10;

const SESSION_SECRET =
  process.env.CAMPUS_SESSION_SECRET ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'studysquad-global-campus-2026-secret';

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
  __studysquadIpRateStore?: Map<string, number[]>;
};

function getOtpStore(): Map<string, OtpRecord> {
  if (!globalForOtp.__studysquadOtpStore) {
    globalForOtp.__studysquadOtpStore = new Map();
  }
  return globalForOtp.__studysquadOtpStore;
}

function getIpRateStore(): Map<string, number[]> {
  if (!globalForOtp.__studysquadIpRateStore) {
    globalForOtp.__studysquadIpRateStore = new Map();
  }
  return globalForOtp.__studysquadIpRateStore;
}

export function normalizeCampusEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Validates any worldwide email address (Gmail, Outlook, iCloud, .edu, .ac, corporate, or personal).
 */
export function isValidCampusEmail(email: string): boolean {
  const clean = normalizeCampusEmail(email);
  if (clean.length < 5 || clean.length > 254) return false;
  if (clean.includes('..')) return false;
  const parts = clean.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || !domain || local.length > 64 || domain.length > 253) return false;
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local)) return false;
  if (local.startsWith('.') || local.endsWith('.')) return false;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/i.test(domain);
}

export function checkIpRateLimit(
  ip: string,
  nowMs: number = Date.now()
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const key = ip.trim() || 'unknown';
  const store = getIpRateStore();
  const windowStart = nowMs - IP_RATE_WINDOW_MS;
  const recent = (store.get(key) ?? []).filter((ts) => ts > windowStart);

  if (recent.length >= IP_RATE_MAX_REQUESTS) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + IP_RATE_WINDOW_MS - nowMs) / 1000));
    store.set(key, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(nowMs);
  store.set(key, recent);
  return { allowed: true };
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
      error: 'Please enter a valid worldwide email address (e.g. name@gmail.com or name@university.edu).',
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

export function createOtpChallengeToken(params: {
  email: string;
  name: string;
  gender: AvatarGender;
  otp: string;
  expiresAt: number;
}): string {
  const email = normalizeCampusEmail(params.email);
  const salt = crypto.randomBytes(12).toString('hex');
  const payload = {
    email,
    name: params.name.trim() || 'Scholar',
    gender: params.gender,
    otpHash: hashOtp(params.otp, salt),
    salt,
    expiresAt: params.expiresAt,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyCampusOtp(params: {
  email: string;
  otp: string;
  challengeToken?: string;
  nowMs?: number;
}):
  | { ok: true; session: CampusSessionPayload }
  | { ok: false; error: string } {
  const now = params.nowMs ?? Date.now();
  const email = normalizeCampusEmail(params.email);
  const cleanOtp = params.otp.replace(/\D/g, '').slice(0, 6);

  if (cleanOtp.length !== 6) {
    return { ok: false, error: 'Enter all 6 verification digits.' };
  }

  const store = getOtpStore();
  const record = store.get(email);

  if (!record && params.challengeToken && params.challengeToken.includes('.')) {
    const [encoded, sig] = params.challengeToken.split('.');
    if (encoded && sig) {
      const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
      if (timingSafeEqualStr(sig, expected)) {
        try {
          const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
            email: string;
            name: string;
            gender: AvatarGender;
            otpHash: string;
            salt: string;
            expiresAt: number;
          };
          if (parsed.email !== email) {
            return { ok: false, error: 'Verification email mismatch. Request a new OTP.' };
          }
          if (now > parsed.expiresAt) {
            return { ok: false, error: 'Verification code expired. Request a new OTP.' };
          }
          if (!timingSafeEqualStr(hashOtp(cleanOtp, parsed.salt), parsed.otpHash)) {
            return { ok: false, error: 'Invalid code. Please re-check your 6 digits.' };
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
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyCampusSessionToken(token: string | undefined): CampusSessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  if (!timingSafeEqualStr(sig, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as CampusSessionPayload;
    if (!parsed.email || !isValidCampusEmail(parsed.email)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearOtpStoreForTests(): void {
  getOtpStore().clear();
  getIpRateStore().clear();
}
