import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  CAMPUS_OTP_CHALLENGE_COOKIE,
  CAMPUS_SESSION_COOKIE,
  checkEmailRateLimit,
  checkIpRateLimit,
  extractClientIp,
  hasCampusSessionSecret,
  isValidCampusEmail,
  isLocalhostRequest,
  normalizeCampusEmail,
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

    const allowLocalFallback = isLocalhostRequest(request);
    if (!hasCampusSessionSecret(allowLocalFallback)) {
      return NextResponse.json(
        { ok: false, error: 'Campus authentication is not configured.' },
        { status: 503 }
      );
    }

    const ipRate = checkIpRateLimit(extractClientIp(request), Date.now(), 'verify');
    if (!ipRate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: `Too many verification attempts. Please wait ${ipRate.retryAfterSec}s.`,
          retryAfterSec: ipRate.retryAfterSec,
        },
        { status: 429 }
      );
    }

    const body = (await request.json()) as {
      email?: string;
      otp?: string;
    };
    const email = typeof body.email === 'string' ? normalizeCampusEmail(body.email) : '';
    const otp = typeof body.otp === 'string' ? body.otp : '';
    if (!isValidCampusEmail(email)) {
      return NextResponse.json(
        { ok: false, error: 'Enter a valid Gmail address.' },
        { status: 400 }
      );
    }

    const emailRate = checkEmailRateLimit(email, 'verify');
    if (!emailRate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: `Too many verification attempts for this email. Please wait ${emailRate.retryAfterSec}s.`,
          retryAfterSec: emailRate.retryAfterSec,
        },
        { status: 429 }
      );
    }

    const cookieStore = await cookies();
    const challengeToken = cookieStore.get(CAMPUS_OTP_CHALLENGE_COOKIE)?.value;

    const result = await verifyCampusOtp({
      email,
      otp,
      challengeToken,
      allowLocalFallback,
    });

    if (!result.ok) {
      const response = NextResponse.json(
        { ok: false, error: result.error },
        { status: 400 }
      );
      if (result.challengeToken) {
        response.cookies.set(CAMPUS_OTP_CHALLENGE_COOKIE, result.challengeToken, {
          httpOnly: true,
          sameSite: 'lax',
          path: '/',
          maxAge: 60 * 5,
          secure:
            new URL(request.url).protocol === 'https:' ||
            request.headers.get('x-forwarded-proto') === 'https',
        });
      }
      return response;
    }

    const token = await signCampusSessionToken(result.session, allowLocalFallback);
    const response = NextResponse.json({
      ok: true,
      session: result.session,
    });

    const isHttps =
      new URL(request.url).protocol === 'https:' ||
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
