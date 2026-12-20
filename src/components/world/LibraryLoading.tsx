'use client';

import { useEffect, useState } from 'react';

const TIPS = [
  'Walk with W, A, S and D, or drag on a phone.',
  'Press E near a chair to sit down.',
  'Every book on the shelves is free to read.',
  'Your progress stays on this device.',
];

/** Calm placeholder while the library loads. Works without motion too. */
export function LibraryLoading({ label = 'Opening the library…' }: { label?: string }) {
  const [tipIndex, setTipIndex] = useState(0);
  useEffect(() => {
    // Rotate tips while loading takes a while; the first one shows straight away.
    const id = window.setInterval(() => setTipIndex((i) => (i + 1) % TIPS.length), 3500);
    return () => window.clearInterval(id);
  }, []);
  const tip = TIPS[tipIndex];
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#f1f2f5] px-6 text-center text-[#1c2747]"
      role="status"
      aria-live="polite"
      data-testid="library-loading"
    >
      <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden="true">
        <path d="M32 4 56.2 18v28L32 60 7.8 46V18Z" fill="none" stroke="#d5d9e2" strokeWidth="3" />
        <path
          d="M32 4 56.2 18v28L32 60 7.8 46V18Z"
          fill="none"
          stroke="#e8a831"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="168"
          className="animate-[ss-trace_1.6s_ease-in-out_infinite] motion-reduce:animate-none"
        />
      </svg>
      <div>
        <p className="text-base font-semibold">{label}</p>
        <p className="mt-1 text-sm text-[#4e5670]">{tip}</p>
      </div>
    </div>
  );
}
