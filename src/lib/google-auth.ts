import { isSupabaseConfigured } from '@/lib/env';
import type { CampusSessionPayload } from '@/lib/campus-otp';
import { isValidCampusEmail, normalizeCampusEmail } from '@/lib/campus-otp';
import type { AvatarGender } from '@/lib/types';

/**
 * Google sign-in runs through Supabase Auth (OAuth 2.0 with PKCE). It is switched on only when
 * Supabase is configured AND NEXT_PUBLIC_GOOGLE_SIGN_IN is "true", which you set after enabling
 * the Google provider in the Supabase dashboard. See docs/GOOGLE_SIGN_IN.md.
 */
export function isGoogleSignInEnabled(): boolean {
  return isSupabaseConfigured() && process.env.NEXT_PUBLIC_GOOGLE_SIGN_IN?.trim() === 'true';
}

export interface GoogleUserLike {
  email?: string | null;
  email_confirmed_at?: string | null;
  user_metadata?: Record<string, unknown> | null;
  app_metadata?: Record<string, unknown> | null;
}

function pickName(user: GoogleUserLike, email: string): string {
  const meta = user.user_metadata ?? {};
  for (const key of ['full_name', 'name']) {
    const v = meta[key];
    if (typeof v === 'string' && v.trim()) return v.trim().slice(0, 80);
  }
  return email.split('@')[0].slice(0, 80);
}

/**
 * Turns the Google user Supabase verified into StudySquad's own signed session.
 * Returns null when the account has no confirmed, valid email address.
 */
export function buildGoogleCampusSession(
  user: GoogleUserLike | null | undefined,
  genderParam: string | null,
  nowMs: number = Date.now()
): CampusSessionPayload | null {
  if (!user?.email) return null;
  const email = normalizeCampusEmail(user.email);
  if (!isValidCampusEmail(email)) return null;
  const provider = user.app_metadata?.provider;
  if (provider !== undefined && provider !== 'google') return null;
  if (!user.email_confirmed_at) return null;
  const gender: AvatarGender = genderParam === 'female' ? 'female' : 'male';
  return { email, name: pickName(user, email), gender, verifiedAt: nowMs };
}
