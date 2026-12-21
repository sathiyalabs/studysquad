import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  applyStudyMinutesToProfile,
  getTodayIsoDate,
  summarizeStudyDays,
  toLocalIsoDate,
} from '@/lib/planner-logic';
import type { Profile, StudySession } from '@/lib/types';

// StudySquad's students are in India (UTC+5:30). Run these checks in that
// time zone so a UTC-only date calculation cannot pass by accident on a CI
// machine that happens to run in UTC.
const originalTz = process.env.TZ;
beforeAll(() => {
  process.env.TZ = 'Asia/Kolkata';
});
afterAll(() => {
  process.env.TZ = originalTz;
});

// 01:00 on 22 Dec in India is still 19:30 on 21 Dec in UTC.
const ONE_AM_IST_DEC_22 = new Date('2026-12-21T19:30:00Z');

function makeProfile(lastStudyDate: string | null, streak: number): Profile {
  return {
    id: 'user-1',
    email: 'scholar@gmail.com',
    full_name: 'Aarav',
    avatar_url: null,
    role: 'student',
    account_status: 'active',
    streak_count: streak,
    xp_points: 0,
    total_study_minutes: 0,
    last_study_date: lastStudyDate,
    created_at: '2026-12-01T00:00:00Z',
  };
}

describe('study day follows the student’s own calendar', () => {
  it('treats 1 AM in India as the new day, not yesterday', () => {
    expect(getTodayIsoDate(ONE_AM_IST_DEC_22)).toBe('2026-12-22');
  });

  it('pads single-digit months and days', () => {
    expect(toLocalIsoDate(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05');
  });

  it('keeps a streak going for a student who studies just after midnight', () => {
    // Studied on 21 Dec, then again at 1 AM on 22 Dec: two days in a row.
    const profile = makeProfile('2026-12-21', 4);
    const today = getTodayIsoDate(ONE_AM_IST_DEC_22);
    const updated = applyStudyMinutesToProfile(profile, 30, 60, today);

    expect(updated.streak_count).toBe(5);
    expect(updated.last_study_date).toBe('2026-12-22');
  });
});

function makeSession(createdAt: string, minutes: number): StudySession {
  return {
    id: `sess-${createdAt}`,
    user_id: 'user-1',
    subject_id: null,
    chapter_id: null,
    room_id: null,
    duration_minutes: minutes,
    created_at: createdAt,
  };
}

describe('14-day study log groups sessions by local day', () => {
  it('counts a 1 AM session on the day it happened in India', () => {
    const sessions = [
      makeSession('2026-12-21T19:30:00Z', 45), // 01:00 IST, 22 Dec
      makeSession('2026-12-21T10:00:00Z', 30), // 15:30 IST, 21 Dec
    ];
    const days = summarizeStudyDays(sessions, ONE_AM_IST_DEC_22, 14);

    expect(days).toHaveLength(14);
    expect(days[13]).toMatchObject({ iso: '2026-12-22', mins: 45 });
    expect(days[12]).toMatchObject({ iso: '2026-12-21', mins: 30 });
  });

  it('lists 14 consecutive days ending today, oldest first', () => {
    const days = summarizeStudyDays([], ONE_AM_IST_DEC_22, 14);

    expect(days[0].iso).toBe('2026-12-09');
    expect(days[13].iso).toBe('2026-12-22');
    expect(new Set(days.map((d) => d.iso)).size).toBe(14);
    expect(days.every((d) => d.mins === 0)).toBe(true);
  });

  it('adds up several sessions on the same day', () => {
    const sessions = [
      makeSession('2026-12-22T03:00:00Z', 25),
      makeSession('2026-12-22T08:00:00Z', 50),
    ];
    const days = summarizeStudyDays(sessions, new Date('2026-12-22T12:00:00Z'), 14);

    expect(days[13]).toMatchObject({ iso: '2026-12-22', mins: 75 });
  });
});
