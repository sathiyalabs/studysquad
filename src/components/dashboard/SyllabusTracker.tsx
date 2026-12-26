'use client';

import { useState } from 'react';
import { BookMarked, ChevronDown, ChevronRight, Plus } from 'lucide-react';
import type { Chapter, ChapterStatus, Subject } from '@/lib/types';

interface SyllabusTrackerProps {
  subjects: Subject[];
  chapters: Chapter[];
  onAddSubject: (name: string, colorAccent: string) => void;
  onAddChapter: (subjectId: string, title: string, unitNumber: number) => void;
  onUpdateChapterStatus: (chapterId: string, status: ChapterStatus) => void;
}

const STATUS_OPTIONS: ChapterStatus[] = [
  'Not Started',
  'In Progress',
  'Completed',
  'Revised',
];

const STATUS_BADGE: Record<ChapterStatus, string> = {
  'Not Started': 'border-white/10 bg-white/[0.04] text-zinc-400',
  'In Progress': 'border-amber-500/35 bg-amber-500/15 text-amber-300',
  Completed: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
  Revised: 'border-indigo-500/35 bg-indigo-500/15 text-indigo-300',
};

const ACCENT_PALETTE = ['#F59E0B', '#34D399', '#60A5FA', '#A78BFA', '#FB7185'];

