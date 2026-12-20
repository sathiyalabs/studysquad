-- ============================================================================
-- StudySquad — Production PostgreSQL Schema, RLS Policies & Triggers
-- Idempotent migration for Supabase (PostgreSQL 15+)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT 'Scholar',
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'moderator', 'admin')),
  account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'disqualified')),
  disqualification_reason TEXT,
  streak_count INTEGER NOT NULL DEFAULT 0 CHECK (streak_count >= 0),
  xp_points INTEGER NOT NULL DEFAULT 0 CHECK (xp_points >= 0),
  total_study_minutes INTEGER NOT NULL DEFAULT 0 CHECK (total_study_minutes >= 0),
  last_study_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. SUBJECTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color_accent TEXT NOT NULL DEFAULT '#F59E0B',
  target_exam_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subjects_user_id ON public.subjects(user_id);

-- ----------------------------------------------------------------------------
-- 3. CHAPTERS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.chapters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  unit_number INTEGER NOT NULL DEFAULT 1 CHECK (unit_number >= 1),
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Not Started'
    CHECK (status IN ('Not Started', 'In Progress', 'Completed', 'Revised')),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chapters_subject_id ON public.chapters(subject_id);
CREATE INDEX IF NOT EXISTS idx_chapters_user_id ON public.chapters(user_id);

-- ----------------------------------------------------------------------------
-- 4. DAILY PLANS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_date DATE NOT NULL DEFAULT CURRENT_DATE,
  tasks_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  target_minutes INTEGER NOT NULL DEFAULT 120 CHECK (target_minutes >= 0),
  logged_minutes INTEGER NOT NULL DEFAULT 0 CHECK (logged_minutes >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, plan_date)
);

CREATE INDEX IF NOT EXISTS idx_daily_plans_user_date ON public.daily_plans(user_id, plan_date);

-- ----------------------------------------------------------------------------
-- 5. ROOMS (4-Seat Virtual Library)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code TEXT NOT NULL UNIQUE,
  host_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Midnight Library Table',
  is_locked BOOLEAN NOT NULL DEFAULT FALSE,
  max_members INTEGER NOT NULL DEFAULT 4 CHECK (max_members = 4),
  active_timer_state JSONB NOT NULL DEFAULT '{"mode":"focus","durationSec":1500,"remainingSec":1500,"isRunning":false,"startedAt":null,"preset":"25/5"}'::jsonb,
  shared_youtube_url TEXT,
  scratchpad_text TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rooms_code ON public.rooms(room_code);

