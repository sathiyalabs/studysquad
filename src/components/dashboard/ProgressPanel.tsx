'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Lock } from 'lucide-react';
import { MILESTONES, useProgress } from '@/lib/progress';

const NEXT_STEP: Record<string, { hint: string; label: string; href: string }> = {
  'first-book': { hint: 'open any book in the library.', label: 'Open the library', href: '/library' },
  'five-books': { hint: 'explore five different books.', label: 'Browse the library', href: '/library' },
  'first-answer': { hint: 'try a practice question and check it.', label: 'Practice sets', href: '/library?kind=practice' },
  'practice-set': { hint: 'mark every answer in one practice set.', label: 'Practice sets', href: '/library?kind=practice' },
  'first-seat': { hint: 'take a seat at a table in the 3D library.', label: 'Walk in', href: '/common-room' },
  'first-focus': { hint: 'add a task to Today’s Focus and tick it off.', label: 'Plan a block', href: '#todays-focus' },
  'focus-hour': { hint: 'reach sixty minutes of finished tasks.', label: 'Plan a block', href: '#todays-focus' },
  'first-chapter': { hint: 'mark a chapter as completed.', label: 'Syllabus', href: '/dashboard?tab=syllabus' },
};

/** Private progress: totals and quiet milestones, kept in this browser. */
export function ProgressPanel() {
  const p = useProgress();
  const reduceMotion = useReducedMotion();
  const earnedCount = MILESTONES.filter((m) => p.milestones[m.id]).length;
  const next = MILESTONES.find((m) => !p.milestones[m.id]);
  const stats = [
    { label: 'Focus minutes', value: p.focusMinutes },
    { label: 'Books opened', value: p.booksOpened.length },
    { label: 'Answers checked', value: p.answersChecked },
    { label: 'Chapters done', value: p.chaptersDone },
  ];

  return (
    <section className="glass-panel rounded-3xl p-6" aria-labelledby="progress-heading" data-testid="progress-panel">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="progress-heading" className="font-display text-lg font-semibold text-white">
            Your progress
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">Kept on this device. Nobody else sees it.</p>
        </div>
        <p className="font-mono text-xs text-zinc-400">
          {earnedCount} of {MILESTONES.length} milestones
        </p>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
            <dt className="text-[11px] font-medium text-zinc-400">{s.label}</dt>
            <dd className="mt-1 font-display text-2xl font-semibold tabular-nums text-white">{s.value}</dd>
          </div>
        ))}
      </dl>

      <ul className="mt-5 flex flex-wrap gap-2" aria-label="Milestones">
        {MILESTONES.map((m, i) => {
          const earned = Boolean(p.milestones[m.id]);
          return (
            <motion.li
              key={m.id}
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduceMotion ? 0 : i * 0.035, type: 'spring', stiffness: 420, damping: 30 }}
              className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-xs font-medium ${
                earned ? 'border-amber-500/50 bg-amber-500/10 text-white' : 'border-white/10 text-zinc-500'
              }`}
              title={m.detail}
            >
              {earned ? (
                <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" aria-hidden="true">
                  <path d="M10 1.2 17.6 5.6v8.8L10 18.8 2.4 14.4V5.6Z" fill="#e8590c" />
                  <path d="m6.6 10.2 2.3 2.2 4.4-4.6" fill="none" stroke="#141414" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>
                {m.title}
                <span className="sr-only">{earned ? ', earned' : ', not yet'}</span>
              </span>
            </motion.li>
          );
        })}
      </ul>

      {next && NEXT_STEP[next.id] && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <p className="text-sm text-zinc-300">
            <span className="font-semibold text-white">Next milestone:</span> {NEXT_STEP[next.id].hint}
          </p>
          <Link
            href={NEXT_STEP[next.id].href}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-semibold text-black transition-transform hover:-translate-y-0.5 motion-reduce:transform-none"
          >
            {NEXT_STEP[next.id].label}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}
    </section>
  );
}
