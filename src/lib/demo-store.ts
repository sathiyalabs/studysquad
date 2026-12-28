import {
  DEFAULT_SEM1_SUBJECTS,
  getTodayIsoDate,
  rollOverDailyPlan,
} from '@/lib/planner-logic';
import type {
  AvatarConfig,
  CampusBooking,
  Chapter,
  ChatMessage,
  DailyPlan,
  ModerationIncident,
  Profile,
  Room,
  RoomMember,
  StudySession,
  Subject,
} from '@/lib/types';

export interface DemoDatabase {
  profile: Profile;
  subjects: Subject[];
  chapters: Chapter[];
  dailyPlan: DailyPlan;
  studySessions: StudySession[];
  rooms: Record<string, { room: Room; members: RoomMember[]; chat: ChatMessage[] }>;
  campusBookings: CampusBooking[];
  commonMessages: ChatMessage[];
  moderationIncidents: ModerationIncident[];
}

export const LOCAL_STORAGE_KEY = 'studysquad_campus_2026_v5';
const TAB_IDENTITY_KEY = 'studysquad_tab_user_id';
const BROADCAST_CHANNEL_NAME = 'studysquad_realtime_v1';

export const DEMO_USER_ID = 'scholar-primary';

export function getTabScholarIdentity(): { id: string; name: string } {
  if (typeof window === 'undefined') {
    return { id: DEMO_USER_ID, name: 'Aarav Sharma' };
  }
  try {
    const existing = window.sessionStorage.getItem(TAB_IDENTITY_KEY);
    if (existing) {
      return JSON.parse(existing) as { id: string; name: string };
    }
    const db = loadDemoDatabase();
    const activeRooms = Object.values(db.rooms);
    const primaryInUse = activeRooms.some((entry) =>
      entry.members.some((m) => m.user_id === DEMO_USER_ID)
    );
    const identity = primaryInUse
      ? {
          id: `scholar-${Math.random().toString(36).slice(2, 7)}`,
          name: `Scholar ${Math.floor(10 + Math.random() * 89)}`,
        }
      : { id: DEMO_USER_ID, name: db.profile.full_name };
    window.sessionStorage.setItem(TAB_IDENTITY_KEY, JSON.stringify(identity));
    return identity;
  } catch {
    return { id: DEMO_USER_ID, name: 'Aarav Sharma' };
  }
}

export function broadcastDatabaseSync(roomCode?: string): void {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;
  try {
    const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    channel.postMessage({ type: 'DB_SYNC', roomCode: roomCode ?? null, ts: Date.now() });
    channel.close();
  } catch {
    // Ignore BroadcastChannel errors
  }
}

export function subscribeDatabaseSync(onSync: (roomCode: string | null) => void): () => void {
  if (typeof window === 'undefined') return () => undefined;

  let bc: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    bc.onmessage = (event) => {
      if (event.data?.type === 'DB_SYNC') {
        onSync(event.data.roomCode ?? null);
      }
    };
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key === LOCAL_STORAGE_KEY) {
      onSync(null);
    }
  };
  window.addEventListener('storage', onStorage);

  return () => {
    if (bc) bc.close();
    window.removeEventListener('storage', onStorage);
  };
}

