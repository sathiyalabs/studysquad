import { describe, expect, it } from 'vitest';
import {
  computeRemainingSeconds,
  createFocusTimer,
  pauseTimer,
  startTimer,
} from '@/lib/room-logic';

const T0 = Date.parse('2026-12-22T10:00:00.000Z');
const MIN = 60_000;

describe('createFocusTimer', () => {
  it('builds a stopped timer at the full length of each preset', () => {
    expect(createFocusTimer('25/5')).toMatchObject({
      remainingSec: 1500,
      durationSec: 1500,
      isRunning: false,
      startedAt: null,
      preset: '25/5',
    });
    expect(createFocusTimer('50/10').remainingSec).toBe(3000);
    expect(createFocusTimer('90/15').remainingSec).toBe(5400);
  });
});

describe('wall-clock Pomodoro', () => {
  it('counts down from the clock, not from how many ticks ran', () => {
    const running = startTimer(createFocusTimer('25/5'), T0);

    expect(computeRemainingSeconds(running, T0)).toBe(1500);
    expect(computeRemainingSeconds(running, T0 + 1_000)).toBe(1499);
    // Tab hidden for 20 minutes: the browser may have fired only a handful of
    // interval ticks, but the next look at the clock is still exact.
    expect(computeRemainingSeconds(running, T0 + 20 * MIN)).toBe(5 * 60);
  });

  it('stops at zero instead of going negative', () => {
    const running = startTimer(createFocusTimer('25/5'), T0);
    expect(computeRemainingSeconds(running, T0 + 40 * MIN)).toBe(0);
  });

  it('freezes the remaining time on pause and continues from it on resume', () => {
    const running = startTimer(createFocusTimer('25/5'), T0);
    const paused = pauseTimer(running, T0 + 10 * MIN);

    expect(paused.isRunning).toBe(false);
    expect(paused.startedAt).toBeNull();
    expect(paused.remainingSec).toBe(15 * 60);
    // Time passing while paused changes nothing
    expect(computeRemainingSeconds(paused, T0 + 60 * MIN)).toBe(15 * 60);

    const resumed = startTimer(paused, T0 + 60 * MIN);
    expect(computeRemainingSeconds(resumed, T0 + 65 * MIN)).toBe(10 * 60);
  });

  it('ignores start on a running timer and pause on a stopped one', () => {
    const running = startTimer(createFocusTimer('25/5'), T0);
    expect(startTimer(running, T0 + 5 * MIN)).toBe(running);

    const stopped = createFocusTimer('50/10');
    expect(pauseTimer(stopped, T0)).toBe(stopped);
  });
});
