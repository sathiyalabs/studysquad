/**
 * Private study progress, kept in this browser only.
 *
 * StudySquad rewards steady study with quiet milestones, not points or leaderboards.
 * Nothing here is sent anywhere, compared with other students or used to gate features.
 */
import { useEffect, useState } from 'react';

export const PROGRESS_KEY = 'studysquad_progress_v1';
export const MILESTONE_EVENT = 'studysquad:milestone';
export const PROGRESS_EVENT = 'studysquad:progress';

export interface StudyProgress {
  focusMinutes: number;
  focusSessions: number;
  booksOpened: string[];
  answersChecked: number;
  practiceSetsFinished: string[];
  chaptersDone: number;
  tookASeat: boolean;
  milestones: Record<string, string>; // id -> ISO date earned
}

export const EMPTY_PROGRESS: StudyProgress = {
  focusMinutes: 0,
  focusSessions: 0,
  booksOpened: [],
  answersChecked: 0,
  practiceSetsFinished: [],
  chaptersDone: 0,
  tookASeat: false,
  milestones: {},
};

export interface Milestone {
  id: string;
  title: string;
  detail: string;
  earned: (p: StudyProgress) => boolean;
}

export const MILESTONES: Milestone[] = [
  { id: 'first-book', title: 'First book opened', detail: 'You opened a book from the library.', earned: (p) => p.booksOpened.length >= 1 },
  { id: 'five-books', title: 'Five books explored', detail: 'Five different books opened.', earned: (p) => p.booksOpened.length >= 5 },
  { id: 'first-answer', title: 'First answer checked', detail: 'You tried a practice question and checked it.', earned: (p) => p.answersChecked >= 1 },
  { id: 'practice-set', title: 'Practice set finished', detail: 'You checked every answer in a practice set.', earned: (p) => p.practiceSetsFinished.length >= 1 },
  { id: 'first-seat', title: 'Pulled up a chair', detail: 'You took a seat at a library table.', earned: (p) => p.tookASeat },
  { id: 'first-focus', title: 'First focus block', detail: 'You finished a timed study task.', earned: (p) => p.focusSessions >= 1 },
  { id: 'focus-hour', title: 'An hour of focus', detail: 'Sixty minutes of finished study tasks.', earned: (p) => p.focusMinutes >= 60 },
  { id: 'first-chapter', title: 'Chapter done', detail: 'You marked a chapter as completed.', earned: (p) => p.chaptersDone >= 1 },
];

function clampCount(n: unknown): number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), 1_000_000) : 0;
}

function stringList(v: unknown, max = 500): string[] {
  return Array.isArray(v) ? Array.from(new Set(v.filter((x): x is string => typeof x === 'string' && x.length <= 120))).slice(0, max) : [];
}

export function parseProgress(raw: string | null): StudyProgress {
  if (!raw) return { ...EMPTY_PROGRESS, milestones: {} };
  try {
    const d = JSON.parse(raw) as Partial<StudyProgress>;
    const milestones: Record<string, string> = {};
    if (d.milestones && typeof d.milestones === 'object') {
      for (const m of MILESTONES) {
        const v = (d.milestones as Record<string, unknown>)[m.id];
        if (typeof v === 'string') milestones[m.id] = v;
      }
    }
    return {
      focusMinutes: clampCount(d.focusMinutes),
      focusSessions: clampCount(d.focusSessions),
      booksOpened: stringList(d.booksOpened),
      answersChecked: clampCount(d.answersChecked),
      practiceSetsFinished: stringList(d.practiceSetsFinished),
      chaptersDone: clampCount(d.chaptersDone),
      tookASeat: d.tookASeat === true,
      milestones,
    };
  } catch {
    return { ...EMPTY_PROGRESS, milestones: {} };
  }
}

/** Applies a change and returns the new progress plus any milestones it just earned. */
export function applyProgress(
  current: StudyProgress,
  change: (p: StudyProgress) => StudyProgress,
  now = new Date()
): { next: StudyProgress; earned: Milestone[] } {
  const next = change({ ...current, milestones: { ...current.milestones } });
  const earned: Milestone[] = [];
  for (const m of MILESTONES) {
    if (!next.milestones[m.id] && m.earned(next)) {
      next.milestones[m.id] = now.toISOString();
      earned.push(m);
    }
  }
  return { next, earned };
}

export function loadProgress(): StudyProgress {
  if (typeof window === 'undefined') return { ...EMPTY_PROGRESS, milestones: {} };
  try {
    return parseProgress(window.localStorage.getItem(PROGRESS_KEY));
  } catch {
    return { ...EMPTY_PROGRESS, milestones: {} };
  }
}

function update(change: (p: StudyProgress) => StudyProgress): void {
  if (typeof window === 'undefined') return;
  const { next, earned } = applyProgress(loadProgress(), change);
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: progress is a nicety, never a blocker.
  }
  window.dispatchEvent(new CustomEvent(PROGRESS_EVENT));
  for (const m of earned) {
    window.dispatchEvent(new CustomEvent(MILESTONE_EVENT, { detail: { id: m.id, title: m.title, detail: m.detail } }));
  }
}

export const recordBookOpened = (id: string) =>
  update((p) => (p.booksOpened.includes(id) ? p : { ...p, booksOpened: [...p.booksOpened, id].slice(-500) }));
export const recordAnswerChecked = () => update((p) => ({ ...p, answersChecked: p.answersChecked + 1 }));
export const recordPracticeSetFinished = (id: string) =>
  update((p) => (p.practiceSetsFinished.includes(id) ? p : { ...p, practiceSetsFinished: [...p.practiceSetsFinished, id] }));
export const recordSeatTaken = () => update((p) => (p.tookASeat ? p : { ...p, tookASeat: true }));
export const recordFocus = (minutes: number) =>
  update((p) => ({ ...p, focusMinutes: p.focusMinutes + Math.max(0, Math.round(minutes)), focusSessions: p.focusSessions + 1 }));
export const recordChapterDone = () => update((p) => ({ ...p, chaptersDone: p.chaptersDone + 1 }));

/** Live view of progress for this browser. */
export function useProgress(): StudyProgress {
  const [progress, setProgress] = useState<StudyProgress>(EMPTY_PROGRESS);
  useEffect(() => {
    const sync = () => setProgress(loadProgress());
    queueMicrotask(sync);
    window.addEventListener(PROGRESS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return progress;
}
