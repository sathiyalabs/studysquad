'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';

import { ArrowLeft, ArrowRight, Check, MailCheck, RefreshCw } from 'lucide-react';
import { GoogleButton } from './GoogleButton';
import { useSessionStatus } from '@/lib/use-session-status';
import { DEFAULT_AVATAR_CONFIG, loadScholarEntry, saveScholarEntry } from '@/lib/demo-store';
import { getDefaultOutfitIdForGender } from '@/config/wardrobe.config';
import { STUDY_PROFILE_KEY, isStudyProfileComplete, parseStudyProfile } from '@/lib/study-profile';
import type { AvatarConfig, AvatarGender } from '@/lib/types';

const AvatarPreview3D = dynamic(
  () => import('@/components/world/AvatarPreview3D').then((m) => m.AvatarPreview3D),
  {
    ssr: false,
    loading: () => <div className="h-72 w-full animate-pulse rounded-2xl bg-paper-2" aria-hidden="true" />,
  }
);

const ERROR_MESSAGES: Record<string, string> = {
  google_cancelled: 'Google sign-in was cancelled. You can try again, or use an email code.',
  google_failed: 'Google sign-in didn’t finish. Please try again.',
  google_not_configured: 'Google sign-in isn’t switched on yet. Use an email code for now.',
  google_email_unverified: 'That Google account has no verified email address. Try another account.',
  session_not_configured: 'Sign-in isn’t fully set up on this server yet. The site owner needs to add a session secret.',
  auth_callback_failed: 'Sign-in didn’t finish. Please try again.',
};

type Stage = 'start' | 'code' | 'done';

interface Props {
  nextPath: string;
  googleEnabled: boolean;
  initialError: string | null;
  mode: 'join' | 'sign-in';
  /** Email codes can be delivered (an email service is set up, or this is a local copy). */
  emailEnabled: boolean;
  /** Guest visits can be signed (a session secret is set, or this is a local copy). */
  guestEnabled: boolean;
}

function useIsDesktop() {
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return desktop;
}

