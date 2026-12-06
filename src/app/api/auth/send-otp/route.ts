import { NextResponse } from 'next/server';
import {
  CAMPUS_OTP_CHALLENGE_COOKIE,
  checkEmailRateLimit,
  checkIpRateLimit,
  createOtpChallengeToken,
  discardCampusOtp,
  extractClientIp,
  hasCampusSessionSecret,
  isValidCampusEmail,
  issueCampusOtp,
  normalizeCampusEmail,
  verifyRequestOrigin,
} from '@/lib/campus-otp';
import { hasCampusMailCredentials, sendCampusOtpEmail } from '@/lib/campus-mailer';
import type { AvatarGender } from '@/lib/types';

export async function POST(request: Request) {
  try {
    if (!verifyRequestOrigin(request)) {
      return NextResponse.json(
        { ok: false, error: 'Cross-origin request rejected.' },
        { status: 403 }
      );
    }

    if (!hasCampusSessionSecret()) {
      return NextResponse.json(
        { ok: false, error: 'Campus authentication is not configured.' },
        { status: 503 }
      );
    }

    const ip = extractClientIp(request);
    const rate = checkIpRateLimit(ip);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: `Rate limit exceeded. Please wait ${rate.retryAfterSec}s before trying again.`,
          retryAfterSec: rate.retryAfterSec,
        },
        { status: 429 }
      );
    }

    const body = (await request.json()) as {
      email?: string;
      name?: string;
      gender?: AvatarGender;
    };

    const email = typeof body.email === 'string' ? body.email : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const gender: AvatarGender = body.gender === 'female' ? 'female' : 'male';

    if (!isValidCampusEmail(email)) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Enter a valid Gmail address, such as name@gmail.com.',
        },
        { status: 400 }
      );
    }

    const cleanEmail = normalizeCampusEmail(email);
    const emailRate = checkEmailRateLimit(cleanEmail);
    if (!emailRate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: `Too many codes requested for this email. Please wait ${emailRate.retryAfterSec}s.`,
          retryAfterSec: emailRate.retryAfterSec,
        },
        { status: 429 }
      );
    }

    if (
      !hasCampusMailCredentials() &&
      process.env.NODE_ENV === 'production' &&
      process.env.LOCAL_OTP_TEST_MODE !== 'true'
    ) {
      return NextResponse.json(
        { ok: false, error: 'Email delivery is not configured.' },
        { status: 503 }
      );
    }

    const issued = issueCampusOtp({ email: cleanEmail, name, gender });
    if (!issued.ok) {
      return NextResponse.json(
        { ok: false, error: issued.error, retryAfterSec: issued.retryAfterSec },
        { status: 429 }
      );
    }

    const challengeToken = createOtpChallengeToken({
      email: cleanEmail,
      name,
      gender,
      otp: issued.otp,
      expiresAt: issued.expiresAt,
    });
    const isHttps =
      request.url.startsWith('https://') ||
      request.headers.get('x-forwarded-proto') === 'https';

    const attachChallenge = (res: NextResponse) => {
      res.cookies.set(CAMPUS_OTP_CHALLENGE_COOKIE, challengeToken, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 5,
        secure: isHttps,
      });
      return res;
    };

    const mailResult = await sendCampusOtpEmail({
      to: cleanEmail,
      otp: issued.otp,
      name,
    });

    if (mailResult.sent) {
      return attachChallenge(
        NextResponse.json({
          ok: true,
          devMode: false,
          provider: mailResult.provider,
          expiresAt: issued.expiresAt,
        })
      );
    }

    if (mailResult.reason !== 'NO_MAIL_PROVIDER') {
      discardCampusOtp(cleanEmail);
      return NextResponse.json(
        { ok: false, error: mailResult.reason },
        { status: 502 }
      );
    }

    const hostname = new URL(request.url).hostname.toLowerCase();
    const isLocalHost = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(hostname);
    const localFallbackAllowed =
      isLocalHost &&
      (process.env.NODE_ENV !== 'production' ||
        process.env.LOCAL_OTP_TEST_MODE === 'true');
    if (
      !localFallbackAllowed
    ) {
      discardCampusOtp(cleanEmail);
      return NextResponse.json(
        { ok: false, error: 'Email delivery is unavailable. Please try again later.' },
        { status: 502 }
      );
    }

    console.info(`[StudySquad Campus OTP] ${cleanEmail} -> ${issued.otp}`);
    return attachChallenge(
      NextResponse.json({
        ok: true,
        devMode: true,
        devOtp: issued.otp,
        expiresAt: issued.expiresAt,
      })
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to issue verification code.' },
      { status: 400 }
    );
  }
}
