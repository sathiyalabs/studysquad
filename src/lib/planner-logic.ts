import { z } from 'zod';
import type {
  DailyPlan,
  PlanTask,
  Profile,
  StudySession,
  TaskPriority,
} from '@/lib/types';

export const PlanTaskInputSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(140),
  subject_name: z.string().trim().min(1).max(80),
  chapter_title: z.string().trim().max(120).optional(),
  estimated_minutes: z.number().int().min(5).max(360),
  priority: z.enum(['High', 'Medium', 'Low']),
});

export interface DefaultSubjectSeed {
  code: string;
  name: string;
  credits: number;
  assessment_split: string;
  category: 'core' | 'language';
  color_accent: string;
  chapters: { unit_number: number; title: string }[];
}

export const DEFAULT_SEM1_SUBJECTS: DefaultSubjectSeed[] = [
  {
    code: '26CSE1002J',
    name: '26CSE1002J · Programming for Problem Solving',
    credits: 3,
    assessment_split: 'CA 50% (15+15+20) · End-Sem 50%',
    category: 'core',
    color_accent: '#F59E0B',
    chapters: [
      {
        unit_number: 1,
        title: 'Data Types, Operator Precedence & Decision-Making (if-else, switch)',
      },
      {
        unit_number: 2,
        title: 'Functions, Pass-by-Value/Ref, Pointers & Recursion',
      },
      {
        unit_number: 3,
        title: '1-D Arrays, Strings, String Functions & Loops (Linear Search)',
      },
      {
        unit_number: 4,
        title: 'Nested Loops, 2-D Matrices, Bubble Sort, Binary Search & Iteration',
      },
      {
        unit_number: 5,
        title: 'Structures, Dynamic Memory (malloc/calloc/realloc/free) & File Handling',
      },
    ],
  },
  {
    code: '26MAB1001T',
    name: '26MAB1001T · Calculus and Linear Algebra',
    credits: 4,
    assessment_split: 'CA 50% (20+20+10) · End-Sem 50%',
    category: 'core',
    color_accent: '#34D399',
    chapters: [
      { unit_number: 1, title: 'Vector Space and Matrices' },
      { unit_number: 2, title: 'Ordinary Differential Equations' },
      { unit_number: 3, title: 'Differential Calculus and Applications' },
      { unit_number: 4, title: 'Functions of Several Variables' },
      { unit_number: 5, title: 'Sequence and Series' },
    ],
  },
  {
    code: '26CYB1002J',
    name: '26CYB1002J · Chemistry for Computer Science',
    credits: 4,
    assessment_split: 'CA 50% (15+15+20) · End-Sem 50%',
    category: 'core',
    color_accent: '#60A5FA',
    chapters: [
      { unit_number: 1, title: 'Quantum Chemistry' },
      { unit_number: 2, title: 'Periodic Properties and Cheminformatics' },
      { unit_number: 3, title: 'Thermodynamics and Electrochemistry' },
      { unit_number: 4, title: 'Materials Chemistry' },
      { unit_number: 5, title: 'Spectroscopic Analysis' },
    ],
  },
  {
    code: '26BTB1001T',
    name: '26BTB1001T · Introduction to Computational Biology',
    credits: 2,
    assessment_split: 'CA 50% (20+20+10) · End-Sem 50%',
    category: 'core',
    color_accent: '#A78BFA',
    chapters: [
      { unit_number: 1, title: 'Cell Basics and Computing Analogies' },
      { unit_number: 2, title: 'Biomolecules as Data Structures' },
      { unit_number: 3, title: 'Protein Structures and Prediction Algorithms' },
      { unit_number: 4, title: 'AI/ML Foundations in Biology' },
      { unit_number: 5, title: 'Deep Learning, Healthcare and Ethics' },
    ],
  },
  {
    code: '26LCA1003J',
    name: '26LCA1003J · Foreign Language — French',
    credits: 3,
    assessment_split: '2-0-2-3 · 3 Credits · Ability Enhancement',
    category: 'language',
    color_accent: '#EC4899',
    chapters: [
      { unit_number: 1, title: 'Phonetics, Greetings & Self-Introduction' },
      { unit_number: 2, title: 'Core Grammar, Articles & Present Tense Verbs' },
      { unit_number: 3, title: 'Daily Conversations & Campus Dialogues' },
      { unit_number: 4, title: 'Reading Comprehension & Short Essays' },
      { unit_number: 5, title: 'Listening, Oral & End-Sem Exam Prep' },
    ],
  },
  {
    code: '26LCA1004J',
    name: '26LCA1004J · Foreign Language — German',
    credits: 3,
    assessment_split: '2-0-2-3 · 3 Credits · Ability Enhancement',
    category: 'language',
    color_accent: '#FBBF24',
    chapters: [
      { unit_number: 1, title: 'Pronunciation, Greetings & Numbers' },
      { unit_number: 2, title: 'Articles, Cases (Nominative/Accusative) & Verbs' },
      { unit_number: 3, title: 'Everyday Dialogues & Sentence Structure' },
      { unit_number: 4, title: 'Text Comprehension & Translation' },
      { unit_number: 5, title: 'Exam Composition & Oral Practice' },
    ],
  },
  {
    code: '26LCA1005J',
    name: '26LCA1005J · Foreign Language — Japanese',
    credits: 3,
    assessment_split: '2-0-2-3 · 3 Credits · Ability Enhancement',
    category: 'language',
    color_accent: '#F43F5E',
    chapters: [
      { unit_number: 1, title: 'Hiragana, Katakana & Basic Greetings' },
      { unit_number: 2, title: 'Essential Particles (wa, ga, o, ni) & Patterns' },
      { unit_number: 3, title: 'Kanji Foundations & Daily Vocabulary' },
      { unit_number: 4, title: 'Conversational Listening & JLPT N5 Drills' },
      { unit_number: 5, title: 'Reading Comprehension & Oral Mastery' },
    ],
  },
  {
    code: '26LCA1002J',
    name: '26LCA1002J · Foreign Language — Chinese',
    credits: 3,
    assessment_split: '2-0-2-3 · 3 Credits · Ability Enhancement',
    category: 'language',
    color_accent: '#22D3EE',
    chapters: [
      { unit_number: 1, title: 'Pinyin, Four Tones & Basic Greetings' },
      { unit_number: 2, title: 'Core Hanzi Characters & Stroke Radicals' },
      { unit_number: 3, title: 'Sentence Grammar & Measure Words' },
      { unit_number: 4, title: 'Practical Conversations & Time/Dates' },
      { unit_number: 5, title: 'Reading Comprehension & HSK-1 Prep' },
    ],
  },
];