-- ----------------------------------------------------------------------------
-- 6. ROOM MEMBERS (Strict 4-Seat Table)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.room_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  seat_number INTEGER NOT NULL CHECK (seat_number BETWEEN 1 AND 4),
  current_subject TEXT NOT NULL DEFAULT 'General Study',
  current_chapter TEXT NOT NULL DEFAULT 'Focus Session',
  status TEXT NOT NULL DEFAULT 'Studying'
    CHECK (status IN ('Studying', 'Break', 'Muted', 'Deafened')),
  is_muted BOOLEAN NOT NULL DEFAULT FALSE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(room_id, seat_number),
  UNIQUE(room_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_room_members_room_id ON public.room_members(room_id);
CREATE INDEX IF NOT EXISTS idx_room_members_user_id ON public.room_members(user_id);

-- ----------------------------------------------------------------------------
-- 7. STUDY SESSIONS (Historical Record Log)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.study_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  chapter_id UUID REFERENCES public.chapters(id) ON DELETE SET NULL,
  room_id UUID REFERENCES public.rooms(id) ON DELETE SET NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_study_sessions_user_created ON public.study_sessions(user_id, created_at DESC);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_members ENABLE ROW LEVEL SECURITY;

-- Profiles: each student reads and updates only their own row (see section 9 for the
-- name-card view other students can read).
DROP POLICY IF EXISTS "Profiles viewable by authenticated users" ON public.profiles;

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Subjects: strictly own
DROP POLICY IF EXISTS "Users manage own subjects" ON public.subjects;
CREATE POLICY "Users manage own subjects"
  ON public.subjects FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Chapters: strictly own
DROP POLICY IF EXISTS "Users manage own chapters" ON public.chapters;
CREATE POLICY "Users manage own chapters"
  ON public.chapters FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Daily Plans: strictly own
DROP POLICY IF EXISTS "Users manage own daily plans" ON public.daily_plans;
CREATE POLICY "Users manage own daily plans"
  ON public.daily_plans FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Study Sessions: strictly own
DROP POLICY IF EXISTS "Users manage own study sessions" ON public.study_sessions;
CREATE POLICY "Users manage own study sessions"
  ON public.study_sessions FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Rooms: authenticated users can read rooms (to check lock status / join);
-- host can update/delete; authenticated user can create room as host
DROP POLICY IF EXISTS "Rooms readable by authenticated" ON public.rooms;
CREATE POLICY "Rooms readable by authenticated"
  ON public.rooms FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated users can create rooms" ON public.rooms;
CREATE POLICY "Authenticated users can create rooms"
  ON public.rooms FOR INSERT TO authenticated WITH CHECK (auth.uid() = host_id);

DROP POLICY IF EXISTS "Host can update room" ON public.rooms;
CREATE POLICY "Host can update room"
  ON public.rooms FOR UPDATE TO authenticated USING (auth.uid() = host_id) WITH CHECK (auth.uid() = host_id);

DROP POLICY IF EXISTS "Host can delete room" ON public.rooms;
CREATE POLICY "Host can delete room"
  ON public.rooms FOR DELETE TO authenticated USING (auth.uid() = host_id);

-- Room Members: readable by authenticated; users can insert themselves;
-- users can update own seat; host or self can delete
DROP POLICY IF EXISTS "Room members readable by authenticated" ON public.room_members;
CREATE POLICY "Room members readable by authenticated"
  ON public.room_members FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Users can join room as themselves" ON public.room_members;
CREATE POLICY "Users can join room as themselves"
  ON public.room_members FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own room member state" ON public.room_members;
CREATE POLICY "Users can update own room member state"
  ON public.room_members FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Self or host can remove room member" ON public.room_members;
CREATE POLICY "Self or host can remove room member"
  ON public.room_members FOR DELETE TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.rooms r
      WHERE r.id = room_members.room_id AND r.host_id = auth.uid()
    )
  );

-- ============================================================================
-- MANDATORY POSTGRESQL TRIGGERS
-- ============================================================================

-- 1. Auto-create the profile on auth.users insert
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only the profile is created. Students add their own subjects and exam dates:
  -- StudySquad is for any college, so no one college's syllabus or invented dates are seeded.
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(COALESCE(NEW.email, 'Scholar'), '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Enforce strict 4-member cap & reject joins on locked rooms (zero race conditions)
CREATE OR REPLACE FUNCTION public.enforce_room_join_rules()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_locked BOOLEAN;
  v_count INTEGER;
BEGIN
  -- Lock parent room row for atomic check
  SELECT is_locked INTO v_locked
  FROM public.rooms
  WHERE id = NEW.room_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ROOM_NOT_FOUND';
  END IF;

  IF v_locked THEN
    RAISE EXCEPTION 'SQUAD_LOCKED: Focus session in progress';
  END IF;

  SELECT COUNT(*) INTO v_count
  FROM public.room_members
  WHERE room_id = NEW.room_id;

  IF v_count >= 4 THEN
    RAISE EXCEPTION 'SQUAD_FULL: Maximum 4 members allowed';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_room_join_rules ON public.room_members;
CREATE TRIGGER trg_enforce_room_join_rules
  BEFORE INSERT ON public.room_members
  FOR EACH ROW EXECUTE FUNCTION public.enforce_room_join_rules();

-- 3. Auto-lock room the instant the 4th member joins
CREATE OR REPLACE FUNCTION public.auto_lock_room_on_full()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM public.room_members
  WHERE room_id = NEW.room_id;

  IF v_count >= 4 THEN
    UPDATE public.rooms SET is_locked = TRUE WHERE id = NEW.room_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_auto_lock_room_on_full ON public.room_members;
CREATE TRIGGER trg_auto_lock_room_on_full
  AFTER INSERT ON public.room_members
  FOR EACH ROW EXECUTE FUNCTION public.auto_lock_room_on_full();

-- 4. Auto-transfer host to earliest remaining member when host leaves
CREATE OR REPLACE FUNCTION public.auto_transfer_host_on_leave()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_host_id UUID;
  v_next_host UUID;
BEGIN
  SELECT host_id INTO v_host_id
  FROM public.rooms
  WHERE id = OLD.room_id;

  IF v_host_id = OLD.user_id THEN
    SELECT user_id INTO v_next_host
    FROM public.room_members
    WHERE room_id = OLD.room_id
    ORDER BY joined_at ASC
    LIMIT 1;

    IF v_next_host IS NOT NULL THEN
      UPDATE public.rooms SET host_id = v_next_host WHERE id = OLD.room_id;
    END IF;
  END IF;

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_auto_transfer_host_on_leave ON public.room_members;
CREATE TRIGGER trg_auto_transfer_host_on_leave
  AFTER DELETE ON public.room_members
  FOR EACH ROW EXECUTE FUNCTION public.auto_transfer_host_on_leave();

-- Enable Realtime for rooms and room_members
ALTER PUBLICATION supabase_realtime ADD TABLE public.rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE public.room_members;

-- ============================================================================
-- 8. STUDYSQUAD COMMON ROOM TABLES, BOOKINGS & AI MODERATION LOGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.campus_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  host_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  room_code TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 4 CHECK (capacity BETWEEN 2 AND 4),
  booked_user_ids UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.common_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'general-campus'
    CHECK (channel IN ('general-campus', 'exam-prep', 'languages-hub', 'squad-finder')),
  content TEXT NOT NULL,
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.moderation_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  flagged_text TEXT NOT NULL,
  reason TEXT NOT NULL,
  confidence REAL NOT NULL DEFAULT 0.95,
  source TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.campus_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.common_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_incidents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Bookings readable by authenticated" ON public.campus_bookings;
CREATE POLICY "Bookings readable by authenticated"
  ON public.campus_bookings FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated can create or update bookings" ON public.campus_bookings;

DROP POLICY IF EXISTS "Common messages readable by authenticated" ON public.common_messages;
CREATE POLICY "Common messages readable by authenticated"
  ON public.common_messages FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Active users can post common messages" ON public.common_messages;
CREATE POLICY "Active users can post common messages"
  ON public.common_messages FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Moderators can delete or pin common messages" ON public.common_messages;
CREATE POLICY "Moderators can delete or pin common messages"
  ON public.common_messages FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('moderator', 'admin')
    )
  );

