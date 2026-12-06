'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Check,
  KeyRound,
  Lock,
  MailCheck,
  RefreshCw,
  Volume2,
  X,
} from 'lucide-react';
import { BrandStudioButton } from '@/components/BrandStudioPopover';
import { useThemeStudio } from '@/components/ThemeProvider';
import { AvatarPreview3D } from '@/components/world/AvatarPreview3D';
import { LibraryWorld } from '@/components/world/LibraryWorld';
import { TEMPLATE_CONFIG } from '@/config/template.config';
import {
  DEFAULT_AVATAR_CONFIG,
  loadScholarEntry,
  saveScholarEntry,
} from '@/lib/demo-store';
import {
  getDefaultOutfitIdForGender,
  HAIR_STYLE_OPTIONS,
  LUXURY_OUTFITS,
} from '@/config/wardrobe.config';
import { sfx } from '@/lib/sfx-engine';
import type { AvatarConfig, AvatarGender } from '@/lib/types';

type EditorialDrawerTopic = null | 'books' | 'tables';

export function LandingClient({
  oauthError,
  authError,
  nextPath,
}: {
  isConfigured?: boolean;
  nextPath?: string;
  authError?: string | null;
  oauthError?: string;
}) {
  const router = useRouter();
  const { themeId, theme } = useThemeStudio();

  const [preloaderDone, setPreloaderDone] = useState(false);
  const [preloaderPhase, setPreloaderPhase] = useState(0);
  const [heroReady, setHeroReady] = useState(false);

  const [name, setName] = useState('Aarav Sharma');
  const [email, setEmail] = useState('');
  const [avatar, setAvatar] = useState<AvatarConfig>(DEFAULT_AVATAR_CONFIG);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    oauthError ?? authError ?? null
  );

  // Universal Campus OTP state
  const [otpStage, setOtpStage] = useState<'email' | 'otp' | 'verified'>('email');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [devOtpBanner, setDevOtpBanner] = useState<string | null>(null);
  const [mailProvider, setMailProvider] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);

  const [drawerTopic, setDrawerTopic] = useState<EditorialDrawerTopic>(null);
  const [activeChapter, setActiveChapter] = useState(0);

  const otpInputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const verifyingRef = useRef(false);
  const previewJourneyRef = useRef(0);
  const previewPointerRef = useRef({ x: 0, y: 0 });

  const { scrollYProgress } = useScroll();
  const smoothScroll = useSpring(scrollYProgress, { stiffness: 65, damping: 24, mass: 0.5 });
  useMotionValueEvent(smoothScroll, 'change', (latest) => {
    previewJourneyRef.current = latest;
    const chIdx = latest < 0.22 ? 0 : latest < 0.5 ? 1 : latest < 0.78 ? 2 : 3;
    setActiveChapter((prev) => (prev === chIdx ? prev : chIdx));
  });

  useEffect(() => {
    queueMicrotask(() => {
      const saved = loadScholarEntry();
      setName(saved.name);
      if (saved.gmail && /^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(saved.gmail.trim())) {
        setEmail(saved.gmail.trim().toLowerCase());
      }
      setAvatar(saved.avatar);
    });

    const pTimer = window.setTimeout(() => setPreloaderPhase(1), 360);
    const maxTimer = window.setTimeout(() => setPreloaderDone(true), 1050);
    return () => {
      window.clearTimeout(pTimer);
      window.clearTimeout(maxTimer);
    };
  }, []);

  useEffect(() => {
    if (!heroReady) return;
    const id = window.setTimeout(() => setPreloaderDone(true), 420);
    return () => window.clearTimeout(id);
  }, [heroReady]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const id = window.setInterval(() => {
      setCooldownSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownSec]);

  function validateCampusInputs(): boolean {
    const cleanName = name.trim();
    const cleanMail = email.trim().toLowerCase();
    if (!cleanName) {
      setErrorMsg('Please enter your full name.');
      return false;
    }
    if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(cleanMail)) {
      setErrorMsg('Enter a valid Gmail address, such as name@gmail.com.');
      return false;
    }
    setErrorMsg(null);
    return true;
  }

  async function handleSendOtp(e?: React.FormEvent) {
    if (e) e.preventDefault();
    sfx.playUiClick();
    if (!validateCampusInputs()) return;

    setSendingOtp(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          name: name.trim(),
          gender: avatar.gender,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        devMode?: boolean;
        devOtp?: string;
        provider?: string;
      };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error ?? 'Could not send verification code.');
        return;
      }
      setOtpStage('otp');
      setCooldownSec(30);
      setOtpDigits(['', '', '', '', '', '']);
      setMailProvider(data.provider ?? null);
      if (data.devMode && data.devOtp) {
        setDevOtpBanner(data.devOtp);
      } else {
        setDevOtpBanner(null);
      }
      window.setTimeout(() => otpInputsRef.current[0]?.focus(), 80);
    } catch {
      setErrorMsg('Network error sending verification code.');
    } finally {
      setSendingOtp(false);
    }
  }

  async function verifyOtpCode(code: string) {
    if (verifyingRef.current) return;
    if (code.length !== 6) {
      setErrorMsg('Enter the full 6-digit verification code.');
      return;
    }

    verifyingRef.current = true;
    setVerifyingOtp(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: code,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error ?? 'Invalid verification code.');
        setOtpDigits(['', '', '', '', '', '']);
        window.setTimeout(() => otpInputsRef.current[0]?.focus(), 40);
        return;
      }

      // Confirm HTTP-only session cookie via /api/auth/me before entering /common-room
      const sessionRes = await fetch('/api/auth/me', { cache: 'no-store' });
      const sessionData = (await sessionRes.json()) as { authenticated?: boolean };
      if (!sessionRes.ok || !sessionData.authenticated) {
        setErrorMsg('Could not confirm your campus session. Please request a new code and try again.');
        return;
      }

      saveScholarEntry({
        name: name.trim(),
        gmail: email.trim().toLowerCase(),
        avatar,
      });
      setOtpStage('verified');
      sfx.playTableJoinChime();
      router.refresh();

      const dest = nextPath && nextPath !== '/' ? nextPath : '/common-room';
      window.setTimeout(() => {
        router.push(dest);
      }, 680);
    } catch {
      setErrorMsg('Failed to verify OTP.');
    } finally {
      verifyingRef.current = false;
      setVerifyingOtp(false);
    }
  }

  async function handleVerifyOtp(e?: React.FormEvent) {
    if (e) e.preventDefault();
    sfx.playUiClick();
    await verifyOtpCode(otpDigits.join(''));
  }

  function applyOtpString(raw: string, startIdx = 0) {
    const clean = raw.replace(/\D/g, '');
    if (!clean) return;
    const next = [...otpDigits];
    let filledLast = startIdx;
    for (let i = 0; i < clean.length && startIdx + i < 6; i++) {
      next[startIdx + i] = clean[i];
      filledLast = startIdx + i;
    }
    setOtpDigits(next);
    const focusTarget = Math.min(5, filledLast + 1);
    otpInputsRef.current[focusTarget]?.focus();
    if (next.every((d) => /^\d$/.test(d))) {
      void verifyOtpCode(next.join(''));
    }
  }

  function handleOtpDigitChange(idx: number, val: string) {
    const clean = val.replace(/\D/g, '');
    if (!clean) {
      const next = [...otpDigits];
      next[idx] = '';
      setOtpDigits(next);
      return;
    }
    if (clean.length > 1) {
      applyOtpString(clean, clean.length >= 6 ? 0 : idx);
      return;
    }
    const next = [...otpDigits];
    next[idx] = clean;
    setOtpDigits(next);
    if (idx < 5) {
      otpInputsRef.current[idx + 1]?.focus();
    }
    if (next.every((d) => /^\d$/.test(d))) {
      void verifyOtpCode(next.join(''));
    }
  }

  function handleOtpKeyDown(idx: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...otpDigits];
      if (next[idx]) {
        next[idx] = '';
        setOtpDigits(next);
      } else if (idx > 0) {
        next[idx - 1] = '';
        setOtpDigits(next);
        otpInputsRef.current[idx - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      otpInputsRef.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < 5) {
      otpInputsRef.current[idx + 1]?.focus();
    }
  }

  const scrollToChapter = (fraction: number, id?: string) => {
    sfx.playUiClick();
    if (id) {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: maxScroll * fraction, behavior: 'smooth' });
  };

  return (
    <div
      onMouseMove={(e) => {
        const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
        previewPointerRef.current = { x: nx, y: ny };
      }}
      className="relative min-h-screen w-full overflow-x-hidden bg-[#16120E] text-[#FAF8F3]"
    >
      {/* Poetic Warm Parchment Preloader (#F5F1E8) */}
      <AnimatePresence>
        {!preloaderDone && (
          <motion.div
            data-testid="landing-preloader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#F5F1E8] text-[#1D1712]"
          >
            <motion.svg
              width="48"
              height="48"
              viewBox="0 0 48 48"
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 9, ease: 'linear' }}
              className="text-[#8C6B4A]"
            >
              <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="6 4" />
              <path d="M14 31 V19 C14 13.5 18.5 9 24 9 C29.5 9 34 13.5 34 19 V31 Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </motion.svg>
            <p className="mt-5 font-serif text-lg tracking-wide text-[#2A2018]">
              {preloaderPhase === 0 ? 'Opening the Stacks...' : 'Warming the Lamps...'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hairline Scroll Progress */}
      <motion.div
        className="fixed top-0 right-0 left-0 z-50 h-[2px] origin-left"
        style={{
          scaleX: smoothScroll,
          background: 'linear-gradient(90deg, #C8A464, #F5EFE6)',
        }}
      />

      {/* Full-Bleed Sunlit 3D Global Library Atrium + Scroll Spline */}
      <div className="fixed inset-0 z-0">
        <LibraryWorld
          roomCode="PREVIEW"
          themeId={themeId}
          previewOnly
          previewJourneyRef={previewJourneyRef}
          previewPointerRef={previewPointerRef}
          enteringLibrary={otpStage === 'verified'}
          onSceneReady={() => setHeroReady(true)}
          localPlayer={{
            id: 'preview',
            name,
            gmail: email,
            avatar,
            isSpeaking: false,
          }}
        />
        <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-black/25 via-transparent to-[#120E0B]/65" />
      </div>

      {/* Razor-Minimal Centered Frosted Navigation Pill */}
      <header className="fixed top-5 right-0 left-0 z-40 flex items-center justify-between px-6 pointer-events-none">
        <div className="pointer-events-auto">
          <BrandStudioButton />
        </div>

        <nav
          aria-label="Primary Navigation"
          className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/20 bg-[#1B1510]/65 px-2 py-1.5 text-xs font-medium text-[#FAF5EE] shadow-xl backdrop-blur-xl"
        >
          <button
            type="button"
            onClick={() => scrollToChapter(0)}
            className={`rounded-full px-3 py-1 transition ${activeChapter === 0 ? 'bg-white/15 text-white' : 'text-white/75 hover:text-white'
              }`}
          >
            StudySquad
          </button>
          <span className="text-white/25">|</span>
          <button
            type="button"
            onClick={() => scrollToChapter(0.34, 'chapter-stacks')}
            className={`rounded-full px-3 py-1 transition ${activeChapter === 1 ? 'bg-white/15 text-white' : 'text-white/75 hover:text-white'
              }`}
          >
            Library
          </button>
          <span className="text-white/25">|</span>
          <button
            type="button"
            onClick={() => scrollToChapter(0.68, 'chapter-tables')}
            className={`rounded-full px-3 py-1 transition ${activeChapter === 2 ? 'bg-white/15 text-white' : 'text-white/75 hover:text-white'
              }`}
          >
            Campus
          </button>
          <span className="text-white/25">|</span>
          <button
            type="button"
            onClick={() => scrollToChapter(1, 'campus-entrance-otp')}
            className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F3] px-3.5 py-1 font-semibold text-[#1D1712] transition hover:bg-[#E7DCC6]"
          >
            Enter
            <ArrowRight className="h-3 w-3" />
          </button>
        </nav>

        <div className="hidden w-[120px] sm:block" aria-hidden="true" />
      </header>

      {/* 4 Continuous Scroll Chapters (Zero Heavy Hero Boxes) */}
      <main className="relative z-20 mx-auto max-w-7xl px-6">
        {/* CHAPTER 1: Open Full-Bleed Architectural Hero — Zero Clunky Boxes */}
        <section
          data-testid="landing-hero-arrival"
          className="relative flex min-h-screen flex-col items-center justify-end pb-10 text-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25 }}
            className="flex flex-col items-center gap-3"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#1B1510]/55 px-3.5 py-1 text-[11px] font-medium text-[#F5EFE6]/90 backdrop-blur-md">
              <Lock className="h-3 w-3 text-[#D4AF6E]" strokeWidth={1.8} />
              <span>StudySquad · {TEMPLATE_CONFIG.institutionName}</span>
            </div>
            <button
              type="button"
              onClick={() => scrollToChapter(0.34, 'chapter-stacks')}
              className="font-mono text-[11px] uppercase tracking-[0.26em] text-white/75 transition hover:text-white"
            >
              Scroll to enter ↓
            </button>
          </motion.div>
        </section>

        {/* CHAPTER 2: The Real Engineering Books ("Real pages. Every angle.") */}
        <section
          id="chapter-stacks"
          className="flex min-h-[90vh] items-center justify-end py-16"
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            animate={{ opacity: drawerTopic === 'books' ? 0 : 1 }}
            viewport={{ once: false, amount: 0.35 }}
            transition={{ duration: 0.35 }}
            className={`max-w-sm rounded-3xl border border-white/18 bg-[#FAF8F3]/95 p-7 text-[#1D1712] shadow-2xl ${drawerTopic === 'books' ? 'pointer-events-none invisible' : ''
              }`}
          >
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8C6B4A]">
              Chapter 02 · Engineering Stacks
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold leading-tight tracking-tight">
              Real pages. Every angle.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4E4032]">
              Sixty-four engineering volumes across four floors streamed page-by-page from
              open university PDFs, leaving real physical shelf gaps until you finish.
            </p>
            <button
              type="button"
              data-testid="chapter-books-read-more"
              onClick={() => {
                sfx.playUiClick();
                setDrawerTopic('books');
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#1D1712]/20 bg-[#1D1712] px-4 py-2 text-xs font-semibold text-[#FAF8F3] transition hover:bg-[#3A2B1F]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#D4AF6E]" />
              Read More
            </button>
          </motion.div>
        </section>

        {/* CHAPTER 3: Silent 4-Seat Tables ("Silence, until you sit.") */}
        <section
          id="chapter-tables"
          className="flex min-h-[90vh] items-center justify-start py-16"
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            animate={{ opacity: drawerTopic === 'books' ? 0 : 1 }}
            viewport={{ once: false, amount: 0.35 }}
            transition={{ duration: 0.35 }}
            className={`max-w-sm rounded-3xl border border-white/18 bg-[#FAF8F3]/95 p-7 text-[#1D1712] shadow-2xl ${drawerTopic === 'books' ? 'pointer-events-none invisible' : ''
              }`}
          >
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8C6B4A]">
              Chapter 03 · Gender-Zoned Tables
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold leading-tight tracking-tight">
              Silence, until you sit.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4E4032]">
              Twenty-four quiet oak tables across Co-Ed, Women-Only, and Men-Only zones with real
              seat consent, strict 4-seat voice isolation, and single-veto YouTube sync.
            </p>
            <button
              type="button"
              data-testid="chapter-tables-read-more"
              onClick={() => {
                sfx.playUiClick();
                setDrawerTopic('tables');
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#1D1712]/20 bg-[#1D1712] px-4 py-2 text-xs font-semibold text-[#FAF8F3] transition hover:bg-[#3A2B1F]"
            >
              <Volume2 className="h-3.5 w-3.5 text-[#D4AF6E]" />
              Read More
            </button>
          </motion.div>
        </section>

        {/* CHAPTER 4: The Entrance Desk & Instant OTP ("Step inside.") */}
        <section
          id="campus-entrance-otp"
          className="flex min-h-screen items-center py-16"
        >
          <div
            data-testid="entrance-otp-card"
            className="w-full rounded-[28px] border border-[#DFD5C3]/80 bg-[#FAF8F3]/96 p-6 text-[#1D1712] shadow-[0_32px_90px_rgba(0,0,0,0.5)] backdrop-blur-xl lg:p-8"
          >
            <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-12">
              {/* Left 5 Cols: Sunlit Full-Body Scholar Standing Beside Desk */}
              <div className="space-y-3 lg:col-span-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8C6B4A]">
                    Chapter 04 · Entrance Desk
                  </span>
                  <span className="text-[11px] font-medium text-[#6C5A46]">Live 3D Scholar</span>
                </div>

                <AvatarPreview3D config={avatar} accentHex={theme.accentSecondary} />

                <div className="grid grid-cols-2 gap-2">
                  {(['male', 'female'] as AvatarGender[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      disabled={otpStage !== 'email'}
                      onClick={() => {
                        sfx.playUiClick();
                        setAvatar((prev) => ({
                          ...prev,
                          gender: g,
                          outfitId: getDefaultOutfitIdForGender(g),
                        }));
                      }}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold capitalize transition disabled:opacity-60 ${avatar.gender === g
                          ? 'border-[#1D1712] bg-[#1D1712] text-[#FAF8F3]'
                          : 'border-[#D4C8B3] bg-[#F1ECE0] text-[#4E4032] hover:border-[#8C6B4A]'
                        }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Quick Luxury House"
                    value={avatar.outfitId ?? getDefaultOutfitIdForGender(avatar.gender)}
                    onChange={(e) => {
                      const chosen = LUXURY_OUTFITS.find((o) => o.id === e.target.value);
                      if (!chosen) return;
                      sfx.playUiClick();
                      setAvatar((prev) => ({
                        ...prev,
                        outfitId: chosen.id,
                        shirtStyleId: chosen.shirtStyleId,
                        shirtColorHex: chosen.shirtHex,
                        blazerStyleId: chosen.blazerStyleId,
                        blazerColorHex: chosen.topHex,
                        pantsStyleId: chosen.pantsStyleId,
                        pantsColorHex: chosen.bottomHex,
                        shoesStyleId: chosen.shoesStyleId,
                        shoesColorHex: chosen.footwearHex,
                        fabricWeave: chosen.fabric,
                      }));
                    }}
                    className="rounded-xl border border-[#D4C8B3] bg-[#F1ECE0] px-2.5 py-1.5 text-xs text-[#2B2219] focus:outline-none"
                  >
                    {LUXURY_OUTFITS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.brand}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Quick Hair Style"
                    value={
                      avatar.hairStyleId ??
                      (avatar.gender === 'female' ? 'layered-waves' : 'taper-fade')
                    }
                    onChange={(e) => {
                      sfx.playUiClick();
                      setAvatar((prev) => ({
                        ...prev,
                        hairStyleId: e.target.value as AvatarConfig['hairStyleId'],
                      }));
                    }}
                    className="rounded-xl border border-[#D4C8B3] bg-[#F1ECE0] px-2.5 py-1.5 text-xs text-[#2B2219] focus:outline-none"
                  >
                    {HAIR_STYLE_OPTIONS.filter((h) => !h.gender || h.gender === avatar.gender).map(
                      (h) => (
                        <option key={h.id} value={h.id}>
                          {h.label}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              {/* Right 7 Cols: Editorial Pass Verification Card */}
              <div className="space-y-4 lg:col-span-7">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-serif text-3xl font-bold tracking-tight text-[#1D1712]">
                      Step inside.
                    </h2>
                    {otpStage === 'verified' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700/15 px-3 py-1 text-xs font-semibold text-emerald-800">
                        <Check className="h-3.5 w-3.5" /> Verified · Entering StudySquad
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-[#5B4B3B]">
                    Verify with Gmail. Your code opens The Library.
                  </p>
                </div>

                {otpStage === 'email' && (
                  <form onSubmit={handleSendOtp} className="space-y-3">
                    <div>
                      <label
                        htmlFor="entry-name"
                        className="block text-xs font-semibold text-[#3F3226]"
                      >
                        Full Name
                      </label>
                      <input
                        id="entry-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Aarav Sharma"
                        className="mt-1 w-full rounded-xl border border-[#D4C8B3] bg-white px-3.5 py-2.5 text-sm text-[#1D1712] placeholder:text-[#9A8B7A] focus:border-[#8C6B4A] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="entry-campus-email"
                        className="block text-xs font-semibold text-[#3F3226]"
                      >
                        Gmail address
                      </label>
                      <input
                        id="entry-campus-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="alex.chen@gmail.com"
                        className="mt-1 w-full rounded-xl border border-[#D4C8B3] bg-white px-3.5 py-2.5 text-sm text-[#1D1712] placeholder:text-[#9A8B7A] focus:border-[#8C6B4A] focus:outline-none"
                      />
                    </div>

                    {errorMsg && (
                      <p
                        data-testid="campus-auth-error"
                        className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800"
                      >
                        {errorMsg}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={sendingOtp}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1D1712] px-5 py-3 text-sm font-semibold text-[#FAF8F3] shadow-lg transition hover:bg-[#35291E] disabled:opacity-60"
                    >
                      <KeyRound className="h-4 w-4 text-[#D4AF6E]" />
                      {sendingOtp ? 'Sending Verification Code...' : 'Send Verification Code'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </form>
                )}

                {otpStage === 'otp' && (
                  <form onSubmit={handleVerifyOtp} className="space-y-3.5">
                    <p className="text-sm text-[#46382B]">
                      Enter the 6-digit pass sent to{' '}
                      <strong className="font-mono text-[#1D1712]">{email.trim().toLowerCase()}</strong>
                      {mailProvider === 'resend' || mailProvider === 'gmail' ? ' (sent to your inbox)' : ''}.
                    </p>

                    {devOtpBanner && (
                      <button
                        type="button"
                        data-testid="dev-otp-banner"
                        onClick={() => applyOtpString(devOtpBanner, 0)}
                        className="inline-flex items-center gap-2 rounded-full border border-amber-700/25 bg-amber-100/80 px-3.5 py-2 text-left font-mono text-xs text-amber-950 transition hover:bg-amber-200/80"
                      >
                        Local Dev Mode · Auto-Fill Code:{' '}
                        <strong className="text-base tracking-widest">{devOtpBanner}</strong>
                      </button>
                    )}
                    {devOtpBanner && (
                      <p className="text-[11px] leading-relaxed text-[#6B5B4A]">
                        For live inbox delivery, add GMAIL_USER and GMAIL_APP_PASSWORD to .env.local.
                      </p>
                    )}

                    <div className="grid grid-cols-6 gap-2.5" data-testid="otp-box-group">
                      {otpDigits.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => {
                            otpInputsRef.current[idx] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                          aria-label={`OTP digit ${idx + 1}`}
                          value={digit}
                          onFocus={(e) => e.currentTarget.select()}
                          onPaste={(e) => {
                            const txt = e.clipboardData.getData('text');
                            if (txt) {
                              e.preventDefault();
                              applyOtpString(txt, idx);
                            }
                          }}
                          onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          disabled={verifyingOtp}
                          className="h-12 w-full rounded-xl border border-[#C7B89E] bg-white text-center font-mono text-lg font-bold text-[#1D1712] focus:border-[#1D1712] focus:outline-none focus:ring-2 focus:ring-[#C8A464]/45"
                        />
                      ))}
                    </div>

                    {errorMsg && (
                      <p
                        data-testid="campus-auth-error"
                        className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800"
                      >
                        {errorMsg}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={verifyingOtp}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1D1712] px-5 py-3 text-sm font-semibold text-[#FAF8F3] transition hover:bg-[#35291E] disabled:opacity-60"
                    >
                      {verifyingOtp ? 'Entering StudySquad...' : 'Verify & Enter StudySquad'}
                      <ArrowRight className="h-4 w-4 text-[#D4AF6E]" />
                    </button>

                    <div className="flex items-center justify-between text-xs text-[#6B5B4A]">
                      <button
                        type="button"
                        disabled={verifyingOtp}
                        onClick={() => {
                          setOtpStage('email');
                          setErrorMsg(null);
                        }}
                        className="hover:text-[#1D1712]"
                      >
                        Change Gmail
                      </button>
                      <button
                        type="button"
                        disabled={verifyingOtp || cooldownSec > 0 || sendingOtp}
                        onClick={() => void handleSendOtp()}
                        className="inline-flex items-center gap-1 hover:text-[#1D1712] disabled:opacity-45"
                      >
                        <RefreshCw className="h-3 w-3" />
                        {cooldownSec > 0 ? `Resend in ${cooldownSec}s` : 'Resend code'}
                      </button>
                    </div>
                  </form>
                )}

                {otpStage === 'verified' && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-3 pt-2"
                  >
                    <div
                      data-testid="otp-verified-banner"
                      className="flex items-center gap-2.5 rounded-xl border border-emerald-700/30 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900"
                    >
                      <MailCheck className="h-4 w-4 text-emerald-700" />
                      <span>Verified · Entering StudySquad</span>
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Stark Museum-Clean Editorial Footer */}
        <footer
          data-testid="landing-scroll-section"
          className="mt-10 rounded-t-3xl bg-[#0D0B09]/96 px-8 py-14 text-[#FAF8F3]"
        >
          <div className="grid grid-cols-2 gap-8 border-b border-white/12 pb-10 md:grid-cols-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8A464]">Library</p>
              <ul className="mt-3 space-y-1.5 text-xs text-white/70">
                <li>Eight Connected Levels (G–7F)</li>
                <li>24 Gender-Zoned Tables</li>
                <li>Grand Curved Walnut Stairs</li>
              </ul>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8A464]">2026 Syllabus</p>
              <ul className="mt-3 space-y-1.5 text-xs text-white/70">
                <li>35+ Open Engineering PDFs</li>
                <li>50–600 Page Range Streaming</li>
                <li>10-Min Auto-Return Tracking</li>
              </ul>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8A464]">Tools</p>
              <ul className="mt-3 space-y-1.5 text-xs text-white/70">
                <li>4-Seat WebRTC Audio</li>
                <li>Single-Veto YouTube Sync</li>
                <li>18-Credit SGPA Predictor</li>
              </ul>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8A464]">Global Campus</p>
              <ul className="mt-3 space-y-1.5 text-xs text-white/70">
                <li>Gmail OTP</li>
                <li>Zero Bots · Live Humans</li>
                <li>10.0 / 4.0 GPA Predictor</li>
              </ul>
            </div>
          </div>
          <p className="mt-8 font-serif text-5xl font-bold tracking-tight text-[#FAF8F3] sm:text-7xl">
            StudySquad
          </p>
        </footer>
      </main>

      {/* Lettra Off-White Editorial Drawer (#FAF8F3) — sharp live 3D scene preserved on left */}
      <AnimatePresence>
        {drawerTopic && (
          <div className="fixed inset-0 z-50 flex justify-end bg-gradient-to-r from-transparent via-black/10 to-black/35">
            <motion.aside
              data-testid="editorial-side-drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="h-full w-full max-w-md overflow-y-auto bg-[#FAF8F3] p-8 text-[#1D1712] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#DFD5C3] pb-4">
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8C6B4A]">
                  {drawerTopic === 'books' ? 'Global Engineering Stacks' : 'Table Isolation & Rules'}
                </span>
                <button
                  type="button"
                  aria-label="Close drawer"
                  onClick={() => setDrawerTopic(null)}
                  className="rounded-full border border-[#DFD5C3] p-2 text-[#4E4032] hover:bg-[#EFE8D8]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {drawerTopic === 'books' ? (
                <div className="mt-6 space-y-4">
                  <h3 className="font-serif text-3xl font-bold leading-tight">
                    Real university textbooks, streamed cleanly by byte range.
                  </h3>
                  <p className="text-sm leading-relaxed text-[#46382B]">
                    Every floor houses sixteen curated Engineering volumes spanning Computing (<code className="font-mono text-xs text-[#7A4B2E]">26CSE1002J</code>),
                    Mathematics (<code className="font-mono text-xs text-[#7A4B2E]">26MAB1001T</code>), Chemistry (<code className="font-mono text-xs text-[#7A4B2E]">26CYB1002J</code>),
                    Computational Biology (<code className="font-mono text-xs text-[#7A4B2E]">26BTB1001T</code>),
                    ECE, Mechanical, and Cybersecurity — paired with Open Library catalog links.
                  </p>
                  <p className="text-sm leading-relaxed text-[#46382B]">
                    Only the two currently visible PDF pages are fetched into memory via HTTP Range requests,
                    while taking any book removes that physical volume from its bookcase slot and returns it
                    automatically after 10 minutes of inactivity.
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  <h3 className="font-serif text-3xl font-bold leading-tight">
                    Silent atrium by default. Strict 4-seat focus inside your table.
                  </h3>
                  <p className="text-sm leading-relaxed text-[#46382B]">
                    Each floor enforces six zoned study tables: Table 1 Co-Ed, Tables 2–3 Women Only, and
                    Tables 4–6 Men Only, backed by live peer seat consent (Are you comfortable if I sit here?).
                  </p>
                  <p className="text-sm leading-relaxed text-[#46382B]">
                    WebRTC voice and screen sharing remain isolated to your 4 seated tablemates, and any shared
                    YouTube study playback requires unanimous approval — even one single veto cancels playback immediately.
                  </p>
                </div>
              )}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
