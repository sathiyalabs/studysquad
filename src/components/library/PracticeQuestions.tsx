'use client';

import { useState } from 'react';
import type { PracticeQuestion } from '@/config/library-catalog';

export function PracticeQuestions({ questions }: { questions: PracticeQuestion[] }) {
  const [shown, setShown] = useState<Set<number>>(new Set());
  const allShown = shown.size === questions.length;

  function toggle(i: number) {
    setShown((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  return (
    <section aria-labelledby="questions-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="questions-heading" className="text-xl font-semibold tracking-[-0.02em] text-ink">
          {questions.length} questions
        </h2>
        <button
          type="button"
          className="site-btn site-btn-secondary"
          onClick={() => setShown(allShown ? new Set() : new Set(questions.map((_, i) => i)))}
        >
          {allShown ? 'Hide all answers' : 'Show all answers'}
        </button>
      </div>
      <p className="mt-2 text-sm text-muted">Try each one first, then check your answer.</p>
      <ol className="mt-6 space-y-4">
        {questions.map((q, i) => {
          const open = shown.has(i);
          const answerId = `answer-${i}`;
          return (
            <li key={i} className="site-card p-5">
              <div className="flex gap-4">
                <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-paper-2 font-mono text-xs font-semibold text-ink">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium leading-7 text-ink [overflow-wrap:anywhere]">{q.question}</p>
                  <button
                    type="button"
                    className="mt-3 inline-flex min-h-10 items-center rounded-full border border-line px-3.5 text-sm font-medium text-ink-2 hover:border-ink hover:text-ink"
                    aria-expanded={open}
                    aria-controls={answerId}
                    onClick={() => toggle(i)}
                  >
                    {open ? 'Hide answer' : 'Show answer'}
                  </button>
                  <div id={answerId} hidden={!open} className="mt-3 rounded-xl bg-[#f1f9f4] p-4 text-[0.95rem] leading-7 text-ink">
                    {q.answer}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
