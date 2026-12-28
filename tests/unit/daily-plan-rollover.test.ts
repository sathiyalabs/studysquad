import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadDemoDatabase, saveDemoDatabase } from '@/lib/demo-store';
import { toggleTaskInPlan } from '@/lib/planner-logic';

// Local-time constructor, so the calendar day is the same on any machine.
const MONDAY_EVENING = new Date(2026, 11, 28, 20, 0);
const TUESDAY_MORNING = new Date(2026, 11, 29, 8, 0);

/** Visit on Monday, finish one new task, and keep the other tasks unfinished. */
function studyOnMonday() {
  vi.setSystemTime(MONDAY_EVENING);
  const db = loadDemoDatabase();
  const open = db.dailyPlan.tasks_json.find((t) => !t.completed)!;
  db.dailyPlan = toggleTaskInPlan(db.dailyPlan, open.id).updatedPlan;
  saveDemoDatabase(db);
  return db;
}

describe('the device-saved daily plan starts fresh each day', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps the plan as it is for the rest of the same day', () => {
    const monday = studyOnMonday();

    vi.setSystemTime(new Date(2026, 11, 28, 23, 59));

    expect(loadDemoDatabase().dailyPlan).toEqual(monday.dailyPlan);
  });

  it('resets today’s minutes and carries only unfinished tasks to the next day', () => {
    const monday = studyOnMonday();
    const unfinished = monday.dailyPlan.tasks_json.filter((t) => !t.completed);
    expect(monday.dailyPlan.logged_minutes).toBeGreaterThan(0);
    expect(unfinished.length).toBeGreaterThan(0);

    vi.setSystemTime(TUESDAY_MORNING);
    const { dailyPlan } = loadDemoDatabase();

    expect(dailyPlan.plan_date).toBe('2026-12-29');
    expect(dailyPlan.logged_minutes).toBe(0);
    expect(dailyPlan.tasks_json).toEqual(unfinished);
    expect(dailyPlan.target_minutes).toBe(monday.dailyPlan.target_minutes);
  });

  it('leaves the study history and totals alone', () => {
    const monday = studyOnMonday();

    vi.setSystemTime(TUESDAY_MORNING);
    const tuesday = loadDemoDatabase();

    expect(tuesday.studySessions).toEqual(monday.studySessions);
    expect(tuesday.profile).toEqual(monday.profile);
  });
});
