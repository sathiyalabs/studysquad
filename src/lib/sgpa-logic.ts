export interface SgpaCourseInput {
  code: string;
  name: string;
  credits: number;
  isPureCla?: boolean;
  ca1Max: number;
  ca2Max: number;
  ca3Max: number;
  ca1Score: number;
  ca2Score: number;
  ca3Score: number;
  endSemExpected: number; // out of 100 (weighted by endSemWeight; ignored if isPureCla)
  /** Percent of the final total that comes from the end-semester exam. Defaults to 50 (0 when isPureCla). */
  endSemWeight?: number;
}

export interface SgpaCourseProjection {
  code: string;
  name: string;
  credits: number;
  isPureCla: boolean;
  caTotalOutOf50Or100: number;
  projectedTotalOutOf100: number;
  gradeLetter: string;
  gradePoint: number;
  endSemNeededForOOutOf100: number | null;
}

export const FOREIGN_LANGUAGE_OPTIONS = [
  { code: '26LCA1003J', name: 'Foreign Language — French' },
  { code: '26LCA1004J', name: 'Foreign Language — German' },
  { code: '26LCA1005J', name: 'Foreign Language — Japanese' },
  { code: '26LCA1002J', name: 'Foreign Language — Chinese' },
];

export const DEFAULT_SGPA_COURSES: SgpaCourseInput[] = [
  {
    code: '26MAB1001T',
    name: 'Calculus and Linear Algebra',
    credits: 4,
    ca1Max: 20,
    ca2Max: 20,
    ca3Max: 10,
    ca1Score: 18,
    ca2Score: 17,
    ca3Score: 9,
    endSemExpected: 92,
  },
  {
    code: '26CYB1002J',
    name: 'Chemistry for Computer Science',
    credits: 4,
    ca1Max: 15,
    ca2Max: 15,
    ca3Max: 20,
    ca1Score: 13,
    ca2Score: 13,
    ca3Score: 18,
    endSemExpected: 90,
  },
  {
    code: '26CSE1002J',
    name: 'Programming for Problem Solving',
    credits: 3,
    ca1Max: 15,
    ca2Max: 15,
    ca3Max: 20,
    ca1Score: 14,
    ca2Score: 14,
    ca3Score: 19,
    endSemExpected: 94,
  },
  {
    code: '26BTB1001T',
    name: 'Introduction to Computational Biology',
    credits: 2,
    ca1Max: 20,
    ca2Max: 20,
    ca3Max: 10,
    ca1Score: 18,
    ca2Score: 18,
    ca3Score: 9,
    endSemExpected: 92,
  },
  {
    code: '26MEE1001L',
    name: 'Workshop Practice (100% CLA · 0% End-Sem)',
    credits: 2,
    isPureCla: true,
    ca1Max: 20,
    ca2Max: 30,
    ca3Max: 50,
    ca1Score: 18,
    ca2Score: 27,
    ca3Score: 46,
    endSemExpected: 0,
  },
  {
    code: '26LCA1003J',
    name: 'Foreign Language — French',
    credits: 3,
    ca1Max: 20,
    ca2Max: 20,
    ca3Max: 10,
    ca1Score: 18,
    ca2Score: 18,
    ca3Score: 10,
    endSemExpected: 92,
  },
];

