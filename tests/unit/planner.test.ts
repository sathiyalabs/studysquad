import { describe, expect, it } from 'vitest';
import {
  addTaskToPlan,
  applyStudyMinutesToProfile,
  createPlanTask,
  deleteTaskFromPlan,
  toggleTaskInPlan,
} from '@/lib/planner-logic';
import { calculateXpForMinutes } from '@/lib/rpg';
import type { DailyPlan, Profile } from '@/lib/types';

function makePlan(): DailyPlan {
  return {
    id: 'plan-1',
    user_id: 'user-1',
    plan_date: '2026-12-05',
    tasks_json: [],
    target_minutes: 120,
    logged_minutes: 0,
    updated_at: '2026-12-05T00:00:00Z',
  };
}

function makeProfile(): Profile {
  return {
    id: 'user-1',
    email: 'scholar@gmail.com',
    full_name: 'Aarav',
    avatar_url: null,
    role: 'student',
    account_status: 'active',
    streak_count: 3,
    xp_points: 100,
    total_study_minutes: 90,
    last_study_date: '2026-12-04',
    created_at: '2026-12-01T00:00:00Z',
  };
}

describe('Daily Plan CRUD & Study Minute / Streak Updates', () => {
  it('creates, adds, toggles, and deletes plan tasks while updating logged minutes', () => {
    const task = createPlanTask({
      id: 't1',
      title: 'Revise C Pointers',
      subject_name: 'Programming for Problem Solving',
      estimated_minutes: 45,
      priority: 'High',
    });

    let plan = addTaskToPlan(makePlan(), task);
    expect(plan.tasks_json).toHaveLength(1);
    expect(plan.logged_minutes).toBe(0);

    const toggledOn = toggleTaskInPlan(plan, 't1', '2026-12-05T01:00:00Z');
    plan = toggledOn.updatedPlan;
    expect(toggledOn.minutesDelta).toBe(45);
    expect(plan.logged_minutes).toBe(45);
    expect(plan.tasks_json[0].completed).toBe(true);

    const toggledOff = toggleTaskInPlan(plan, 't1', '2026-12-05T01:05:00Z');
    plan = toggledOff.updatedPlan;
    expect(toggledOff.minutesDelta).toBe(-45);
    expect(plan.logged_minutes).toBe(0);
    expect(plan.tasks_json[0].completed).toBe(false);

    plan = deleteTaskFromPlan(plan, 't1');
    expect(plan.tasks_json).toHaveLength(0);
  });

  it('increments streak on consecutive day and updates total minutes & XP', () => {
    const profile = makeProfile();
    const xp = calculateXpForMinutes(50, 4); // 100 * 1.5x squad combo = 150
    expect(xp).toBe(150);

    const updated = applyStudyMinutesToProfile(profile, 50, xp, '2026-12-05');
    expect(updated.total_study_minutes).toBe(140);
    expect(updated.xp_points).toBe(250);
    expect(updated.streak_count).toBe(4);
    expect(updated.last_study_date).toBe('2026-12-05');
  });

  it('resets streak to 1 if a study day was missed', () => {
    const profile = makeProfile(); // last_study_date = 2026-12-04
    const updated = applyStudyMinutesToProfile(profile, 25, 50, '2026-12-07');
    expect(updated.streak_count).toBe(1);
  });
});
