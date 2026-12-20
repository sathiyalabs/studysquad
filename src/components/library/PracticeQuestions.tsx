'use client';

import { useRef, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import type { PracticeQuestion } from '@/config/library-catalog';
import { recordAnswerChecked, recordPracticeSetFinished } from '@/lib/progress';

type Verdict = 'got' | 'review';

export function PracticeQuestions({ questions, resourceId }: { questions: PracticeQuestion[]; resourceId: string }) {
  const [shown, setShown] = useState<Set<number>>(new Set());
  const [verdicts, setVerdicts] = useState<Map<number, Verdict>>(new Map());
  const checkedOnce = useRef<Set<number>>(new Set());
  const allShown = shown.size === questions.length;
  const answered = verdicts.size;
  const got = [...verdicts.values()].filter((v) => v === 'got').length;
  const finished = answered === questions.length;

  function reveal(i: number) {
    setShown((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
    if (!checkedOnce.current.has(i)) {
      checkedOnce.current.add(i);
      recordAnswerChecked();
    }
  }

  function mark(i: number, v: Verdict) {
    setVerdicts((prev) => {
      const next = new Map(prev);
      next.set(i, v);
      if (next.size === questions.length) recordPracticeSetFinished(resourceId);
      return next;
    });
  }

  function restart() {
    setShown(new Set());
    setVerdicts(new Map());
    document.getElementById('questions-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const pct = Math.round((answered / Math.max(1, questions.length)) * 100);

  return (
    <section aria-labelledby="questions-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="questions-heading" className="site-display scroll-mt-24 text-[1.7rem] text-ink">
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
      <p className="mt-2 text-[0.98rem] text-muted">Try each one first, check the answer, then mark how you did.</p>

      <div className="mt-5" aria-live="polite">
        <div className="flex items-center justify-between text-[0.88rem] font-medium text-muted">
          <span>
            {answered} of {questions.length} marked
          </span>
          {answered > 0 && <span>{got} got it</span>}
        </div>
        <div
          className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper-2"
          role="progressbar"
          aria-label="Questions marked"
          aria-valuemin={0}
          aria-valuemax={questions.length}
          aria-valuenow={answered}
        >
          <div className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out motion-reduce:transition-none" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <ol className="mt-6 space-y-4">
        {questions.map((q, i) => {
          const open = shown.has(i);
          const answerId = `answer-${i}`;
          const verdict = verdicts.get(i);
          return (
            <li
              key={i}
              className={`site-card p-5 transition-colors duration-300 ${
                verdict === 'got' ? 'border-[#b7d6c6]' : verdict === 'review' ? 'border-[#e3c27e]' : ''
              }`}
            >
              <div className="flex gap-4">
                <span
                  className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-[0.9rem] font-semibold transition-colors duration-300 ${
                    verdict === 'got'
                      ? 'bg-ok text-[#ffffff]'
                      : verdict === 'review'
                        ? 'bg-brand text-ink'
                        : 'bg-paper-2 text-ink'
                  }`}
                >
                  {verdict === 'got' ? <Check className="h-3.5 w-3.5" aria-label="Got it" /> : i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[1.05rem] font-medium leading-7 text-ink [overflow-wrap:anywhere]">{q.question}</p>
                  <button
                    type="button"
                    className="mt-3 inline-flex min-h-10 items-center rounded-lg border border-[#b9bfcd] px-3.5 text-[0.95rem] font-medium text-ink-2 hover:border-ink hover:text-ink"
                    aria-expanded={open}
                    aria-controls={answerId}
                    onClick={() => reveal(i)}
                  >
                    {open ? 'Hide answer' : 'Show answer'}
                  </button>
                  <div id={answerId} hidden={!open} className="mt-3 rounded-lg bg-ok-soft p-4 text-[0.95rem] leading-7 text-ink">
                    {q.answer}
                    <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={`How did question ${i + 1} go?`}>
                      <button
                        type="button"
                        aria-pressed={verdict === 'got'}
                        onClick={() => mark(i, 'got')}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#b7d6c6] bg-card px-3 text-[0.95rem] font-medium text-ok aria-pressed:bg-ok aria-pressed:text-[#ffffff]"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />I got it
                      </button>
                      <button
                        type="button"
                        aria-pressed={verdict === 'review'}
                        onClick={() => mark(i, 'review')}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#e3c27e] bg-card px-3 text-[0.95rem] font-medium text-brand-ink aria-pressed:bg-brand aria-pressed:text-night"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Review later
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {finished && (
        <div className="site-card mt-6 flex flex-wrap items-center justify-between gap-4 p-5" role="status">
          <div>
            <p className="site-title text-[1.25rem] text-ink">
              You got {got} of {questions.length}.
            </p>
            <p className="mt-1 text-[0.95rem] text-muted">
              {got === questions.length
                ? 'Every one. Come back in a few days to keep it fresh.'
                : 'The ones to review are marked in orange.'}
            </p>
          </div>
          <button type="button" onClick={restart} className="site-btn site-btn-secondary">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try the set again
          </button>
        </div>
      )}
    </section>
  );
}
