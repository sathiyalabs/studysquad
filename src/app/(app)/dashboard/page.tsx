'use client';

import { recordChapterDone, recordFocus } from '@/lib/progress';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { isSupabaseConfigured } from '@/lib/env';
import { moderateContent } from '@/lib/ai-moderation';
import { createClient } from '@/lib/supabase/client';
import {
  flagAndDisqualifyLocalUser,
  getTabScholarIdentity,
  loadDemoDatabase,
  reinstateLocalUser,
  saveDemoDatabase,
  type DemoDatabase,
} from '@/lib/demo-store';
import {
  addTaskToPlan,
  applyStudyMinutesToProfile,
  createPlanTask,
  deleteTaskFromPlan,
  getTodayIsoDate,
  toggleTaskInPlan,
} from '@/lib/planner-logic';
import { calculateXpForMinutes } from '@/lib/rpg';
import { generateRoomCode } from '@/lib/room-logic';
import { calculateProjectedSgpa, loadSgpaCourses, type SgpaCourseInput } from '@/lib/sgpa-logic';
import { isStudyProfileComplete, useStudyProfile } from '@/lib/study-profile';
import Link from 'next/link';
import type {
  Chapter,
  ChapterStatus,
  DailyPlan,
  Profile,
  Room,
  StudySession,
  Subject,
  TaskPriority,
} from '@/lib/types';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { DisqualifiedScreen } from '@/components/DisqualifiedScreen';
import { useThemeStudio } from '@/components/ThemeProvider';
import { AppShell, type DashboardTab } from '@/components/shell/AppShell';
import { RollingNumber } from '@/components/ui/RollingNumber';
import { AudioWaveform } from '@/components/ui/AudioWaveform';
import { DailyPlanPanel } from '@/components/dashboard/DailyPlanPanel';
import { ProgressPanel } from '@/components/dashboard/ProgressPanel';
import { SyllabusTracker } from '@/components/dashboard/SyllabusTracker';
import { StudyHeatmap } from '@/components/dashboard/StudyHeatmap';
import { ExamCountdown } from '@/components/dashboard/ExamCountdown';
import { SgpaPredictor } from '@/components/dashboard/SgpaPredictor';
import { AcademicVaultPanel } from '@/components/dashboard/AcademicVaultPanel';
import {
  SquadLobbyModal,
  type CreateRoomPayload,
} from '@/components/dashboard/SquadLobbyModal';

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const configured = isSupabaseConfigured();
  const { theme, selectedLanguageCode } = useThemeStudio();

  const initialTabParam = searchParams.get('tab') as DashboardTab | null;
  const [loading, setLoading] = useState(true);
  // True once a Supabase user is confirmed; otherwise everything is saved on this device.
  const [cloud, setCloud] = useState(false);
  const [activeTab, setActiveTab] = useState<DashboardTab>(
    initialTabParam && ['overview', 'syllabus', 'sgpa', 'history'].includes(initialTabParam)
      ? initialTabParam
      : 'overview'
  );
  const [lobbyOpen, setLobbyOpen] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [dailyPlan, setDailyPlan] = useState<DailyPlan | null>(null);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [quickJoinCode, setQuickJoinCode] = useState('');
  const [nowMs] = useState(() => Date.now());
  const [sgpaCourses, setSgpaCourses] = useState<SgpaCourseInput[] | null>(null);
  const { profile: studyProfile, loaded: studyProfileLoaded } = useStudyProfile();

  useEffect(() => {
    queueMicrotask(() => setSgpaCourses(loadSgpaCourses()));
  }, [activeTab]);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      if (!configured) {
        const db = loadDemoDatabase();
        if (!active) return;
        setProfile(db.profile);
        setSubjects(db.subjects);
        setChapters(db.chapters);
        setDailyPlan(db.dailyPlan);
        setSessions(db.studySessions);
        setLoading(false);
        return;
      }

      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        // Signed in with an email code but not with Supabase: use this device's storage.
        const db = loadDemoDatabase();
        if (!active) return;
        setProfile(db.profile);
        setSubjects(db.subjects);
        setChapters(db.chapters);
        setDailyPlan(db.dailyPlan);
        setSessions(db.studySessions);
        setLoading(false);
        return;
      }
      setCloud(true);

      const today = getTodayIsoDate();
      const [profRes, subjRes, chapRes, planRes, sessRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).single(),
        supabase.from('subjects').select('*').eq('user_id', user.id).order('created_at'),
        supabase.from('chapters').select('*').eq('user_id', user.id).order('unit_number'),
        supabase
          .from('daily_plans')
          .select('*')
          .eq('user_id', user.id)
          .eq('plan_date', today)
          .maybeSingle(),
        supabase
          .from('study_sessions')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(30),
      ]);

      if (!active) return;

      if (profRes.data) setProfile(profRes.data as Profile);
      if (subjRes.data) setSubjects(subjRes.data as Subject[]);
      if (chapRes.data) setChapters(chapRes.data as Chapter[]);
      if (sessRes.data) setSessions(sessRes.data as StudySession[]);

      if (planRes.data) {
        setDailyPlan(planRes.data as DailyPlan);
      } else {
        const { data: createdPlan } = await supabase
          .from('daily_plans')
          .insert({
            user_id: user.id,
            plan_date: today,
            tasks_json: [],
            target_minutes: 120,
            logged_minutes: 0,
          })
          .select()
          .single();
        if (createdPlan && active) setDailyPlan(createdPlan as DailyPlan);
      }

      setLoading(false);
    }

    hydrate();
    return () => {
      active = false;
    };
  }, [configured, router]);

  function persistLocal(updater: (db: DemoDatabase) => DemoDatabase, roomCode?: string) {
    const next = updater(loadDemoDatabase());
    saveDemoDatabase(next, roomCode);
    setProfile(next.profile);
    setSubjects(next.subjects);
    setChapters(next.chapters);
    setDailyPlan(next.dailyPlan);
    setSessions(next.studySessions);
  }

  async function handleAddTask(input: {
    title: string;
    subject_name: string;
    estimated_minutes: number;
    priority: TaskPriority;
  }) {
    if (!dailyPlan) return;
    const task = createPlanTask(input);
    const updatedPlan = addTaskToPlan(dailyPlan, task);
    setDailyPlan(updatedPlan);

    if (!cloud) {
      persistLocal((db) => ({ ...db, dailyPlan: updatedPlan }));
      return;
    }

    const supabase = createClient();
    await supabase
      .from('daily_plans')
      .update({ tasks_json: updatedPlan.tasks_json, updated_at: updatedPlan.updated_at })
      .eq('id', dailyPlan.id);
  }

  async function handleToggleTask(taskId: string) {
    if (!dailyPlan || !profile) return;
    const { updatedPlan, minutesDelta } = toggleTaskInPlan(dailyPlan, taskId);
    const xpDelta = minutesDelta > 0 ? calculateXpForMinutes(minutesDelta, 1) : 0;
    const updatedProfile = applyStudyMinutesToProfile(profile, minutesDelta, xpDelta);

    setDailyPlan(updatedPlan);
    setProfile(updatedProfile);

    const toggledTask = updatedPlan.tasks_json.find((t) => t.id === taskId);
    const newSession: StudySession | null =
      minutesDelta > 0 && toggledTask
        ? {
            id: `sess-${crypto.randomUUID()}`,
            user_id: profile.id,
            subject_id: null,
            subject_name: toggledTask.subject_name,
            chapter_id: null,
            room_id: null,
            duration_minutes: minutesDelta,
            created_at: new Date().toISOString(),
          }
        : null;

    if (newSession) {
      setSessions((prev) => [newSession, ...prev]);
      recordFocus(newSession.duration_minutes);
    }

    if (!cloud) {
      persistLocal((db) => ({
        ...db,
        dailyPlan: updatedPlan,
        profile: updatedProfile,
        studySessions: newSession
          ? [newSession, ...db.studySessions]
          : db.studySessions,
      }));
      return;
    }

    const supabase = createClient();
    await Promise.all([
      supabase
        .from('daily_plans')
        .update({
          tasks_json: updatedPlan.tasks_json,
          logged_minutes: updatedPlan.logged_minutes,
          updated_at: updatedPlan.updated_at,
        })
        .eq('id', dailyPlan.id),
      supabase
        .from('profiles')
        .update({
          total_study_minutes: updatedProfile.total_study_minutes,
          xp_points: updatedProfile.xp_points,
          streak_count: updatedProfile.streak_count,
          last_study_date: updatedProfile.last_study_date,
        })
        .eq('id', profile.id),
      newSession
        ? supabase.from('study_sessions').insert({
            user_id: profile.id,
            duration_minutes: newSession.duration_minutes,
          })
        : Promise.resolve(),
    ]);
  }

  async function handleDeleteTask(taskId: string) {
    if (!dailyPlan) return;
    const updatedPlan = deleteTaskFromPlan(dailyPlan, taskId);
    setDailyPlan(updatedPlan);

    if (!cloud) {
      persistLocal((db) => ({ ...db, dailyPlan: updatedPlan }));
      return;
    }

    const supabase = createClient();
    await supabase
      .from('daily_plans')
      .update({ tasks_json: updatedPlan.tasks_json, updated_at: updatedPlan.updated_at })
      .eq('id', dailyPlan.id);
  }

  async function handleAddSubject(name: string, colorAccent: string) {
    if (!profile) return;
    const newSubj: Subject = {
      id: `subj-${crypto.randomUUID()}`,
      user_id: profile.id,
      name,
      color_accent: colorAccent,
      target_exam_date: null,
      created_at: new Date().toISOString(),
    };
    setSubjects((prev) => [...prev, newSubj]);

    if (!cloud) {
      persistLocal((db) => ({ ...db, subjects: [...db.subjects, newSubj] }));
      return;
    }

    const supabase = createClient();
    const { data } = await supabase
      .from('subjects')
      .insert({ user_id: profile.id, name, color_accent: colorAccent })
      .select()
      .single();
    if (data) {
      setSubjects((prev) => prev.map((s) => (s.id === newSubj.id ? (data as Subject) : s)));
    }
  }

  async function handleAddChapter(subjectId: string, title: string, unitNumber: number) {
    if (!profile) return;
    const newChap: Chapter = {
      id: `chap-${crypto.randomUUID()}`,
      subject_id: subjectId,
      user_id: profile.id,
      unit_number: unitNumber,
      title,
      status: 'Not Started',
      completed_at: null,
    };
    setChapters((prev) => [...prev, newChap]);

    if (!cloud) {
      persistLocal((db) => ({ ...db, chapters: [...db.chapters, newChap] }));
      return;
    }

    const supabase = createClient();
    const { data } = await supabase
      .from('chapters')
      .insert({
        subject_id: subjectId,
        user_id: profile.id,
        unit_number: unitNumber,
        title,
      })
      .select()
      .single();
    if (data) {
      setChapters((prev) => prev.map((c) => (c.id === newChap.id ? (data as Chapter) : c)));
    }
  }

  async function handleUpdateChapterStatus(chapterId: string, status: ChapterStatus) {
    const completedAt =
      status === 'Completed' || status === 'Revised' ? new Date().toISOString() : null;
    const before = chapters.find((c) => c.id === chapterId);
    if (completedAt && before && before.status !== 'Completed' && before.status !== 'Revised') {
      recordChapterDone();
    }
    setChapters((prev) =>
      prev.map((c) => (c.id === chapterId ? { ...c, status, completed_at: completedAt } : c))
    );

    if (!cloud) {
      persistLocal((db) => ({
        ...db,
        chapters: db.chapters.map((c) =>
          c.id === chapterId ? { ...c, status, completed_at: completedAt } : c
        ),
      }));
      return;
    }

    const supabase = createClient();
    await supabase
      .from('chapters')
      .update({ status, completed_at: completedAt })
      .eq('id', chapterId);
  }

  async function handleUpdateExamDate(subjectId: string, date: string) {
    setSubjects((prev) =>
      prev.map((s) => (s.id === subjectId ? { ...s, target_exam_date: date || null } : s))
    );

    if (!cloud) {
      persistLocal((db) => ({
        ...db,
        subjects: db.subjects.map((s) =>
          s.id === subjectId ? { ...s, target_exam_date: date || null } : s
        ),
      }));
      return;
    }

    const supabase = createClient();
    await supabase
      .from('subjects')
      .update({ target_exam_date: date || null })
      .eq('id', subjectId);
  }

  async function handleCreateSquad(payload: CreateRoomPayload) {
    if (!profile) return;
    const mod = await moderateContent(payload.roomName);
    if (mod.flagged) {
      const updated = flagAndDisqualifyLocalUser({
        userId: profile.id,
        userName: profile.full_name,
        flaggedText: payload.roomName,
        reason: mod.reason,
        confidence: mod.confidence,
        source: 'room-name',
      });
      setProfile(updated.profile);
      setLobbyOpen(false);
      return;
    }

    const code = generateRoomCode();
    const focusSec =
      payload.preset === '90/15' ? 5400 : payload.preset === '50/10' ? 3000 : 1500;

    if (!cloud) {
      const nowIso = new Date().toISOString();
      const identity = getTabScholarIdentity();
      const newRoom: Room = {
        id: `room-${crypto.randomUUID()}`,
        room_code: code,
        host_id: identity.id,
        name: payload.roomName,
        subject_focus: payload.subjectFocus,
        is_locked: payload.startLocked,
        max_members: 4,
        active_timer_state: {
          mode: 'focus',
          durationSec: focusSec,
          remainingSec: focusSec,
          isRunning: false,
          startedAt: null,
          preset: payload.preset,
        },
        shared_youtube_url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
        scratchpad_text: '',
        created_at: nowIso,
      };
      persistLocal(
        (db) => ({
          ...db,
          rooms: {
            ...db.rooms,
            [code]: {
              room: newRoom,
              members: [
                {
                  id: `rm-${identity.id}`,
                  room_id: newRoom.id,
                  user_id: identity.id,
                  seat_number: 1,
                  full_name: identity.name,
                  avatar_url: profile.avatar_url,
                  current_subject: payload.subjectFocus,
                  current_chapter: 'Focus Session',
                  status: 'Studying',
                  is_muted: false,
                  joined_at: nowIso,
                },
              ],
              chat: [],
            },
          },
        }),
        code
      );
      setLobbyOpen(false);
      router.push(`/room/${code}`);
      return;
    }

    const supabase = createClient();
    const { data: roomData, error } = await supabase
      .from('rooms')
      .insert({
        room_code: code,
        host_id: profile.id,
        name: payload.roomName,
        is_locked: payload.startLocked,
        active_timer_state: {
          mode: 'focus',
          durationSec: focusSec,
          remainingSec: focusSec,
          isRunning: false,
          startedAt: null,
          preset: payload.preset,
        },
      })
      .select()
      .single();

    if (!error && roomData) {
      setLobbyOpen(false);
      router.push(`/room/${code}`);
    }
  }

  function handleJoinSquad(roomCode: string) {
    setLobbyOpen(false);
    router.push(`/room/${roomCode}`);
  }

  async function handleSignOut() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    if (configured) {
      await createClient().auth.signOut().catch(() => undefined);
    }
    router.replace('/');
    router.refresh();
  }

  if (loading || !profile || !dailyPlan) {
    return (
      <div className="flex min-h-screen items-center justify-center text-zinc-300">
        <div className="glass-panel px-6 py-4 text-sm">Loading StudySquad...</div>
      </div>
    );
  }

  if (profile.account_status === 'disqualified') {
    return (
      <DisqualifiedScreen
        reason={profile.disqualification_reason}
        onReinstateDemo={() => {
          const fresh = reinstateLocalUser();
          setProfile(fresh.profile);
        }}
      />
    );
  }

  // Compute Next Exam & Live SGPA for Row 1 Hero Strip
  const coreSubjects = subjects.filter((s) => s.category !== 'language');
  const datedSubjects = subjects
    .filter((s) => s.target_exam_date && new Date(`${s.target_exam_date}T23:59:59`).getTime() >= nowMs)
    .sort((a, b) => (a.target_exam_date ?? '').localeCompare(b.target_exam_date ?? ''));
  const nextExam = datedSubjects[0] ?? coreSubjects[0] ?? subjects[0];
  const nextExamDays = nextExam?.target_exam_date
    ? Math.max(
        0,
        Math.ceil(
          (new Date(`${nextExam.target_exam_date}T00:00:00`).getTime() - nowMs) /
            86400000
        )
      )
    : null;
  const nextExamChapters = chapters.filter((c) => c.subject_id === nextExam?.id);
  const nextExamDone = nextExamChapters.filter(
    (c) => c.status === 'Completed' || c.status === 'Revised'
  ).length;
  const nextExamPct =
    nextExamChapters.length > 0
      ? Math.round((nextExamDone / nextExamChapters.length) * 100)
      : 0;

  const { sgpa, totalCredits } = calculateProjectedSgpa(sgpaCourses ?? []);
  const sgpaGaugeOffset = 157 * (1 - Math.min(1, sgpa / 10));

  const pageTitle =
    activeTab === 'overview'
      ? 'Overview'
      : activeTab === 'syllabus'
        ? 'Syllabus and notes'
        : activeTab === 'sgpa'
          ? 'Grade predictor'
          : 'Focus log';

  return (
    <AppShell
      pageTitle={pageTitle}
      profile={profile}
      isConfigured={configured}
      activeRoute="dashboard"
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onOpenNewRoom={() => setLobbyOpen(true)}
      onJoinCode={handleJoinSquad}
      onSignOut={handleSignOut}
    >
      {activeTab === 'overview' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          className="space-y-6"
        >
          {studyProfileLoaded && !isStudyProfileComplete(studyProfile) && (
            <div className="glass-panel flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-white">Tell StudySquad where you study</p>
                <p className="mt-0.5 text-xs text-white/65">
                  Add your college, programme and year to label your profile and get book suggestions. It takes 20 seconds.
                </p>
              </div>
              <Link
                href="/welcome?next=/dashboard"
                className="btn-theme-primary inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
              >
                Add my campus
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
              </Link>
            </div>
          )}

          {/* ROW 1: Full-Width Hero Telemetry Strip (3 Equal-Height Focal Cards) */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Card 1: Next Exam Hero Card */}
            <div className="glass-panel flex flex-col justify-between p-6 lg:col-span-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-widest text-white/50">
                    Next Exam
                  </p>
                  <p className="mt-2 font-display text-[52px] font-bold leading-none tabular-nums text-white">
                    {nextExamDays === null ? '—' : `${nextExamDays}d`}
                  </p>
                </div>
                <span className="rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-white/75">
                  {nextExam?.target_exam_date ?? 'No date yet'}
                </span>
              </div>

              <div className="mt-5">
                <p className="truncate text-sm font-medium text-white">
                  {nextExam?.name ?? 'Add a subject to start'}
                </p>
                <div className="mt-2.5 flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${nextExamPct}%`,
                        backgroundColor: theme.accentPrimary,
                      }}
                    />
                  </div>
                  <span className="font-mono text-xs tabular-nums text-white/60">
                    {nextExamPct}% ready
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('syllabus')}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-white/75 transition hover:text-white"
                >
                  {nextExam?.target_exam_date ? 'Open the syllabus' : 'Set an exam date'}
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                </button>
              </div>
            </div>

            {/* Card 2: Live Projected SGPA Card */}
            <div className="glass-panel flex flex-col justify-between p-6 lg:col-span-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-widest text-white/50">
                    Projected GPA
                  </p>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="font-display text-[52px] font-bold leading-none tabular-nums text-white">
                      {totalCredits > 0 ? <RollingNumber value={sgpa.toFixed(2)} /> : '—'}
                    </span>
                    <span className="font-mono text-xs text-white/45">/ 10.0</span>
                  </div>
                </div>

                {/* Thin Semicircular SVG Gauge */}
                <svg className="h-12 w-20" viewBox="0 0 110 60">
                  <path
                    d="M 10 55 A 45 45 0 0 1 100 55"
                    fill="none"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 10 55 A 45 45 0 0 1 100 55"
                    fill="none"
                    stroke={theme.ringBreak}
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray="157"
                    strokeDashoffset={sgpaGaugeOffset}
                  />
                </svg>
              </div>

              <div className="mt-5">
                <p className="text-xs text-white/65">
                  {totalCredits > 0
                    ? `${totalCredits} credits · ${(sgpaCourses ?? []).length} courses`
                    : 'Add your courses to see a projection'}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('sgpa')}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-white/75 transition hover:text-white"
                >
                  {totalCredits > 0 ? 'Update marks' : 'Add courses'}
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                </button>
              </div>
            </div>

            {/* Card 3: Instant Study Room Launchpad (100% live human rooms, zero fake names) */}
            <div className="glass-panel flex flex-col justify-between p-6 lg:col-span-4">
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-medium uppercase tracking-widest text-white/50">
                    The 3D library
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-white/60">
                    <AudioWaveform active={false} color="#34D399" />
                    Voice stays at your table
                  </span>
                </div>
                <h2 className="mt-2 font-display text-xl font-semibold text-white">
                  Pull up a chair
                </h2>
                <p className="mt-1 text-xs text-white/55">
                  Walk in and sit at an open table, or join friends with a room code.
                </p>
              </div>

              <div className="mt-5 space-y-2.5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (quickJoinCode.trim()) {
                      handleJoinSquad(quickJoinCode.trim().toUpperCase());
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={quickJoinCode}
                    onChange={(e) => setQuickJoinCode(e.target.value.toUpperCase())}
                    placeholder="Room code"
                    aria-label="Room code"
                    className="flex-1 rounded-xl border border-white/10 bg-black/35 px-3 py-2 font-mono text-xs uppercase text-white placeholder:text-white/40 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-medium text-white transition hover:border-white/30"
                  >
                    Join
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => router.push('/common-room')}
                  className="btn-theme-primary flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition"
                >
                  Open the 3D library
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                </button>
              </div>
            </div>
          </div>

          {/* ROW 2: Balanced 12-Column Equal-Height Grid (Zero Dead Space) */}
          <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7" id="todays-focus">
              <ErrorBoundary title="Today's Focus">
                <DailyPlanPanel
                  plan={dailyPlan}
                  subjects={subjects}
                  onAddTask={handleAddTask}
                  onToggleTask={handleToggleTask}
                  onDeleteTask={handleDeleteTask}
                />
              </ErrorBoundary>
            </div>

            <div className="lg:col-span-5">
              <ErrorBoundary title="Upcoming Exams">
                <ExamCountdown
                  subjects={subjects}
                  selectedLanguageCode={selectedLanguageCode}
                  onUpdateExamDate={handleUpdateExamDate}
                />
              </ErrorBoundary>
            </div>
          </div>

          <ErrorBoundary title="Your progress">
            <ProgressPanel />
          </ErrorBoundary>
        </motion.div>
      )}

      {activeTab === 'syllabus' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          className="grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          <div className="lg:col-span-8">
            <ErrorBoundary title="Syllabus">
              <SyllabusTracker
                subjects={subjects}
                chapters={chapters}
                onAddSubject={handleAddSubject}
                onAddChapter={handleAddChapter}
                onUpdateChapterStatus={handleUpdateChapterStatus}
              />
            </ErrorBoundary>
          </div>
          <div className="space-y-6 lg:col-span-4">
            <ErrorBoundary title="Notes and past papers">
              <AcademicVaultPanel />
            </ErrorBoundary>
            <ErrorBoundary title="Upcoming Exams">
              <ExamCountdown
                subjects={subjects}
                selectedLanguageCode={selectedLanguageCode}
                onUpdateExamDate={handleUpdateExamDate}
              />
            </ErrorBoundary>
          </div>
        </motion.div>
      )}

      {activeTab === 'sgpa' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
        >
          <ErrorBoundary title="Grade predictor">
            <SgpaPredictor />
          </ErrorBoundary>
        </motion.div>
      )}

      {activeTab === 'history' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          className="max-w-4xl"
        >
          <ErrorBoundary title="Study Log">
            <StudyHeatmap sessions={sessions} />
          </ErrorBoundary>
        </motion.div>
      )}

      <SquadLobbyModal
        isOpen={lobbyOpen}
        subjects={subjects}
        onClose={() => setLobbyOpen(false)}
        onCreateSquad={handleCreateSquad}
        onJoinSquad={handleJoinSquad}
      />
    </AppShell>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-zinc-300">
          Loading StudySquad...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