DROP POLICY IF EXISTS "Moderators read incidents" ON public.moderation_incidents;
CREATE POLICY "Moderators read incidents"
  ON public.moderation_incidents FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('moderator', 'admin')
    )
  );

-- ============================================================================
-- 9. PRIVACY AND PRIVILEGE HARDENING (Dec 2026)
-- Re-runnable and non-destructive: it changes policies and grants, never data.
-- ============================================================================

-- Profiles hold email addresses, so each student reads only their own row.
DROP POLICY IF EXISTS "Profiles viewable by authenticated users" ON public.profiles;
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile"
  ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);

-- Other students see a name card only: no email, role or account status.
CREATE OR REPLACE VIEW public.profile_cards AS
  SELECT id, full_name, avatar_url FROM public.profiles WHERE account_status = 'active';
REVOKE ALL ON public.profile_cards FROM anon;
GRANT SELECT ON public.profile_cards TO authenticated;

-- Students may update their own study fields, but never their role, status or email.
REVOKE UPDATE ON public.profiles FROM authenticated, anon;
GRANT UPDATE (full_name, avatar_url, streak_count, xp_points, total_study_minutes, last_study_date)
  ON public.profiles TO authenticated;

-- Bookings: anyone signed in can read them; only the host creates, edits or removes theirs.
DROP POLICY IF EXISTS "Authenticated can create or update bookings" ON public.campus_bookings;
DROP POLICY IF EXISTS "Hosts create bookings" ON public.campus_bookings;
DROP POLICY IF EXISTS "Hosts update bookings" ON public.campus_bookings;
DROP POLICY IF EXISTS "Hosts delete bookings" ON public.campus_bookings;
CREATE POLICY "Hosts create bookings"
  ON public.campus_bookings FOR INSERT TO authenticated WITH CHECK (auth.uid() = host_id);
CREATE POLICY "Hosts update bookings"
  ON public.campus_bookings FOR UPDATE TO authenticated USING (auth.uid() = host_id) WITH CHECK (auth.uid() = host_id);
CREATE POLICY "Hosts delete bookings"
  ON public.campus_bookings FOR DELETE TO authenticated USING (auth.uid() = host_id);

CREATE INDEX IF NOT EXISTS idx_common_messages_channel_created ON public.common_messages(channel, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_campus_bookings_host ON public.campus_bookings(host_id);
CREATE INDEX IF NOT EXISTS idx_moderation_incidents_user ON public.moderation_incidents(user_id, created_at DESC);