export function SignInClient({ nextPath, googleEnabled, initialError, mode, emailEnabled, guestEnabled }: Props) {
  const session = useSessionStatus();
  const isDesktop = useIsDesktop();

  const [stage, setStage] = useState<Stage>('start');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [avatar, setAvatar] = useState<AvatarConfig>(DEFAULT_AVATAR_CONFIG);
  const [error, setError] = useState<string | null>(initialError ? ERROR_MESSAGES[initialError] ?? ERROR_MESSAGES.auth_callback_failed : null);
  const [sending, setSending] = useState(false);
  const [startingGuest, setStartingGuest] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [cooldown, setCooldown] = useState(0);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [delivered, setDelivered] = useState(false);

  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const verifyingRef = useRef(false);
  const errorRef = useRef<HTMLParagraphElement | null>(null);
  const codeHeadingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      const saved = loadScholarEntry();
      if (saved.name && saved.name !== 'Aarav Sharma') setName(saved.name);
      if (saved.gmail && saved.gmail !== 'scholar@gmail.com' && !saved.gmail.endsWith('.campus')) setEmail(saved.gmail);
      setAvatar(saved.avatar);
    });
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  function setGender(g: AvatarGender) {
    setAvatar((prev) => ({ ...prev, gender: g, outfitId: getDefaultOutfitIdForGender(g), hairStyleId: undefined }));
  }

  function destinationAfterSignIn() {
    const profile = parseStudyProfile(window.localStorage.getItem(STUDY_PROFILE_KEY));
    if (!isStudyProfileComplete(profile)) {
      return `/welcome?next=${encodeURIComponent(nextPath)}`;
    }
    return nextPath;
  }

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName) {
      setError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setError('Enter a valid email address, such as name@gmail.com or your college email.');
      return;
    }
    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, name: cleanName, gender: avatar.gender }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string; devMode?: boolean; devOtp?: string; provider?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'We couldn’t send a code. Please try again.');
        return;
      }
      setStage('code');
      setCooldown(30);
      setDigits(['', '', '', '', '', '']);
      setDelivered(data.provider === 'gmail' || data.provider === 'resend');
      setDevCode(data.devMode && data.devOtp ? data.devOtp : null);
      window.setTimeout(() => {
        codeHeadingRef.current?.focus();
        inputsRef.current[0]?.focus();
      }, 60);
    } catch {
      setError('Network error. Check your connection and try again.');
    } finally {
      setSending(false);
    }
  }

  async function startGuest() {
    setStartingGuest(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/guest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), gender: avatar.gender }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; session?: { name: string } };
      if (!res.ok || !data.ok || !data.session) {
        setError(data.error ?? 'We couldn’t start a guest visit. Please try again.');
        return;
      }
      const me = await fetch('/api/auth/me', { cache: 'no-store' });
      const meData = (await me.json().catch(() => ({}))) as { authenticated?: boolean };
      if (!me.ok || !meData.authenticated) {
        setError('Your browser didn’t keep the guest session. Please allow cookies for this site and try again.');
        return;
      }
      saveScholarEntry({ name: data.session.name, gmail: '', avatar });
      setStage('done');
      window.setTimeout(() => window.location.assign(destinationAfterSignIn()), 400);
    } catch {
      setError('Network error. Check your connection and try again.');
    } finally {
      setStartingGuest(false);
    }
  }

  async function verify(code: string) {
    if (verifyingRef.current) return;
    if (code.length !== 6) {
      setError('Enter all six digits of the code.');
      return;
    }
    verifyingRef.current = true;
    setVerifying(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), otp: code }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'That code didn’t work. Check it and try again.');
        setDigits(['', '', '', '', '', '']);
        window.setTimeout(() => inputsRef.current[0]?.focus(), 40);
        return;
      }
      const me = await fetch('/api/auth/me', { cache: 'no-store' });
      const meData = (await me.json().catch(() => ({}))) as { authenticated?: boolean };
      if (!me.ok || !meData.authenticated) {
        setError('You were verified, but the session didn’t save. Please allow cookies for this site and try again.');
        return;
      }
      saveScholarEntry({ name: name.trim(), gmail: email.trim().toLowerCase(), avatar });
      setStage('done');
      // A full page load, so no page cached while signed out (such as a redirect) is reused.
      window.setTimeout(() => window.location.assign(destinationAfterSignIn()), 400);
    } catch {
      setError('Network error. Check your connection and try again.');
    } finally {
      verifyingRef.current = false;
      setVerifying(false);
    }
  }

  function applyDigits(raw: string, start = 0) {
    const clean = raw.replace(/\D/g, '');
    if (!clean) return;
    const next = [...digits];
    let last = start;
    for (let i = 0; i < clean.length && start + i < 6; i++) {
      next[start + i] = clean[i];
      last = start + i;
    }
    setDigits(next);
    inputsRef.current[Math.min(5, last + 1)]?.focus();
    if (next.every((d) => /^\d$/.test(d))) void verify(next.join(''));
  }

  function onDigitChange(idx: number, value: string) {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[idx] = '';
      setDigits(next);
      return;
    }
    if (clean.length > 1) {
      applyDigits(clean, clean.length >= 6 ? 0 : idx);
      return;
    }
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    if (idx < 5) inputsRef.current[idx + 1]?.focus();
    if (next.every((d) => /^\d$/.test(d))) void verify(next.join(''));
  }

  function onDigitKey(idx: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      e.preventDefault();
      const next = [...digits];
      next[idx - 1] = '';
      setDigits(next);
      inputsRef.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      inputsRef.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < 5) {
      inputsRef.current[idx + 1]?.focus();
    }
  }

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.reload();
  }

  if (session === 'signed-in' && stage !== 'done') {
    return (
      <div className="site-card mx-auto max-w-md p-8 text-center">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#e4f2ea] text-ok">
          <Check className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-[-0.02em] text-ink">You’re already signed in</h1>
        <p className="mt-2 text-ink-2">Carry on where you left off.</p>
        <div className="mt-6 flex flex-col gap-3">
          <Link href={nextPath} className="site-btn site-btn-primary h-12">
            Continue
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <button type="button" onClick={signOut} className="site-btn site-btn-secondary h-12">
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const heading = mode === 'join' ? 'Join StudySquad' : 'Sign in to StudySquad';

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,460px)_1fr] lg:items-start lg:gap-12">
      <div className="site-card p-6 sm:p-8">
        {stage === 'start' && (
          <>
            <h1 className="text-[1.75rem] font-semibold tracking-[-0.03em] text-ink">{heading}</h1>
            <p className="mt-2 text-ink-2">Free for college students across India. No password needed.</p>

            {emailEnabled && (
              <>
            <div className="mt-7">
              <GoogleButton enabled={googleEnabled} nextPath={nextPath} gender={avatar.gender} onError={setError} />
            </div>

                <div className="my-6 flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-muted">
                  <span className="h-px flex-1 bg-line" />
                  or get a code by email
                  <span className="h-px flex-1 bg-line" />
                </div>
              </>
            )}

            <form
              onSubmit={(e) => {
                if (emailEnabled) {
                  void sendCode(e);
                } else {
                  e.preventDefault();
                  void startGuest();
                }
              }}
              className={emailEnabled ? 'space-y-4' : 'mt-7 space-y-4'}
              noValidate
            >
              <div>
                <label htmlFor="signin-name" className="text-sm font-semibold text-ink">
                  {emailEnabled ? 'Your name' : 'What should we call you?'}
                  {!emailEnabled && <span className="font-normal text-muted"> (optional)</span>}
                </label>
                <input
                  id="signin-name"
                  className="site-input mt-1.5"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  maxLength={80}
                  placeholder={emailEnabled ? 'First and last name' : 'Guest scholar'}
                  required={emailEnabled}
                />
              </div>
{emailEnabled && (
  <>
              <div>
                <label htmlFor="signin-email" className="text-sm font-semibold text-ink">
                  Email address
                </label>
                <input
                  id="signin-email"
                  type="email"
                  inputMode="email"
                  className="site-input mt-1.5"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  placeholder="name@gmail.com or your college email"
                  required
                />
              </div>

  </>
)}
              <fieldset>
                <legend className="text-sm font-semibold text-ink">Your avatar in the 3D library</legend>
                <p className="mt-0.5 text-xs leading-5 text-muted">
                  Also decides which women-only or men-only tables you can sit at. You can change your look later.
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup">
                  {(['female', 'male'] as AvatarGender[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      role="radio"
                      aria-checked={avatar.gender === g}
                      onClick={() => setGender(g)}
                      className="site-chip min-h-11 justify-center"
                    >
                      {g === 'female' ? 'Woman' : 'Man'}
                    </button>
                  ))}
                </div>
              </fieldset>

              {error && (
                <p ref={errorRef} tabIndex={-1} role="alert" className="rounded-xl border border-[#f1b8b0] bg-[#fdf0ee] px-4 py-3 text-sm text-[#8a2116]">
                  {error}
                </p>
              )}


              {emailEnabled ? (
                <button type="submit" disabled={sending} className="site-btn site-btn-primary h-12 w-full text-base">
                  {sending ? 'Sending your code…' : 'Email me a code'}
                  {!sending && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={startingGuest || !guestEnabled}
                  className="site-btn site-btn-primary h-12 w-full text-base"
                  data-testid="guest-start"
                >
                  {startingGuest ? 'Opening StudySquad…' : 'Continue as a guest'}
                  {!startingGuest && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                </button>
              )}
            </form>

            {emailEnabled && guestEnabled && (
              <button
                type="button"
                onClick={() => void startGuest()}
                disabled={startingGuest}
                className="site-btn site-btn-secondary mt-3 h-12 w-full"
                data-testid="guest-start"
              >
                {startingGuest ? 'Opening StudySquad…' : 'Try it as a guest instead'}
              </button>
            )}

            {!emailEnabled && (
              <>
                <p className="mt-3 text-xs leading-5 text-muted">
                  {guestEnabled
                    ? 'As a guest, everything you make stays in this browser. Nothing is sent to our servers.'
                    : 'Sign-in isn’t set up on this copy of StudySquad yet. You can still browse the library and watch the film.'}
                </p>
                <div className="my-6 flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-muted">
                  <span className="h-px flex-1 bg-line" />
                  or sign in to keep your work
                  <span className="h-px flex-1 bg-line" />
                </div>
                <GoogleButton
                  enabled={googleEnabled}
                  nextPath={nextPath}
                  gender={avatar.gender}
                  onError={setError}
                  unavailableHint={
                    guestEnabled
                      ? 'Email codes aren’t switched on yet either, so a guest visit is the way in for now.'
                      : 'Email codes aren’t switched on yet either.'
                  }
                />
                <span className="sr-only" data-testid="email-codes-off">
                  Email codes aren’t switched on for this copy of StudySquad yet.
                </span>
              </>
            )}

            <p className="mt-6 text-xs leading-5 text-muted">
              By continuing you agree to use StudySquad kindly: tables and chats are moderated. Read{' '}
              <Link href="/about#privacy" className="underline underline-offset-4">
                what we store
              </Link>
              .
            </p>
          </>
        )}

        {stage === 'code' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void verify(digits.join(''));
            }}
          >
            <button
              type="button"
              onClick={() => {
                setStage('start');
                setError(null);
              }}
              className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-ink-2 hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Change email
            </button>
            <h1 ref={codeHeadingRef} tabIndex={-1} className="mt-4 text-[1.75rem] font-semibold tracking-[-0.03em] text-ink">
              Check your email
            </h1>
            <p className="mt-2 text-ink-2">
              {delivered ? 'We sent' : 'We created'} a six-digit code for{' '}
              <strong className="break-all font-semibold text-ink">{email.trim().toLowerCase()}</strong>. It works for 5
              minutes.
            </p>

            {devCode && (
              <div className="mt-5 rounded-xl border border-[#f3c3a6] bg-brand-soft p-4 text-sm text-ink">
                <p className="font-semibold">Local development mode</p>
                <p className="mt-1 text-ink-2">No email service is set up, so here is the code:</p>
                <button
                  type="button"
                  onClick={() => applyDigits(devCode, 0)}
                  className="mt-2 inline-flex min-h-10 items-center rounded-lg bg-card px-3 font-mono text-lg font-semibold tracking-[0.3em] text-ink"
                  data-testid="dev-otp-banner"
                >
                  {devCode}
                </button>
              </div>
            )}

            <fieldset className="mt-6">
              <legend className="text-sm font-semibold text-ink">Six-digit code</legend>
              <div className="mt-2 grid grid-cols-6 gap-2" data-testid="otp-box-group">
                {digits.map((d, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      inputsRef.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                    aria-label={`Digit ${idx + 1} of 6`}
                    value={d}
                    maxLength={6}
                    disabled={verifying}
                    onFocus={(e) => e.currentTarget.select()}
                    onPaste={(e) => {
                      const txt = e.clipboardData.getData('text');
                      if (txt) {
                        e.preventDefault();
                        applyDigits(txt, idx);
                      }
                    }}
                    onChange={(e) => onDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => onDigitKey(idx, e)}
                    className="h-14 w-full rounded-xl border border-[#c9c4bb] bg-white text-center font-mono text-xl font-semibold text-ink focus:border-ink focus:outline-2 focus:outline-brand"
                  />
                ))}
              </div>
            </fieldset>

            {error && (
              <p ref={errorRef} tabIndex={-1} role="alert" className="mt-4 rounded-xl border border-[#f1b8b0] bg-[#fdf0ee] px-4 py-3 text-sm text-[#8a2116]">
                {error}
              </p>
            )}

            <button type="submit" disabled={verifying} className="site-btn site-btn-primary mt-6 h-12 w-full text-base">
              {verifying ? 'Checking…' : 'Verify and continue'}
            </button>
            <div className="mt-4 flex items-center justify-between text-sm text-muted">
              <span>Didn’t get it? Check spam.</span>
              <button
                type="button"
                disabled={cooldown > 0 || sending}
                onClick={() => void sendCode()}
                className="inline-flex min-h-10 items-center gap-1.5 font-medium text-ink-2 hover:text-ink disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
              </button>
            </div>
          </form>
        )}

        {stage === 'done' && (
          <div className="py-6 text-center" role="status">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#e4f2ea] text-ok">
              <MailCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="mt-5 text-2xl font-semibold tracking-[-0.02em] text-ink">You’re in</h1>
            <p className="mt-2 text-ink-2">Taking you to StudySquad…</p>
          </div>
        )}
      </div>

      <aside className="hidden lg:block" aria-label="Avatar preview">
        <div className="site-card overflow-hidden p-6">
          <p className="site-label text-muted">Your scholar</p>
          <p className="mt-1 text-lg font-semibold text-ink">This is how you’ll appear in the library.</p>
          <div className="mt-4">
            {isDesktop ? (
              <AvatarPreview3D config={avatar} accentHex="#e8590c" />
            ) : null}
          </div>
          <p className="mt-4 text-sm leading-6 text-muted">
            Change clothes, hair and more from the wardrobe once you’re inside.
          </p>
        </div>
      </aside>
    </div>
  );
}
