import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  CAMPUS_OTP_CHALLENGE_COOKIE,
  CAMPUS_SESSION_COOKIE,
  signCampusSessionToken,
  verifyCampusOtp,
  verifyRequestOrigin,
} from '@/lib/campus-otp';

export async function POST(request: Request) {
  try {
    if (!verifyRequestOrigin(request)) {
      return NextResponse.json(
        { ok: false, error: 'Cross-origin request rejected.' },
        { status: 403 }
      );
    }

    const body = (await request.json()) as {
      email?: string;
      otp?: string;
    };

    const cookieStore = await cookies();
    const challengeToken = cookieStore.get(CAMPUS_OTP_CHALLENGE_COOKIE)?.value;

    const result = verifyCampusOtp({
      email: body.email ?? '',
      otp: body.otp ?? '',
      challengeToken,
    });

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: 400 }
      );
    }

    const token = signCampusSessionToken(result.session);
    const response = NextResponse.json({
      ok: true,
      session: result.session,
    });

    const isHttps =
      request.url.startsWith('https://') ||
      request.headers.get('x-forwarded-proto') === 'https';

    response.cookies.set(CAMPUS_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
      secure: isHttps,
    });
    response.cookies.delete(CAMPUS_OTP_CHALLENGE_COOKIE);

    return response;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid verification request.' },
      { status: 400 }
    );
  }
}
