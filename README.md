# StudySquad

**Study together, from any campus.** StudySquad is a free study space for college students: a quiet
3D library with four-seat tables, an exam and syllabus planner, a grade predictor, and a library of open
textbooks, notes, practice questions and public-domain reading.

[Watch the 47-second launch film](public/media/studysquad-launch-film.mp4) · Quietly brilliant.

## What’s inside

| Page | What it does |
| --- | --- |
| `/` | What StudySquad is, its features, the reading library, FAQ |
| `/library`, `/library/[id]` | Searchable, filterable library. Every item shows its source and licence |
| `/watch` | The approved launch film with a scene-by-scene description |
| `/sign-in` | Continue with Google (when configured) or a one-time email code |
| `/welcome` | Pick your college (or add your own), programme, year and subjects |
| `/dashboard` | Exam countdowns, daily plan, syllabus tracker, grade predictor, focus log |
| `/common-room`, `/room/[code]` | The 3D library and private four-seat study rooms |
| `/about` | Sources, the college list, privacy and open source |

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without an email service, local development shows the sign-in code on
the page and in the server log. This only works on localhost.

Copy `.env.example` to `.env.local` to configure email codes, Supabase, Google sign-in and the rest.

## Configuration

- **Session secret (required in production):** `CAMPUS_SESSION_SECRET`, 32+ random characters. It signs both real sign-ins and guest visits.
- **Guest visits:** with only the session secret set, visitors can use everything as a guest. A guest gets a signed cookie and a `@guest.invalid` placeholder address, and their work stays in their own browser. Email codes and Google sign-in appear once their keys are added.
- **Email codes:** `GMAIL_USER` + `GMAIL_APP_PASSWORD` (a Gmail app password), or `RESEND_API_KEY`.
- **Google sign-in:** follow [docs/GOOGLE_SIGN_IN.md](docs/GOOGLE_SIGN_IN.md). Until it’s set up the
  button explains that it isn’t switched on, and email codes keep working.
- **Supabase (optional):** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Run
  `supabase/schema.sql` once. It's safe to run again: it only creates what's missing and updates policies, never data. Each student can read only their own profile row; others see a name card through the `profile_cards` view. Without Supabase everything is saved in the browser.
- **Launch film:** served from `public/media/`. Set `NEXT_PUBLIC_LAUNCH_FILM_URL` to serve it from a CDN.

## Adding books, notes and colleges

- Library resources: `src/config/library-catalog.ts`, see [docs/ADDING_RESOURCES.md](docs/ADDING_RESOURCES.md).
  Only openly licensed, public-domain, free-to-read (linked) or original material.
- Colleges: `src/config/institutions.ts` (names only; no affiliation implied).
- Grade predictor starting lists: `SGPA_PRESETS` in `src/lib/sgpa-logic.ts`.

## Checks

```bash
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:e2e   # set PLAYWRIGHT_CHROMIUM_PATH to use a local Chromium
```
