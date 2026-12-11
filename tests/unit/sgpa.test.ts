import { describe, expect, it } from 'vitest';
import {
  calculateProjectedSgpa,
  DEFAULT_SGPA_COURSES,
  mapTotalToGrade,
  projectCourseSgpa,
  type SgpaCourseInput,
} from '@/lib/sgpa-logic';

describe('SGPA projection and grade mapping', () => {
  it('maps boundary totals to the expected grade letters and points', () => {
    expect(mapTotalToGrade(91)).toEqual({ letter: 'O', point: 10 });
    expect(mapTotalToGrade(81)).toEqual({ letter: 'A+', point: 9 });
    expect(mapTotalToGrade(71)).toEqual({ letter: 'A', point: 8 });
    expect(mapTotalToGrade(61)).toEqual({ letter: 'B+', point: 7 });
    expect(mapTotalToGrade(56)).toEqual({ letter: 'B', point: 6 });
    expect(mapTotalToGrade(50)).toEqual({ letter: 'C', point: 5 });
    expect(mapTotalToGrade(49.9)).toEqual({ letter: 'F', point: 0 });
    expect(mapTotalToGrade(Number.NaN)).toEqual({ letter: 'F', point: 0 });
  });

  it('projects standard courses and computes end-sem marks needed for O grade', () => {
    const course: SgpaCourseInput = {
      code: '26MAB1001T',
      name: 'Calculus and Linear Algebra',
      credits: 4,
      ca1Max: 20,
      ca2Max: 20,
      ca3Max: 10,
      ca1Score: 18,
      ca2Score: 17,
      ca3Score: 9,
      endSemExpected: 94,
    };

    const proj = projectCourseSgpa(course);
    expect(proj.caTotalOutOf50Or100).toBe(44);
    expect(proj.projectedTotalOutOf100).toBe(91);
    expect(proj.gradeLetter).toBe('O');
    expect(proj.gradePoint).toBe(10);
    expect(proj.endSemNeededForOOutOf100).toBe(94);
  });

  it('returns null for endSemNeededForOOutOf100 when O grade is unreachable or pure CLA', () => {
    const lowCa: SgpaCourseInput = {
      code: '26CYB1002J',
      name: 'Chemistry for Computer Science',
      credits: 4,
      ca1Max: 15,
      ca2Max: 15,
      ca3Max: 20,
      ca1Score: 10,
      ca2Score: 10,
      ca3Score: 10,
      endSemExpected: 100,
    };
    expect(projectCourseSgpa(lowCa).endSemNeededForOOutOf100).toBeNull();

    const pureCla = DEFAULT_SGPA_COURSES.find((c) => c.isPureCla)!;
    const pureProj = projectCourseSgpa(pureCla);
    expect(pureProj.isPureCla).toBe(true);
    expect(pureProj.endSemNeededForOOutOf100).toBeNull();
    expect(pureProj.gradeLetter).toBe('O');
  });

  it('clamps non-finite and out-of-range inputs safely without producing NaN', () => {
    const dirty: SgpaCourseInput = {
      code: '26TEST',
      name: 'Edge Case Course',
      credits: -2,
      ca1Max: 20,
      ca2Max: 20,
      ca3Max: 10,
      ca1Score: Number.NaN,
      ca2Score: 999,
      ca3Score: -5,
      endSemExpected: Number.POSITIVE_INFINITY,
    };

    const proj = projectCourseSgpa(dirty);
    expect(proj.credits).toBe(0);
    expect(proj.caTotalOutOf50Or100).toBe(20);
    expect(proj.projectedTotalOutOf100).toBe(20);
    expect(proj.gradeLetter).toBe('F');
  });

  it('calculates credit-weighted SGPA for default courses and empty lists', () => {
    const empty = calculateProjectedSgpa([]);
    expect(empty).toEqual({ sgpa: 0, totalCredits: 0, projections: [] });

    const defaults = calculateProjectedSgpa(DEFAULT_SGPA_COURSES);
    expect(defaults.totalCredits).toBe(18);
    expect(defaults.sgpa).toBeGreaterThan(0);
    expect(defaults.sgpa).toBeLessThanOrEqual(10);
  });
});
