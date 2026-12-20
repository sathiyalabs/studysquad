# StudySquad — Project Handoff

## Website overhaul (Dec 2026, branch `website-overhaul`)

- **Route groups:** public pages live in `src/app/(site)` (light design from the launch film: paper
  `#f4f2f0`, ink `#141414`, orange dot `#e8590c`). The app (`/dashboard`, `/room/[code]`, `/common-room`)
  lives in `src/app/(app)` with the theme system, command palette and live atmosphere.
- **New pages:** `/` (home), `/library` + `/library/[id]`, `/watch`, `/sign-in`, `/welcome`, `/about`, 404.
- **Library:** `src/config/library-catalog.ts` is the single source for the web library, the 3D shelves
  (`src/config/engineering-books.ts`) and the PDF proxy allow-list. Shelves now hold only real openly
  licensed books (the old shelves named copyrighted textbooks but opened unrelated PDFs).
- **Auth:** any email address works for email codes (not only Gmail). Google sign-in goes through Supabase
  and `/auth/callback` mints the same signed session cookie; see `docs/GOOGLE_SIGN_IN.md`. Protected pages
  redirect to `/sign-in?next=…`.
- **Any college:** `/welcome` saves college/programme/year/subjects in the browser
  (`src/lib/study-profile.ts`). SRM KTR course data is only a labelled sample for SRM KTR students; others
  start empty. The grade predictor is fully editable and saved locally.
- **Honesty fixes:** no invented exam dates, streaks or focus history for new users; demo rooms labelled
  as demo; luxury brand names in the wardrobe replaced with original names.
- **3D:** starting quality is picked per device (`src/lib/three/graphics-tier.ts`) and remembered;
  Smooth renders at up to 1.5× pixel ratio, 4K Studio uses 4096 px shadow maps.

---

**Product:** StudySquad virtual library and shared study spaces.

**Stack:** Next.js 16.5.0 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS, Framer Motion, Three.js WebGLRenderer, WebRTC + Web Audio API, Supabase (with automatic `localStorage` + `BroadcastChannel` multi-tab sync fallback).

---

## 1. Current File Structure (`src/`)

### App Routes (`src/app/`)
- `src/app/page.tsx` — Entry route rendering `<LandingClient />` (3D library background + Gmail OTP entry + 3D avatar preview)
- `src/app/common-room/page.tsx` — Shared StudySquad library rendered via `<PlayableLibraryHall isCommonHall />`
- `src/app/room/[code]/page.tsx` — Private 4-seat 3D Library study room rendered via `<PlayableLibraryHall />` wrapped in `<Suspense>`
- `src/app/dashboard/page.tsx` — 2026 Academic Planner & Telemetry Dashboard inside `<AppShell>`
- `src/app/api/moderate/route.ts` — Server-side AI moderation endpoint
- `src/app/auth/callback/route.ts` — Supabase Google OAuth callback handler
- `src/app/layout.tsx`, `src/app/globals.css`, `src/middleware.ts` — Root layout, theme variables, and auth middleware

### 3D World, Avatars & Audio (`src/components/world/`, `src/lib/three/`, `src/lib/sfx-engine.ts`)
- `src/components/world/LibraryWorld.tsx` — Full-viewport Three.js library world (AgX tone mapping, PCF soft shadows, eight levels, tables, bookshelves, GPU particles, WASD movement + AABB collision sliding, `[E]` Sit/Stand, follow/seated camera, screen-projected table/player labels)
- `src/components/world/AvatarPreview3D.tsx` — Live rotating 3D collectible avatar preview inside the `/` Scholar Entry card
- `src/components/world/PlayableLibraryHall.tsx` — Minimal game HUD, Seated Table Dock (synced Pomodoro, Mic/Deafen, Table Chat/Notes/Study Reader), and slide-over drawers (`Syllabus & Vault`, `SGPA`, `Mod`)
- `src/lib/three/avatar-builder.ts` — Articulated Male/Female 3D avatar builder (styled hair, hoodie, backpack, sneakers, glasses/headphones, speaking halo) + idle/walk/seated procedural animations
- `src/lib/three/library-layout.ts` — Hall bounds, 4 study table specs (`table-1`..`table-4`), 16 seat anchors, and AABB collision solver
- `src/lib/three/library-themes.ts` — 3D lighting, skybox, fog, desk-lamp color, particle mode, and hex-grid configs for all 8 themes
- `src/lib/sfx-engine.ts` — Action-triggered Web Audio API sound effects (footsteps, chair slide/stand, table join chime, UI clicks, and Pomodoro bell)
- `src/lib/world-sync.ts` — Real-time multi-tab (`BroadcastChannel`) + optional Supabase Realtime 3D player position/state sync

