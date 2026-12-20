import { NextResponse } from 'next/server';
import { GUEST_COOKIE } from '@/lib/guest-session';
import {
  CAMPUS_OTP_CHALLENGE_COOKIE,
  CAMPUS_SESSION_COOKIE,
  verifyRequestOrigin,
} from '@/lib/campus-otp';

export async function POST(request: Request) {
  if (!verifyRequestOrigin(request)) {
    return NextResponse.json(
      { ok: false, error: 'Cross-origin request rejected.' },
      { status: 403 }
    );
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(CAMPUS_SESSION_COOKIE);
  response.cookies.delete(CAMPUS_OTP_CHALLENGE_COOKIE);
  response.cookies.delete(GUEST_COOKIE);
  return response;
}