/**
 * The calendar date (YYYY-MM-DD) of `date` in the device's own time zone.
 *
 * `toISOString()` is always UTC, so in India (UTC+5:30) it reports
 * yesterday's date until 05:30 in the morning. Study days, plans and
 * streaks have to follow the student's clock instead.
 */
export function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayIsoDate(now = new Date()): string {
  return toLocalIsoDate(now);
}

export interface StudyDayTotal {
  /** Local calendar date, YYYY-MM-DD. */
  iso: string;
  /** Local midnight at the start of that day. */
  date: Date;
  mins: number;
}

/**
 * Minutes studied on each of the last `dayCount` local calendar days,
 * oldest first and ending today. Sessions are stored with a UTC
 * `created_at`, so each one is converted to the student's own day before
 * it is counted: a session at 1 AM belongs to the day that just started.
 */
export function summarizeStudyDays(
  sessions: StudySession[],
  now = new Date(),
  dayCount = 14
): StudyDayTotal[] {
  const minutesByDay = new Map<string, number>();
  for (const session of sessions) {
    const iso = toLocalIsoDate(new Date(session.created_at));
    minutesByDay.set(iso, (minutesByDay.get(iso) ?? 0) + session.duration_minutes);
  }

  return Array.from({ length: dayCount }, (_, idx) => {
    // Step by calendar days, not 24-hour blocks, so a daylight-saving change
    // can never skip or repeat a day.
    const daysAgo = dayCount - 1 - idx;
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo);
    const iso = toLocalIsoDate(date);
    return { iso, date, mins: minutesByDay.get(iso) ?? 0 };
  });
}

