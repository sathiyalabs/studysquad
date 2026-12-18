import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearOtpStoreForTests,
  createOtpChallengeToken,
  issueCampusOtp,
  OTP_MAX_ATTEMPTS,
  verifyCampusOtp,
} from '@/lib/campus-otp';

const EMAIL = 'lockout.victim@gmail.com';

async function issueWithCookie(nowMs: number) {
  const issued = await issueCampusOtp({ email: EMAIL, name: 'Victim', gender: 'female', nowMs });
  if (!issued.ok) throw new Error(issued.error);
  // Same steps as /api/auth/send-otp: the cookie carries the OTP's own nonce.
  const challengeToken = await createOtpChallengeToken({
    email: EMAIL,
    name: 'Victim',
    gender: 'female',
    otp: issued.otp,
    expiresAt: issued.expiresAt,
    nonce: issued.nonce,
  });
  return { otp: issued.otp, challengeToken };
}

function wrongCode(otp: string): string {
  return otp === '000000' ? '111111' : '000000';
}

describe('campus OTP lockout', () => {
  beforeEach(() => {
    clearOtpStoreForTests();
  });

  it('does not reopen a locked-out code when the original challenge cookie is replayed', async () => {
    const t0 = Date.now();
    const { otp, challengeToken } = await issueWithCookie(t0);

    for (let attempt = 0; attempt <= OTP_MAX_ATTEMPTS; attempt++) {
      const failed = await verifyCampusOtp({
        email: EMAIL,
        otp: wrongCode(otp),
        challengeToken,
        nowMs: t0 + 1_000 + attempt,
      });
      expect(failed.ok).toBe(false);
    }

    // The attacker keeps the first cookie (attempts = 0) and tries again.
    const replayed = await verifyCampusOtp({
      email: EMAIL,
      otp,
      challengeToken,
      nowMs: t0 + 2_000,
    });
    expect(replayed.ok).toBe(false);
  });

  it('does not accept the challenge cookie again after a successful sign-in', async () => {
    const t0 = Date.now();
    const { otp, challengeToken } = await issueWithCookie(t0);

    const first = await verifyCampusOtp({ email: EMAIL, otp, challengeToken, nowMs: t0 + 1_000 });
    expect(first.ok).toBe(true);

    const again = await verifyCampusOtp({ email: EMAIL, otp, challengeToken, nowMs: t0 + 2_000 });
    expect(again.ok).toBe(false);
  });

  it('retires the old code when a new one is sent', async () => {
    const t0 = Date.now();
    const old = await issueWithCookie(t0);
    const fresh = await issueWithCookie(t0 + 31_000);

    // The new code works; afterwards the old cookie and code must not.
    const signedIn = await verifyCampusOtp({
      email: EMAIL,
      otp: fresh.otp,
      challengeToken: fresh.challengeToken,
      nowMs: t0 + 32_000,
    });
    expect(signedIn.ok).toBe(true);

    const oldReplay = await verifyCampusOtp({
      email: EMAIL,
      otp: old.otp,
      challengeToken: old.challengeToken,
      nowMs: t0 + 33_000,
    });
    expect(oldReplay.ok).toBe(false);
  });
});
