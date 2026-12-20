'use client';

import { useState } from 'react';
import type { Subject } from '@/lib/types';

interface ExamCountdownProps {
  subjects: Subject[];
  selectedLanguageCode: string;
  onUpdateExamDate: (subjectId: string, date: string) => void;
}

export function ExamCountdown({
  subjects,
  selectedLanguageCode,
  onUpdateExamDate,
}: ExamCountdownProps) {
  const [now] = useState(() => Date.now());

  // Show ONLY the 4 Core 2026 Courses + the 1 Selected Language Elective (5 rows total)
  const visibleSubjects = subjects
    .filter((s) => {
      if (s.category !== 'language') return true;
      return s.code === selectedLanguageCode || s.name.includes(selectedLanguageCode);
    })
    .slice(0, 5);

  return (
    <section className="glass-panel flex h-full flex-col justify-between p-6">
      <div>
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-tight text-white">
              Upcoming exams
            </h2>
            <p className="mt-1 text-xs text-white/45">
              {visibleSubjects.length > 0 ? 'Set a date on any subject to count down to it' : 'Your subjects and exam dates appear here'}
            </p>
          </div>
          <span className="font-mono text-xs text-white/45">
            {visibleSubjects.length} courses
          </span>
        </div>

        {/* Clean Hairline-Divided Rows (Zero Box-Inside-Box) */}
        {visibleSubjects.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <svg viewBox="0 0 48 48" className="h-10 w-10 text-zinc-400" aria-hidden="true">
              <rect x="8" y="10" width="32" height="30" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M8 18h32M16 6v8M32 6v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <circle cx="31" cy="30" r="3.5" fill="#e8a831" />
            </svg>
            <p className="text-sm font-medium text-white">No exams yet</p>
            <p className="max-w-[16rem] text-xs leading-5 text-zinc-400">
              Add your subjects under Syllabus and notes, then give each one an exam date.
            </p>
          </div>
        )}
        <div className="divide-y divide-white/[0.06]">
          {visibleSubjects.map((subj) => {
            const daysLeft = subj.target_exam_date
              ? Math.max(
                  0,
                  Math.ceil(
                    (new Date(`${subj.target_exam_date}T00:00:00`).getTime() - now) /
                      86400000
                  )
                )
              : null;

            return (
              <div
                key={subj.id}
                className="flex items-center justify-between gap-3 py-3.5"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      daysLeft !== null && daysLeft <= 9
                        ? 'bg-rose-400'
                        : daysLeft !== null && daysLeft <= 14
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">
                      {subj.name}
                    </p>
                    <input
                      type="date"
                      value={subj.target_exam_date ?? ''}
                      onChange={(e) => onUpdateExamDate(subj.id, e.target.value)}
                      aria-label={`Exam date for ${subj.name}`}
                      className="mt-0.5 bg-transparent font-mono text-[12.5px] text-white/45 focus:text-white focus:outline-none"
                    />
                  </div>
                </div>

                <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-white/85">
                  {daysLeft !== null ? `${daysLeft}d` : '—'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
