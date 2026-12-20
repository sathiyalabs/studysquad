import { describe, expect, it } from 'vitest';
import { applyProgress, EMPTY_PROGRESS, MILESTONES, parseProgress, type StudyProgress } from '@/lib/progress';

const fresh = (): StudyProgress => ({ ...EMPTY_PROGRESS, milestones: {} });

describe('private progress', () => {
  it('earns a milestone once, the first time its condition is met', () => {
    const a = applyProgress(fresh(), (p) => ({ ...p, booksOpened: ['calc-1'] }));
    expect(a.earned.map((m) => m.id)).toEqual(['first-book']);
    const b = applyProgress(a.next, (p) => ({ ...p, booksOpened: [...p.booksOpened, 'chem'] }));
    expect(b.earned).toEqual([]);
    expect(b.next.milestones['first-book']).toBe(a.next.milestones['first-book']);
  });

  it('counts focus time toward the hour milestone', () => {
    let p = fresh();
    for (let i = 0; i < 2; i++) {
      p = applyProgress(p, (x) => ({ ...x, focusMinutes: x.focusMinutes + 30, focusSessions: x.focusSessions + 1 })).next;
    }
    expect(p.milestones['first-focus']).toBeTruthy();
    expect(p.milestones['focus-hour']).toBeTruthy();
  });

  it('ignores tampered or broken storage', () => {
    expect(parseProgress('not json')).toEqual(fresh());
    const p = parseProgress(JSON.stringify({ focusMinutes: -5, booksOpened: [1, 'a', 'a'], milestones: { fake: 'x', 'first-book': 'd' } }));
    expect(p.focusMinutes).toBe(0);
    expect(p.booksOpened).toEqual(['a']);
    expect(Object.keys(p.milestones)).toEqual(['first-book']);
  });

  it('has unique milestone ids', () => {
    expect(new Set(MILESTONES.map((m) => m.id)).size).toBe(MILESTONES.length);
  });
});