function clampFinite(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function mapTotalToGrade(total: number): { letter: string; point: number } {
  if (!Number.isFinite(total)) return { letter: 'F', point: 0 };
  if (total >= 91) return { letter: 'O', point: 10 };
  if (total >= 81) return { letter: 'A+', point: 9 };
  if (total >= 71) return { letter: 'A', point: 8 };
  if (total >= 61) return { letter: 'B+', point: 7 };
  if (total >= 56) return { letter: 'B', point: 6 };
  if (total >= 50) return { letter: 'C', point: 5 };
  return { letter: 'F', point: 0 };
}

/** Grade bands used by the predictor (10-point scale). Edit here if your college uses different bands. */
export const GRADE_BANDS = [
  { letter: 'O', min: 91, point: 10 },
  { letter: 'A+', min: 81, point: 9 },
  { letter: 'A', min: 71, point: 8 },
  { letter: 'B+', min: 61, point: 7 },
  { letter: 'B', min: 56, point: 6 },
  { letter: 'C', min: 50, point: 5 },
] as const;

export function resolveEndSemWeight(course: SgpaCourseInput): number {
  if (course.isPureCla) return 0;
  const w = course.endSemWeight;
  if (typeof w !== 'number' || !Number.isFinite(w)) return 50;
  return clampFinite(w, 0, 100);
}

export function projectCourseSgpa(course: SgpaCourseInput): SgpaCourseProjection {
  const credits = Number.isFinite(course.credits) ? Math.max(0, course.credits) : 0;
  const ca1Max = Number.isFinite(course.ca1Max) ? Math.max(0, course.ca1Max) : 0;
  const ca2Max = Number.isFinite(course.ca2Max) ? Math.max(0, course.ca2Max) : 0;
  const ca3Max = Number.isFinite(course.ca3Max) ? Math.max(0, course.ca3Max) : 0;
  const ca1 = clampFinite(course.ca1Score, 0, ca1Max);
  const ca2 = clampFinite(course.ca2Score, 0, ca2Max);
  const ca3 = clampFinite(course.ca3Score, 0, ca3Max);
  const caSum = Math.round((ca1 + ca2 + ca3) * 10) / 10;
  const caMaxSum = ca1Max + ca2Max + ca3Max;
  const endSemWeight = resolveEndSemWeight(course);
  const caWeight = 100 - endSemWeight;
  // Internal marks scaled to their share of the final total.
  const caScaled = caMaxSum > 0 ? Math.round((caSum / caMaxSum) * caWeight * 10) / 10 : 0;

  if (endSemWeight === 0) {
    const { letter, point } = mapTotalToGrade(caScaled);
    return {
      code: course.code,
      name: course.name,
      credits,
      isPureCla: true,
      caTotalOutOf50Or100: caSum,
      projectedTotalOutOf100: caScaled,
      gradeLetter: letter,
      gradePoint: point,
      endSemNeededForOOutOf100: null,
    };
  }

  const endSemRaw = Number.isFinite(course.endSemExpected) ? course.endSemExpected : 0;
  const endSemWeighted = clampFinite((endSemRaw / 100) * endSemWeight, 0, endSemWeight);
  const projectedTotalOutOf100 = Math.round((caScaled + endSemWeighted) * 10) / 10;
  const { letter, point } = mapTotalToGrade(projectedTotalOutOf100);

  const neededWeighted = GRADE_BANDS[0].min - caScaled;
  const neededOutOf100 = Math.ceil(Math.round((neededWeighted / endSemWeight) * 100 * 1000) / 1000);

  return {
    code: course.code,
    name: course.name,
    credits,
    isPureCla: false,
    caTotalOutOf50Or100: caSum,
    projectedTotalOutOf100,
    gradeLetter: letter,
    gradePoint: point,
    endSemNeededForOOutOf100: neededOutOf100 > 100 ? null : Math.max(0, neededOutOf100),
  };
}

export function calculateProjectedSgpa(courses: SgpaCourseInput[]): {
  sgpa: number;
  totalCredits: number;
  projections: SgpaCourseProjection[];
} {
  const projections = courses.map(projectCourseSgpa);
  const totalCredits = projections.reduce((acc, p) => acc + p.credits, 0);
  const weightedSum = projections.reduce((acc, p) => acc + p.gradePoint * p.credits, 0);
  const sgpa = totalCredits > 0 ? Math.round((weightedSum / totalCredits) * 100) / 100 : 0;
  return { sgpa, totalCredits, projections };
}

/* ---------- Course sets students can start from, and saving them on this device ---------- */

export const SGPA_STORAGE_KEY = 'studysquad_sgpa_courses_v1';

export interface SgpaPreset {
  id: string;
  label: string;
  /** Where the course list comes from, shown to the student. */
  source: string;
  courses: SgpaCourseInput[];
}

export const SGPA_PRESETS: SgpaPreset[] = [
  {
    id: 'srm-ktr-btech-y1',
    label: 'SRM KTR · B.Tech first year (sample)',
    source:
      'The SRM KTR list was compiled by the StudySquad author from the 2026 first-year course list. It isn’t official, so check credits and weights against your syllabus.',
    courses: DEFAULT_SGPA_COURSES,
  },
  {
    id: 'blank',
    label: 'Start from a blank list',
    source: 'Add your own courses, credits and weights.',
    courses: [],
  },
];

export function createBlankCourse(index: number): SgpaCourseInput {
  return {
    code: `COURSE-${index + 1}`,
    name: 'New course',
    credits: 3,
    ca1Max: 20,
    ca2Max: 20,
    ca3Max: 10,
    ca1Score: 0,
    ca2Score: 0,
    ca3Score: 0,
    endSemExpected: 0,
    endSemWeight: 50,
  };
}

function isCourse(value: unknown): value is SgpaCourseInput {
  if (!value || typeof value !== 'object') return false;
  const c = value as Record<string, unknown>;
  return (
    typeof c.code === 'string' &&
    typeof c.name === 'string' &&
    ['credits', 'ca1Max', 'ca2Max', 'ca3Max', 'ca1Score', 'ca2Score', 'ca3Score', 'endSemExpected'].every(
      (k) => typeof c[k] === 'number'
    )
  );
}

/** Reads a saved course list. Returns null when nothing valid is saved. */
export function parseSavedSgpaCourses(raw: string | null): SgpaCourseInput[] | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as unknown;
    if (!Array.isArray(data)) return null;
    const courses = data.filter(isCourse).slice(0, 20);
    return courses.length === data.length ? courses : null;
  } catch {
    return null;
  }
}

/** Saved courses, or the SRM KTR sample for SRM KTR students, or an empty list for everyone else. */
export function loadSgpaCourses(): SgpaCourseInput[] {
  if (typeof window === 'undefined') return DEFAULT_SGPA_COURSES;
  const saved = parseSavedSgpaCourses(window.localStorage.getItem(SGPA_STORAGE_KEY));
  if (saved) return saved;
  try {
    const profile = JSON.parse(window.localStorage.getItem('studysquad_study_profile_v1') ?? 'null') as {
      institutionId?: string;
    } | null;
    return profile?.institutionId === 'srm-ktr' ? DEFAULT_SGPA_COURSES : [];
  } catch {
    return [];
  }
}

export function saveSgpaCourses(courses: SgpaCourseInput[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SGPA_STORAGE_KEY, JSON.stringify(courses));
}

/** A simple linear conversion. Colleges and admissions offices often use their own tables. */
export function toFourPointScale(tenPointGpa: number): number {
  return Math.round((tenPointGpa / 10) * 4 * 100) / 100;
}
