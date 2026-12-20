import { describe, expect, it } from 'vitest';
import { THEME_CATALOG, getThemeSpec } from '@/config/template.config';
import { DEFAULT_SEM1_SUBJECTS } from '@/lib/planner-logic';
import { classifyTextLocally } from '@/lib/ai-moderation';
import {
  createCampusBooking,
  removeBooking,
  toggleBookingSeat,
} from '@/lib/common-room-logic';
import { calculateProjectedSgpa, DEFAULT_SGPA_COURSES } from '@/lib/sgpa-logic';

describe('8-Theme Engine, 2026 Syllabus, SGPA Predictor, AI Moderation & Common Room', () => {
  it('defines distinct themes with original names, led by the light Campus Paper default', () => {
    expect(THEME_CATALOG).toHaveLength(9);
    const ids = new Set(THEME_CATALOG.map((t) => t.id));
    expect(ids.size).toBe(9);
    expect(THEME_CATALOG[0].id).toBe('campus-paper');
    expect(getThemeSpec('campus-paper').isLight).toBe(true);
    // Theme names are original; they don't borrow game, anime or league brands.
    for (const t of THEME_CATALOG) {
      expect(t.name).not.toMatch(/GTA|Blue Lock|Naruto|UCL|Champions/i);
    }
  });

  it('ships exact 2026 Engineering core + 26LCA languages syllabus (zero Workshop, zero 26CYB1001J)', () => {
    const core = DEFAULT_SEM1_SUBJECTS.filter((s) => s.category === 'core');
    const langs = DEFAULT_SEM1_SUBJECTS.filter((s) => s.category === 'language');
    expect(core).toHaveLength(4);
    expect(langs).toHaveLength(4);

    const codes = DEFAULT_SEM1_SUBJECTS.map((s) => s.code);
    expect(codes).toEqual([
      '26CSE1002J',
      '26MAB1001T',
      '26CYB1002J',
      '26BTB1001T',
      '26LCA1003J',
      '26LCA1004J',
      '26LCA1005J',
      '26LCA1002J',
    ]);

    const joined = JSON.stringify(DEFAULT_SEM1_SUBJECTS).toLowerCase();
    expect(joined).not.toContain('workshop');
    expect(joined).not.toContain('26mee1001l');
    expect(joined).not.toContain('26meh1001l');
    expect(joined).not.toContain('26cyb1001j');
  });

  it('computes projected SGPA across 18 credits including 100% CLA 26MEE1001L Workshop', () => {
    const res = calculateProjectedSgpa(DEFAULT_SGPA_COURSES);
    expect(res.totalCredits).toBe(18);
    expect(res.sgpa).toBeGreaterThanOrEqual(9.5);
    expect(res.projections[0].endSemNeededForOOutOf100).toBe(94);
    const workshop = res.projections.find((p) => p.code === '26MEE1001L');
    expect(workshop?.isPureCla).toBe(true);
    expect(workshop?.gradeLetter).toBe('O');
  });

  it('flags direct, leetspeak, and spaced profanity for AI auto-disqualification', () => {
    expect(classifyTextLocally('Let us study 26MAB1001T Unit 1 together').flagged).toBe(
      false
    );
    expect(classifyTextLocally('you are a b1tch').flagged).toBe(true);
    expect(classifyTextLocally('f*ck this').flagged).toBe(true);
    expect(classifyTextLocally('f u c k').flagged).toBe(true);
    expect(classifyTextLocally('fuuuuck').flagged).toBe(true);
  });

  it('handles Common Room campus booking, seat cap, and cancellation', () => {
    let booking = createCampusBooking({
      id: 'b1',
      title: 'Comp Bio Neural Nets',
      subject_name: '26BTB1001T · Introduction to Computational Biology',
      time_slot: '20:00 IST',
      host_name: 'Aarav',
      host_id: 'u1',
      room_code: 'SEM1-BIO',
      capacity: 2,
    });

    const join2 = toggleBookingSeat(booking, 'u2');
    expect(join2.ok).toBe(true);
    booking = join2.booking;
    expect(booking.booked_user_ids).toHaveLength(2);

    const join3 = toggleBookingSeat(booking, 'u3');
    expect(join3.ok).toBe(false);
    expect(join3.reason).toBe('FULL');

    const remaining = removeBooking([booking], 'b1');
    expect(remaining).toHaveLength(0);
  });
});

describe('theme choices', () => {
  it('offers two looks and maps older saved themes onto them', async () => {
    const { PICKER_THEMES, normalizeThemeId } = await import('@/config/template.config');
    expect(PICKER_THEMES.map((t) => t.id)).toEqual(['campus-paper', 'imperial-prestige']);
    expect(normalizeThemeId('campus-paper')).toBe('campus-paper');
    expect(normalizeThemeId('naruto-sage')).toBe('imperial-prestige');
    expect(normalizeThemeId(null)).toBe('campus-paper');
  });
});