/**
 * The plan to show on `today`. A plan belongs to one local day, so an older one
 * starts over: finished tasks and logged minutes are cleared (the study
 * sessions keep that history) and unfinished tasks move to the new day.
 */
export function rollOverDailyPlan(plan: DailyPlan, today = getTodayIsoDate()): DailyPlan {
  if (plan.plan_date === today) return plan;
  return {
    ...plan,
    plan_date: today,
    tasks_json: plan.tasks_json.filter((t) => !t.completed),
    logged_minutes: 0,
    updated_at: new Date().toISOString(),
  };
}

export function createPlanTask(input: {
  id?: string;
  title: string;
  subject_name: string;
  chapter_title?: string;
  estimated_minutes: number;
  priority: TaskPriority;
}): PlanTask {
  const parsed = PlanTaskInputSchema.parse(input);
  return {
    id: input.id ?? `task-${crypto.randomUUID()}`,
    title: parsed.title,
    subject_name: parsed.subject_name,
    chapter_title: parsed.chapter_title,
    estimated_minutes: parsed.estimated_minutes,
    priority: parsed.priority,
    completed: false,
    completed_at: null,
  };
}

export function addTaskToPlan(plan: DailyPlan, task: PlanTask): DailyPlan {
  return {
    ...plan,
    tasks_json: [...plan.tasks_json, task],
    updated_at: new Date().toISOString(),
  };
}

export function toggleTaskInPlan(
  plan: DailyPlan,
  taskId: string,
  nowIso = new Date().toISOString()
): { updatedPlan: DailyPlan; minutesDelta: number } {
  let minutesDelta = 0;
  const tasks_json = plan.tasks_json.map((task) => {
    if (task.id !== taskId) return task;
    const nextCompleted = !task.completed;
    minutesDelta = nextCompleted ? task.estimated_minutes : -task.estimated_minutes;
    return {
      ...task,
      completed: nextCompleted,
      completed_at: nextCompleted ? nowIso : null,
    };
  });

  const nextLogged = Math.max(0, plan.logged_minutes + minutesDelta);

  return {
    updatedPlan: {
      ...plan,
      tasks_json,
      logged_minutes: nextLogged,
      updated_at: nowIso,
    },
    minutesDelta,
  };
}

export function deleteTaskFromPlan(plan: DailyPlan, taskId: string): DailyPlan {
  return {
    ...plan,
    tasks_json: plan.tasks_json.filter((t) => t.id !== taskId),
    updated_at: new Date().toISOString(),
  };
}

export function calculateUpdatedStreak(
  currentStreak: number,
  lastStudyDate: string | null,
  todayDate: string
): number {
  if (!lastStudyDate) return 1;
  if (lastStudyDate === todayDate) return Math.max(1, currentStreak);

  const last = new Date(`${lastStudyDate}T00:00:00Z`).getTime();
  const today = new Date(`${todayDate}T00:00:00Z`).getTime();
  const diffDays = Math.round((today - last) / (1000 * 60 * 60 * 24));

  if (diffDays === 1) {
    return currentStreak + 1;
  }
  return 1;
}

export function applyStudyMinutesToProfile(
  profile: Profile,
  minutes: number,
  xpEarned: number,
  todayDate = getTodayIsoDate()
): Profile {
  if (minutes === 0 && xpEarned === 0) return profile;

  const nextMinutes = Math.max(0, profile.total_study_minutes + minutes);
  const nextXp = Math.max(0, profile.xp_points + xpEarned);
  const nextStreak =
    minutes > 0
      ? calculateUpdatedStreak(profile.streak_count, profile.last_study_date, todayDate)
      : profile.streak_count;

  return {
    ...profile,
    total_study_minutes: nextMinutes,
    xp_points: nextXp,
    streak_count: nextStreak,
    last_study_date: minutes > 0 ? todayDate : profile.last_study_date,
  };
}