function buildInitialDemoDatabase(): DemoDatabase {
  const today = getTodayIsoDate();
  const nowIso = new Date().toISOString();

  const subjects: Subject[] = [];
  const chapters: Chapter[] = [];

  const examDates = [
    new Date(Date.now() + 9 * 86400000).toISOString().slice(0, 10),
    new Date(Date.now() + 12 * 86400000).toISOString().slice(0, 10),
    new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
    new Date(Date.now() + 18 * 86400000).toISOString().slice(0, 10),
    new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10),
    new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10),
    new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10),
    new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10),
  ];

  DEFAULT_SEM1_SUBJECTS.forEach((seed, sIdx) => {
    const subjectId = `subj-${sIdx + 1}`;
    subjects.push({
      id: subjectId,
      user_id: DEMO_USER_ID,
      code: seed.code,
      name: seed.name,
      credits: seed.credits,
      assessment_split: seed.assessment_split,
      category: seed.category,
      color_accent: seed.color_accent,
      target_exam_date: examDates[sIdx] ?? null,
      created_at: nowIso,
    });

    seed.chapters.forEach((ch, cIdx) => {
      const status =
        sIdx === 0 && cIdx === 0
          ? 'Completed'
          : sIdx === 0 && cIdx === 1
            ? 'In Progress'
            : sIdx === 1 && cIdx === 0
              ? 'Revised'
              : 'Not Started';

      chapters.push({
        id: `chap-${sIdx + 1}-${cIdx + 1}`,
        subject_id: subjectId,
        user_id: DEMO_USER_ID,
        unit_number: ch.unit_number,
        title: ch.title,
        status,
        completed_at: status === 'Completed' || status === 'Revised' ? nowIso : null,
      });
    });
  });

  const dailyPlan: DailyPlan = {
    id: 'plan-today',
    user_id: DEMO_USER_ID,
    plan_date: today,
    target_minutes: 150,
    logged_minutes: 50,
    updated_at: nowIso,
    tasks_json: [
      {
        id: 'task-1',
        title: 'Solve 10 Vector Space & Eigenvalue problems',
        subject_name: '26MAB1001T · Calculus and Linear Algebra',
        chapter_title: 'Vector Space and Matrices',
        estimated_minutes: 50,
        priority: 'High',
        completed: true,
        completed_at: nowIso,
      },
      {
        id: 'task-2',
        title: 'Trace Recursion & Pointer call-by-ref exercises',
        subject_name: '26CSE1002J · Programming for Problem Solving',
        chapter_title: 'Functions, Pass-by-Value/Ref, Pointers & Recursion',
        estimated_minutes: 45,
        priority: 'High',
        completed: false,
        completed_at: null,
      },
      {
        id: 'task-3',
        title: 'Review Quantum Chemistry & Cheminformatics notes',
        subject_name: '26CYB1002J · Chemistry for Computer Science',
        chapter_title: 'Quantum Chemistry',
        estimated_minutes: 35,
        priority: 'Medium',
        completed: false,
        completed_at: null,
      },
    ],
  };

  const studySessions: StudySession[] = [0, 1, 2, 3, 5, 6, 8, 10, 12].map((daysAgo, i) => ({
    id: `sess-${i + 1}`,
    user_id: DEMO_USER_ID,
    subject_id: subjects[i % 4].id,
    subject_name: subjects[i % 4].name,
    chapter_id: null,
    room_id: null,
    duration_minutes: 25 + (i % 3) * 25,
    created_at: new Date(Date.now() - daysAgo * 86400000).toISOString(),
  }));

  const defaultRoomCode = 'SEM1-7K2';
  const defaultRoom: Room = {
    id: 'room-sem1-7k2',
    room_code: defaultRoomCode,
    host_id: DEMO_USER_ID,
    name: 'The Library — Core Finals',
    subject_focus: '26CSE1002J · Programming for Problem Solving',
    is_locked: false,
    max_members: 4,
    active_timer_state: {
      mode: 'focus',
      durationSec: 1500,
      remainingSec: 1500,
      isRunning: false,
      startedAt: null,
      preset: '25/5',
    },
    shared_youtube_url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    scratchpad_text:
      '• 26MAB1001T: det(A - λI) = 0\n• 26CSE1002J: malloc() returns void*, always free()\n• 26CYB1002J: ΔG = ΔH - TΔS',
    created_at: nowIso,
  };

  const defaultMembers: RoomMember[] = [];

  const lockedRoomCode = 'LOCKED-4';
  const lockedRoom: Room = {
    id: 'room-locked-4',
    room_code: lockedRoomCode,
    host_id: DEMO_USER_ID,
    name: 'Calculus Deep-Focus Vault',
    subject_focus: '26MAB1001T · Calculus and Linear Algebra',
    is_locked: true,
    max_members: 4,
    active_timer_state: {
      mode: 'focus',
      durationSec: 3000,
      remainingSec: 2140,
      isRunning: false,
      startedAt: null,
      preset: '50/10',
    },
    shared_youtube_url: null,
    scratchpad_text: '',
    created_at: nowIso,
  };

  const lockedMembers: RoomMember[] = [];

  const campusBookings: CampusBooking[] = [];

  const commonMessages: ChatMessage[] = [
    {
      id: 'cm-1',
      user_id: 'mod-campus',
      sender_name: 'Campus Moderator',
      content:
        'Welcome to the StudySquad 3D Engineering Library & Global Campus. Only live verified scholars appear here. AI moderation is active.',
      channel: 'general-campus',
      is_pinned: true,
      created_at: nowIso,
    },
  ];

  return {
    profile: {
      id: DEMO_USER_ID,
      email: 'scholar@studysquad.campus',
      full_name: 'Aarav Sharma',
      avatar_url: null,
      role: 'student',
      account_status: 'active',
      disqualification_reason: null,
      streak_count: 6,
      xp_points: 1140,
      total_study_minutes: 685,
      last_study_date: today,
      created_at: nowIso,
    },
    subjects,
    chapters,
    dailyPlan,
    studySessions,
    rooms: {
      [defaultRoomCode]: {
        room: defaultRoom,
        members: defaultMembers,
        chat: [],
      },
      [lockedRoomCode]: {
        room: lockedRoom,
        members: lockedMembers,
        chat: [],
      },
    },
    campusBookings,
    commonMessages,
    moderationIncidents: [],
  };
}