### Academic, Moderation & UI Modules
- `src/config/template.config.ts` — StudySquad branding, default monogram emblem, custom logo config
- `src/config/themes.config.ts` & `src/components/ThemeProvider.tsx` — Eight visual themes and selected language elective persistence
- `src/components/BrandStudioPopover.tsx` — Top-left Theme & Brand Studio (8 themes + custom PNG/SVG logo upload)
- `src/components/shell/AppShell.tsx` — Full-bleed `248px` sidebar + `64px` top header shell for `/dashboard`
- `src/components/dashboard/` — `AcademicVaultPanel.tsx`, `DailyPlanPanel.tsx`, `ExamCountdown.tsx`, `SgpaPredictor.tsx`, `SquadLobbyModal.tsx`, `StudyHeatmap.tsx`, `SyllabusTracker.tsx`
- `src/components/room/` — `VoiceEngine.tsx`, `StudyDock.tsx`, `AmbientMixer.tsx`, `LockedRoomScreen.tsx`, `SeatCard.tsx`, `SessionSummaryModal.tsx`, `SquadChat.tsx`, `SquadTimer.tsx`, `StudyTable.tsx`
- `src/lib/` — `ai-moderation.ts`, `common-room-logic.ts`, `demo-store.ts`, `env.ts`, `planner-logic.ts`, `room-logic.ts`, `rpg.ts`, `sgpa-logic.ts`, `types.ts`, `vault-data.ts`, `voice-logic.ts`, `supabase/{client,middleware,server}.ts`

---

## 2. Working Features Summary

- **Supabase & Cross-Tab `BroadcastChannel` Sync:** Automatically uses Supabase Auth/Realtime when configured, and runs seamlessly locally via `localStorage` + `BroadcastChannel` (`studysquad_realtime_v1` for rooms/chat/moderation and `studysquad_world_<roomCode>` for 25Hz 3D avatar coordinates, rotation, seated state, and speaking status).
- **Course Catalog & Language Electives:** Course metadata, selectable language electives, curated study resources, and local PDF/PPT viewer.
- **SGPA & Grade Predictor:** Course-weighted score calculation, configurable assessment weights, language electives, and non-credit course tracking.
- **3D Library (Common Room) & Private Rooms:** Playable 3D hall with WASD movement, `[E]` chair sitting at four-seat tables, table-scoped WebRTC voice + VAD speaking halo, synced Pomodoro timer, Table Chat & Scratchpad.
- **Group Moderator Drawer & AI Auto-Disqualification:** `/api/moderate` + instant leetspeak/profanity classifier (`moderateContent`) in table chat, common room chat, and room names; automatically flags incidents, sets `account_status: 'disqualified'`, renders `DisqualifiedScreen` with moderator reinstatement, and logs incidents in the Moderator Command drawer.

---

## 3. Environment Variables (`src/lib/env.ts`)

| Variable | Purpose | Required? |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL for live Auth/DB/Realtime | Optional (auto-falls back to local + `BroadcastChannel` mode if unset) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous public key | Optional (auto-falls back if unset) |
| `NEXT_PUBLIC_TURN_URLS` | Comma-separated TURN server URLs for strict college/mobile NATs | Optional (defaults to Google STUN servers) |
| `NEXT_PUBLIC_TURN_USERNAME` | TURN server username | Optional |
| `NEXT_PUBLIC_TURN_CREDENTIAL` | TURN server credential/password | Optional |

---

## 4. Current Verification & Build Status

All checks ran cleanly after the final edit:
- **Typecheck (`npm.cmd run typecheck`):** Passed (`0` errors)
- **Lint (`npm.cmd run lint`):** Passed (`0` errors, `0` warnings)
- **Unit Tests (`npm.cmd test` — Vitest):** `5` test files, `17` tests passed (`room`, `voice`, `middleware`, `planner`, `flagship`)
- **Production Build (`npm.cmd run build`):** Passed (all routes `/`, `/common-room`, `/dashboard`, `/room/[code]`, `/api/moderate`, `/auth/callback` compiled cleanly)
- **Playwright E2E (`npx.cmd playwright test --reporter=list`):** `1 passed (2.6m)` with `0` console errors and `0` page errors; verified 3D login & avatar creator, WASD movement, `[E]` sitting, table chat, 3D theme switching, SGPA drawer, multi-tab sync, AI auto-disqualification/reinstatement, and `1440x900` screenshots in `audit-screenshots/3d-library/`.
