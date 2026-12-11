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
  endSemExpected: number; // out of 100 (weighted 50%; ignored if isPureCla)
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

export function projectCourseSgpa(course: SgpaCourseInput): SgpaCourseProjection {
  const credits = Number.isFinite(course.credits) ? Math.max(0, course.credits) : 0;
  const ca1 = clampFinite(course.ca1Score, 0, course.ca1Max);
  const ca2 = clampFinite(course.ca2Score, 0, course.ca2Max);
  const ca3 = clampFinite(course.ca3Score, 0, course.ca3Max);
  const caSum = Math.round((ca1 + ca2 + ca3) * 10) / 10;

  if (course.isPureCla) {
    const { letter, point } = mapTotalToGrade(caSum);
    return {
      code: course.code,
      name: course.name,
      credits,
      isPureCla: true,
      caTotalOutOf50Or100: caSum,
      projectedTotalOutOf100: caSum,
      gradeLetter: letter,
      gradePoint: point,
      endSemNeededForOOutOf100: null,
    };
  }

  const endSemRaw = Number.isFinite(course.endSemExpected) ? course.endSemExpected : 0;
  const endSemWeighted = clampFinite((endSemRaw / 100) * 50, 0, 50);
  const projectedTotalOutOf100 = Math.round((caSum + endSemWeighted) * 10) / 10;
  const { letter, point } = mapTotalToGrade(projectedTotalOutOf100);

  const neededWeighted = 91 - caSum;
  const neededOutOf100 = Math.ceil(neededWeighted * 2);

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
