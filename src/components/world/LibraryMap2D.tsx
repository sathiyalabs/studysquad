'use client';

import Link from 'next/link';
import { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Box, Pause, Play, RotateCcw } from 'lucide-react';
import { ALL_LIBRARY_TABLES, canGenderSitAtTable, tableSubjectName, zoneLabel } from '@/lib/three/library-architecture';
import { KIND_SINGULAR, READER_PDF_RESOURCES, SUBJECT_LABELS } from '@/config/library-catalog';
import { loadScholarEntry } from '@/lib/demo-store';
import { recordFocus, recordSeatTaken } from '@/lib/progress';
import type { AvatarGender } from '@/lib/types';

interface Props {
  roomTitle: string;
  webglAvailable: boolean;
  /** Why the 2D view is showing, if it wasn't the student's choice. */
  reason?: 'no-webgl' | 'webgl-failed' | null;
  onTry3D: () => void;
}

const ZONE_STYLE = {
  coed: { fill: '#fdeadf', stroke: '#e8590c', text: '#b03f07' },
  women: { fill: '#f3ecfb', stroke: '#8b5cf6', text: '#5b21b6' },
  men: { fill: '#e8f1fb', stroke: '#3b82f6', text: '#1d4f8f' },
} as const;

const PRESETS = [25, 50] as const;

/**
 * The library without 3D: a floor plan to pick a table, a focus timer, and the open shelves.
 * Used when WebGL is missing or slow, or when a student simply prefers it.
 */
