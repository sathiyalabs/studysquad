# StudySquad — Cozy RPG Library for Sem 1 Scholars

A full-stack collaborative study platform for Semester 1 engineering students featuring a **Daily Quest Planner**, **Sem 1 Syllabus Tracker**, **RPG Progression**, **4-Seat Virtual Library Room** with **Hard Room Lock**, **WebRTC 4-Way Voice Chat**, **Synchronized Squad Pomodoro Timer**, and an integrated **YouTube + Google Study Dock**.

---

## 1. Quick Start (Local Demo Mode)
If you want to preview the full Dashboard and 4-Seat Study Room immediately without Supabase credentials:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. When `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are not set, StudySquad automatically activates **Local Demo Mode** with a clear banner and pre-seeded Sem 1 data (`SEM1-7K2` open room and `LOCKED-4` locked room).

---

## 2. Production Setup (Supabase + Google OAuth)

### Step A: Create Supabase Project & Run Schema
1. Create a new project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard.
3. Paste and run the entire contents of [`supabase/schema.sql`](./supabase/schema.sql).
   - Creates `profiles`, `subjects`, `chapters`, `daily_plans`, `study_sessions`, `rooms`, and `room_members`.
   - Configures strict Row-Level Security (RLS) policies and Realtime publications.
   - Installs PostgreSQL triggers for automatic profile + Sem 1 syllabus seeding, 4-member hard cap, auto-lock on 4th member, and automatic host transfer on leave.

### Step B: Configure Google OAuth 2.0
1. In **Google Cloud Console**, create an OAuth 2.0 Client ID (Web Application).
2. Add your Supabase callback URL as an Authorized Redirect URI:
   `https://<your-project-ref>.supabase.co/auth/v1/callback`
3. In **Supabase Dashboard -> Authentication -> Providers -> Google**, enable Google and paste your Client ID & Client Secret.
4. In **Supabase Dashboard -> Authentication -> URL Configuration**, add:
   - Site URL: `http://localhost:3000` (or your production domain)
   - Redirect URLs: `http://localhost:3000/auth/callback`

### Step C: Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your project keys:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Restart `npm run dev`. Google OAuth, PostgreSQL persistence, Realtime room sync, and WebRTC voice signaling are now live!

---

## 3. Verification Commands

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint
npm test            # Vitest unit & logic suite
npm run build       # Production Next.js build
npm run test:e2e    # Playwright end-to-end suite
```
