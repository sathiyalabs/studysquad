'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { MILESTONE_EVENT } from '@/lib/progress';

interface Toast {
  key: number;
  title: string;
  detail: string;
}

/**
 * Shows a quiet note when a student reaches a private milestone.
 * One at a time, announced politely to screen readers, gone after a few seconds.
 */
export function MilestoneToaster() {
  const [queue, setQueue] = useState<Toast[]>([]);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const onMilestone = (e: Event) => {
      const detail = (e as CustomEvent<{ title?: string; detail?: string }>).detail;
      if (!detail?.title) return;
      setQueue((q) => [...q, { key: Date.now() + Math.random(), title: detail.title!, detail: detail.detail ?? '' }].slice(-3));
    };
    window.addEventListener(MILESTONE_EVENT, onMilestone);
    return () => window.removeEventListener(MILESTONE_EVENT, onMilestone);
  }, []);

  const current = queue[0];

  useEffect(() => {
    if (!current) return;
    const id = window.setTimeout(() => setQueue((q) => q.slice(1)), 4600);
    return () => window.clearTimeout(id);
  }, [current]);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[80] flex justify-center px-4"
    >
      <AnimatePresence mode="wait">
        {current && (
          <motion.div
            key={current.key}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="pointer-events-auto flex max-w-sm items-center gap-3 rounded-xl border border-[#2f3a5a] bg-[#121a33] py-3 pl-3 pr-5 text-[#ffffff] shadow-[0_20px_44px_-18px_rgba(18,26,51,0.7)]"
            role="status"
            data-testid="milestone-toast"
          >
            <span className="relative grid h-10 w-10 shrink-0 place-items-center" aria-hidden="true">
              <svg viewBox="0 0 40 40" className="h-10 w-10">
                <path d="M20 2.5 35.2 11.25v17.5L20 37.5 4.8 28.75v-17.5Z" fill="#e8a831" />
                <path d="m13.5 20.5 4.6 4.5 8.4-9" fill="none" stroke="#121a33" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {!reduceMotion && (
                <motion.span
                  className="absolute inset-0 rounded-full border-2 border-[#e8a831]"
                  initial={{ opacity: 0.7, scale: 0.6 }}
                  animate={{ opacity: 0, scale: 1.5 }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                />
              )}
            </span>
            <span className="min-w-0">
              <span className="block text-[0.85rem] font-semibold text-[#e8a831]">Milestone reached</span>
              <span className="block font-[family-name:var(--font-literata)] text-[1.02rem] font-semibold leading-6">{current.title}</span>
              {current.detail && <span className="block text-[0.86rem] leading-5 text-[#c8cddb]">{current.detail}</span>}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