export function LibraryMap2D({ roomTitle, webglAvailable, reason, onTry3D }: Props) {
  const tables = useMemo(() => ALL_LIBRARY_TABLES.filter((t) => t.floor === 0), []);
  const [gender, setGender] = useState<AvatarGender>('female');
  const [seatTableId, setSeatTableId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const timerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    queueMicrotask(() => setGender(loadScholarEntry().avatar.gender));
  }, []);

  const seated = tables.find((t) => t.id === seatTableId) ?? null;

  function sit(tableId: string) {
    const table = tables.find((t) => t.id === tableId);
    if (!table) return;
    const rule = canGenderSitAtTable(gender, table.zone);
    if (!rule.allowed) {
      setNotice(`Table ${table.tableNumber} is ${zoneLabel(table.zone).toLowerCase()}. Try table 1, which is open to everyone.`);
      return;
    }
    setNotice(null);
    setSeatTableId(tableId);
    recordSeatTaken();
    window.setTimeout(() => timerRef.current?.focus(), 50);
  }

  const shelves = useMemo(() => {
    const bySubject = new Map<string, typeof READER_PDF_RESOURCES>();
    for (const r of READER_PDF_RESOURCES) {
      const key = SUBJECT_LABELS[r.subjects[0]];
      bySubject.set(key, [...(bySubject.get(key) ?? []), r]);
    }
    return [...bySubject.entries()];
  }, []);

  return (
    <div className="min-h-screen bg-[#f4f2f0] text-[#141414]" data-testid="library-2d">
      <header className="sticky top-0 z-20 border-b border-[#dcd8d1] bg-[#f4f2f0]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <Link href="/dashboard" className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-[#2e2c29] hover:text-[#141414]">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Dashboard
          </Link>
          {webglAvailable ? (
            <button
              type="button"
              onClick={onTry3D}
              className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#141414] px-4 text-sm font-semibold text-[#ffffff] transition hover:-translate-y-0.5 motion-reduce:transform-none"
              data-testid="switch-to-3d"
            >
              <Box className="h-4 w-4" aria-hidden="true" />
              Open the 3D library
            </button>
          ) : (
            <span className="text-xs text-[#5b5853]">3D isn’t available in this browser</span>
          )}
        </div>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-5 pb-24 pt-8 sm:px-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#b03f07]">Simple view</p>
        <h1 className="mt-2 text-[2rem] font-semibold leading-tight tracking-[-0.03em] sm:text-[2.5rem]">{roomTitle}</h1>
        <p className="mt-2 max-w-2xl text-[#2e2c29]">
          {reason === 'no-webgl' || reason === 'webgl-failed'
            ? 'This browser can’t draw the 3D hall, so here is the same library as a floor plan. Pick a table, start a focus block and read from the shelves.'
            : 'The same library as a floor plan. Pick a table, start a focus block and read from the shelves. It’s lighter on slow phones and older laptops.'}
        </p>

        <section aria-labelledby="tables-heading" className="mt-10">
          <h2 id="tables-heading" className="text-lg font-semibold">Pick a table</h2>
          <p className="mt-1 text-sm text-[#5b5853]">Ground floor. Each table seats four.</p>

          <div className="mt-5 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
            <div className="rounded-3xl border border-[#dcd8d1] bg-[#ffffff] p-4 sm:p-6">
              <svg viewBox="0 0 400 260" className="h-auto w-full" role="img" aria-label="Floor plan with six tables in two rows">
                <rect x="6" y="6" width="388" height="248" rx="18" fill="#faf8f5" stroke="#dcd8d1" />
                <rect x="170" y="118" width="60" height="24" rx="6" fill="#ebe8e3" />
                <text x="200" y="134" textAnchor="middle" fontSize="9" fill="#5b5853">Entrance</text>
                {tables.map((t) => {
                  const cx = 200 + t.x * 24;
                  const cy = 130 + t.z * 13;
                  const z = ZONE_STYLE[t.zone];
                  const active = t.id === seatTableId;
                  return (
                    <g key={t.id}>
                      <rect
                        x={cx - 34}
                        y={cy - 16}
                        width="68"
                        height="32"
                        rx="8"
                        fill={active ? z.stroke : z.fill}
                        stroke={z.stroke}
                        strokeWidth={active ? 2.5 : 1.2}
                        className="transition-[fill] duration-300"
                      />
                      {[-1, 1].map((sx) =>
                        [-1, 1].map((sz) => (
                          <circle
                            key={`${sx}${sz}`}
                            cx={cx + sx * 18}
                            cy={cy + sz * 24}
                            r="5"
                            fill={active && sx === -1 && sz === 1 ? '#141414' : '#ffffff'}
                            stroke={z.stroke}
                          />
                        ))
                      )}
                      <text x={cx} y={cy + 4} textAnchor="middle" fontSize="11" fontWeight="600" fill={active ? '#ffffff' : z.text}>
                        T{t.tableNumber}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <ul className="mt-4 flex flex-wrap gap-3 text-xs text-[#5b5853]" aria-label="Key">
                {(['coed', 'women', 'men'] as const).map((zone) => (
                  <li key={zone} className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: ZONE_STYLE[zone].stroke }} />
                    {zoneLabel(zone)}
                  </li>
                ))}
              </ul>
            </div>

            <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1" aria-label="Tables">
              {tables.map((t) => {
                const allowed = canGenderSitAtTable(gender, t.zone).allowed;
                const active = t.id === seatTableId;
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => sit(t.id)}
                      aria-pressed={active}
                      className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                        active
                          ? 'border-[#141414] bg-[#141414] text-[#ffffff]'
                          : 'border-[#dcd8d1] bg-[#ffffff] hover:border-[#141414]'
                      } ${allowed ? '' : 'opacity-60'}`}
                    >
                      <span>
                        <span className="block text-sm font-semibold">
                          Table {t.tableNumber} · {tableSubjectName(t.subjectCode)}
                        </span>
                        <span className={`block text-xs ${active ? 'text-[#cfcac3]' : 'text-[#5b5853]'}`}>
                          {zoneLabel(t.zone)}
                          {!allowed && ' · not for your avatar'}
                        </span>
                      </span>
                      <span className="text-xs font-semibold">{active ? 'Your seat' : 'Sit here'}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          {notice && (
            <p role="alert" className="mt-4 rounded-xl border border-[#f3c3a6] bg-[#fdeadf] px-4 py-3 text-sm text-[#7c2d05]">
              {notice}
            </p>
          )}
        </section>

        {seated && (
          <FocusTimer
            ref={timerRef}
            tableName={`Table ${seated.tableNumber} · ${tableSubjectName(seated.subjectCode)}`}
            onLeave={() => setSeatTableId(null)}
          />
        )}

        <section aria-labelledby="shelves-heading" className="mt-14">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="shelves-heading" className="text-lg font-semibold">On the shelves</h2>
              <p className="mt-1 text-sm text-[#5b5853]">The openly licensed books you can also open in the 3D hall.</p>
            </div>
            <Link href="/library" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[#141414] underline-offset-4 hover:underline">
              Whole library
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-6 space-y-8">
            {shelves.map(([subject, books]) => (
              <div key={subject}>
                <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5b5853]">{subject}</h3>
                <ul className="mt-3 flex gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]">
                  {books.map((b, i) => (
                    <li key={b.id} className="shrink-0">
                      <Link
                        href={`/library/${b.id}`}
                        className="group flex h-44 w-32 flex-col justify-between rounded-r-lg rounded-l-sm border-l-[6px] p-3 text-[#ffffff] shadow-[inset_-8px_0_12px_-10px_rgba(0,0,0,0.5)] transition hover:-translate-y-1 motion-reduce:transform-none"
                        style={{ background: SPINES[i % SPINES.length], borderLeftColor: 'rgba(0,0,0,0.25)' }}
                      >
                        <span className="text-[10px] font-medium uppercase tracking-wider text-[#ffffff]/70">{KIND_SINGULAR[b.kind]}</span>
                        <span className="text-sm font-semibold leading-snug">{b.title}</span>
                        <span className="text-[10px] text-[#ffffff]/70">{b.license.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

const SPINES = ['#1f3a5f', '#5c1f26', '#2e4a3a', '#3b2a4f', '#6b2e1f', '#24436b', '#34405a', '#4a3b22'];


const FocusTimer = forwardRef<HTMLElement, { tableName: string; onLeave: () => void }>(function FocusTimer(
  { tableName, onLeave },
  ref
) {
  const [preset, setPreset] = useState<(typeof PRESETS)[number]>(25);
  const [left, setLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!running || left > 0) return;
    queueMicrotask(() => {
      setRunning(false);
      setDone(true);
    });
    recordFocus(preset);
  }, [running, left, preset]);

  function choose(p: (typeof PRESETS)[number]) {
    setPreset(p);
    setLeft(p * 60);
    setRunning(false);
    setDone(false);
  }

  const total = preset * 60;
  const pct = 1 - left / total;
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const r = 54;
  const c = 2 * Math.PI * r;

  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-labelledby="timer-heading"
      className="mt-8 rounded-3xl border border-[#dcd8d1] bg-[#ffffff] p-6 outline-none sm:p-8"
      data-testid="focus-timer"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5b5853]">You’re at {tableName}</p>
          <h2 id="timer-heading" className="mt-1 text-lg font-semibold">Focus block</h2>
        </div>
        <button type="button" onClick={onLeave} className="text-sm font-medium text-[#2e2c29] underline-offset-4 hover:underline">
          Leave the table
        </button>
      </div>
      <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
        <svg viewBox="0 0 128 128" className="h-40 w-40 shrink-0" aria-hidden="true">
          <circle cx="64" cy="64" r={r} fill="none" stroke="#ebe8e3" strokeWidth="8" />
          <circle
            cx="64"
            cy="64"
            r={r}
            fill="none"
            stroke="#e8590c"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - pct)}
            transform="rotate(-90 64 64)"
            className="transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none"
          />
          <text x="64" y="70" textAnchor="middle" fontSize="22" fontWeight="600" fill="#141414" fontFamily="ui-monospace, monospace">
            {mm}:{ss}
          </text>
        </svg>
        <div className="w-full space-y-4">
          <div className="flex gap-2" role="radiogroup" aria-label="Block length">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={preset === p}
                onClick={() => choose(p)}
                className="site-chip min-h-10"
              >
                {p} minutes
              </button>
            ))}
          </div>
          <p className="sr-only" aria-live="polite">
            {running ? `${mm} minutes ${ss} seconds left` : done ? 'Focus block finished.' : ''}
          </p>
          {done ? (
            <div className="rounded-2xl bg-[#f1f9f4] p-4" role="status">
              <p className="font-semibold text-[#17663a]">Block finished. {preset} minutes added to your progress.</p>
              <p className="mt-1 text-sm text-[#2e2c29]">Take a short break, then start another if you like.</p>
            </div>
          ) : null}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                if (done) choose(preset);
                setRunning((v) => !v);
              }}
              className="site-btn site-btn-primary h-11"
              data-testid="timer-toggle"
            >
              {running ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
              {running ? 'Pause' : left < total && !done ? 'Resume' : 'Start'}
            </button>
            <button type="button" onClick={() => choose(preset)} className="site-btn site-btn-secondary h-11">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>
      </div>
    </section>
  );
});