export function loadDemoDatabase(): DemoDatabase {
  if (typeof window === 'undefined') {
    return buildInitialDemoDatabase();
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      const initial = buildInitialDemoDatabase();
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const stored = JSON.parse(raw) as DemoDatabase;
    // Nothing else starts a new day for the plan saved on this device.
    return { ...stored, dailyPlan: rollOverDailyPlan(stored.dailyPlan) };
  } catch {
    return buildInitialDemoDatabase();
  }
}

export function saveDemoDatabase(db: DemoDatabase, roomCode?: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(db));
    broadcastDatabaseSync(roomCode);
  } catch {
    // Ignore storage quota errors
  }
}

export function flagAndDisqualifyLocalUser(params: {
  userId: string;
  userName: string;
  flaggedText: string;
  reason: string;
  confidence: number;
  source: ModerationIncident['source'];
}): DemoDatabase {
  const db = loadDemoDatabase();
  const incident: ModerationIncident = {
    id: `inc-${crypto.randomUUID()}`,
    user_id: params.userId,
    user_name: params.userName,
    flagged_text: params.flaggedText,
    reason: params.reason,
    confidence: params.confidence,
    source: params.source,
    created_at: new Date().toISOString(),
  };

  db.moderationIncidents.unshift(incident);
  db.profile = {
    ...db.profile,
    account_status: 'disqualified',
    disqualification_reason: params.reason,
  };

  // Eject user from all active rooms
  for (const code of Object.keys(db.rooms)) {
    db.rooms[code].members = db.rooms[code].members.filter(
      (m) => m.user_id !== params.userId
    );
  }

  saveDemoDatabase(db);
  return db;
}

export function reinstateLocalUser(): DemoDatabase {
  const db = loadDemoDatabase();
  db.profile = {
    ...db.profile,
    account_status: 'active',
    disqualification_reason: null,
  };
  saveDemoDatabase(db);
  return db;
}

export function resetDemoDatabase(): DemoDatabase {
  const initial = buildInitialDemoDatabase();
  saveDemoDatabase(initial);
  return initial;
}

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  gender: 'male',
  outfitColor: '#3B82F6',
  hairColor: '#1E1B18',
  skinTone: '#F1C29B',
  accessory: 'headphones',
  outfitId: 'prada',
  perfumeId: 'creed-aventus',
};

const SCHOLAR_ENTRY_KEY = 'studysquad_scholar_entry_v1';

export interface ScholarEntry {
  name: string;
  gmail: string;
  avatar: AvatarConfig;
}

export function loadScholarEntry(): ScholarEntry {
  if (typeof window === 'undefined') {
    return {
      name: 'Aarav Sharma',
      gmail: 'scholar@gmail.com',
      avatar: DEFAULT_AVATAR_CONFIG,
    };
  }
  try {
    const raw = window.localStorage.getItem(SCHOLAR_ENTRY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ScholarEntry>;
      return {
        name: parsed.name?.trim() || 'Aarav Sharma',
        gmail: parsed.gmail?.trim() || 'scholar@gmail.com',
        avatar: { ...DEFAULT_AVATAR_CONFIG, ...(parsed.avatar ?? {}) },
      };
    }
  } catch {
    // ignore storage errors
  }
  const db = loadDemoDatabase();
  return {
    name: db.profile.full_name,
    gmail: db.profile.email,
    avatar: db.profile.avatar_config ?? DEFAULT_AVATAR_CONFIG,
  };
}

export function saveScholarEntry(entry: ScholarEntry): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SCHOLAR_ENTRY_KEY, JSON.stringify(entry));
    const tabRaw = window.sessionStorage.getItem(TAB_IDENTITY_KEY);
    if (tabRaw) {
      const tab = JSON.parse(tabRaw) as { id: string; name: string };
      window.sessionStorage.setItem(
        TAB_IDENTITY_KEY,
        JSON.stringify({ id: tab.id, name: entry.name })
      );
    }
    const db = loadDemoDatabase();
    db.profile = {
      ...db.profile,
      full_name: entry.name,
      email: entry.gmail,
      avatar_config: entry.avatar,
    };
    saveDemoDatabase(db);
  } catch {
    // ignore storage errors
  }
}