export function SyllabusTracker({
  subjects,
  chapters,
  onAddSubject,
  onAddChapter,
  onUpdateChapterStatus,
}: SyllabusTrackerProps) {
  const [expandedId, setExpandedId] = useState<string | null>(subjects[0]?.id ?? null);
  const [languageFilter, setLanguageFilter] = useState<string>('ALL');
  const [showAddSubject, setShowAddSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectColor, setNewSubjectColor] = useState(ACCENT_PALETTE[0]);
  const [newChapterTitle, setNewChapterTitle] = useState('');

  const visibleSubjects = subjects.filter((s) => {
    if (s.category !== 'language') return true;
    if (languageFilter === 'ALL') return true;
    return s.code === languageFilter || s.name.includes(languageFilter);
  });

  function handleCreateSubject(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newSubjectName.trim();
    if (!trimmed) return;
    onAddSubject(trimmed, newSubjectColor);
    setNewSubjectName('');
    setShowAddSubject(false);
  }

  function handleCreateChapter(e: React.FormEvent, subjectId: string, nextUnit: number) {
    e.preventDefault();
    const trimmed = newChapterTitle.trim();
    if (!trimmed) return;
    onAddChapter(subjectId, trimmed, nextUnit);
    setNewChapterTitle('');
  }

  return (
    <section className="glass-panel rounded-3xl p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <BookMarked className="h-4.5 w-4.5 text-white/55" strokeWidth={1.6} />
          <div>
            <h2 className="font-display text-lg font-semibold tracking-tight text-white">
              2026 Syllabus
            </h2>
            <p className="text-xs text-zinc-400">
              Global Engineering Curriculum · Unit progress
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
            aria-label="Foreign language elective filter"
            className="rounded-xl border border-white/10 bg-[#0B0D12] px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none"
          >
            <option value="ALL">All 4 Languages</option>
            <option value="26LCA1003J">French (26LCA1003J)</option>
            <option value="26LCA1004J">German (26LCA1004J)</option>
            <option value="26LCA1005J">Japanese (26LCA1005J)</option>
            <option value="26LCA1002J">Chinese (26LCA1002J)</option>
          </select>
          <button
            type="button"
            onClick={() => setShowAddSubject((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-amber-300 transition hover:border-amber-500/40"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            Add Subject
          </button>
        </div>
      </div>

      {showAddSubject && (
        <form
          onSubmit={handleCreateSubject}
          className="mt-4 flex flex-wrap items-center gap-2.5 rounded-2xl border border-amber-500/25 bg-black/30 p-3"
        >
          <input
            type="text"
            value={newSubjectName}
            onChange={(e) => setNewSubjectName(e.target.value)}
            placeholder="e.g., 26PYB1001J · Semiconductor Physics"
            className="min-w-[200px] flex-1 rounded-xl border border-white/10 bg-[#0B0D12] px-3 py-2 text-xs text-white focus:border-amber-500/50 focus:outline-none"
          />
          <div className="flex items-center gap-1.5">
            {ACCENT_PALETTE.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setNewSubjectColor(color)}
                aria-label={`Select color ${color}`}
                className={`h-5 w-5 rounded-full transition ${
                  newSubjectColor === color ? 'ring-2 ring-white scale-110' : 'opacity-70'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
          <button
            type="submit"
            className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-zinc-950"
          >
            Save Subject
          </button>
        </form>
      )}

      <div className="mt-5 space-y-3">
        {visibleSubjects.map((subject) => {
          const subjectChapters = chapters
            .filter((c) => c.subject_id === subject.id)
            .sort((a, b) => a.unit_number - b.unit_number);
          const doneCount = subjectChapters.filter(
            (c) => c.status === 'Completed' || c.status === 'Revised'
          ).length;
          const pct =
            subjectChapters.length > 0
              ? Math.round((doneCount / subjectChapters.length) * 100)
              : 0;
          const isOpen = expandedId === subject.id;

          return (
            <div
              key={subject.id}
              className="overflow-hidden rounded-2xl border border-white/8 bg-white/[0.025]"
            >
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : subject.id)}
                className="flex w-full flex-col gap-2.5 px-4 py-3.5 text-left transition hover:bg-white/[0.02] sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400" strokeWidth={1.5} />
                  ) : (
                    <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400" strokeWidth={1.5} />
                  )}
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: subject.color_accent }}
                  />
                  <div className="min-w-0">
                    <span className="block text-sm font-medium text-white sm:truncate">
                      {subject.name}
                    </span>
                    {subject.assessment_split && (
                      <span className="block text-[10px] text-zinc-400 sm:truncate">
                        {subject.credits ? `${subject.credits} Credits · ` : ''}
                        {subject.assessment_split}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 pl-[3.125rem] sm:pl-0">
                  <span className="font-mono tabular-nums text-xs text-zinc-400">
                    {doneCount}/{subjectChapters.length}
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10 sm:w-20 sm:flex-none">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: subject.color_accent,
                      }}
                    />
                  </div>
                  <span className="w-9 text-right font-mono tabular-nums text-xs font-semibold text-zinc-200">
                    {pct}%
                  </span>
                </div>
              </button>

              {isOpen && (
                <div className="border-t border-white/[0.06] bg-black/25 px-4 py-3 space-y-2">
                  {subjectChapters.map((ch) => (
                    <div
                      key={ch.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2"
                    >
                      <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
                        <span className="mr-2 font-mono text-[11px] text-amber-400/80">
                          U{ch.unit_number}
                        </span>
                        <span className="text-xs text-zinc-200">{ch.title}</span>
                      </div>

                      <select
                        value={ch.status}
                        onChange={(e) =>
                          onUpdateChapterStatus(ch.id, e.target.value as ChapterStatus)
                        }
                        aria-label={`Status for ${ch.title}`}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium focus:outline-none ${
                          STATUS_BADGE[ch.status]
                        }`}
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option
                            key={opt}
                            value={opt}
                            className="bg-[#0B0D12] text-zinc-200"
                          >
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}

                  <form
                    onSubmit={(e) =>
                      handleCreateChapter(e, subject.id, subjectChapters.length + 1)
                    }
                    className="flex items-center gap-2 pt-1"
                  >
                    <input
                      type="text"
                      value={newChapterTitle}
                      onChange={(e) => setNewChapterTitle(e.target.value)}
                      placeholder="Add unit / chapter..."
                      className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0B0D12] px-2.5 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-500 focus:border-amber-500/40 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="shrink-0 rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-medium text-amber-200 hover:bg-white/10"
                    >
                      + Unit
                    </button>
                  </form>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
