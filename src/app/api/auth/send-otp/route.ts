import { NextResponse } from 'next/server';
import {
  CAMPUS_OTP_CHALLENGE_COOKIE,
  checkIpRateLimit,
  createOtpChallengeToken,
  extractClientIp,
  isValidCampusEmail,
  issueCampusOtp,
  verifyRequestOrigin,
} from '@/lib/campus-otp';
import { sendCampusOtpEmail } from '@/lib/campus-mailer';
import type { AvatarGender } from '@/lib/types';

export async function POST(request: Request) {
  try {
    if (!verifyRequestOrigin(request)) {
      return NextResponse.json(
        { ok: false, error: 'Cross-origin request rejected.' },
        { status: 403 }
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

    const email = body.email ?? '';
    const name = body.name ?? 'Scholar';
    const gender: AvatarGender = body.gender === 'female' ? 'female' : 'male';

    if (!isValidCampusEmail(email)) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Please enter a valid worldwide email address (e.g. name@gmail.com or name@university.edu).',
        },
        { status: 400 }
      );
    }

    const issued = issueCampusOtp({ email, name, gender });
    if (!issued.ok) {
      return NextResponse.json(
        { ok: false, error: issued.error, retryAfterSec: issued.retryAfterSec },
        { status: 429 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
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
      return NextResponse.json(
        { ok: false, error: mailResult.reason },
        { status: 502 }
      );
    }

    // Local / Preview Fallback ONLY when neither RESEND_API_KEY nor MAIL_SMTP_* is configured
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
