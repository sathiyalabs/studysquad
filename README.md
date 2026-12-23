# StudySquad

[![CI](https://github.com/sathiyalabs/studysquad/actions/workflows/ci.yml/badge.svg)](https://github.com/sathiyalabs/studysquad/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**A quiet 3D library where college students study together.** Walk in, sit at a four-seat table with friends, keep a shared Pomodoro, talk over voice, and read open textbooks. It runs in the browser, including on phones.

[**Open the live app →**](https://studysquad-zeta.vercel.app)

![StudySquad landing page with the 3D library](docs/screenshots/landing.jpg)

## Why I built it

Most "study together" apps are a video call with a to-do list attached. I wanted the feeling of studying in a real library with friends: you can see who's at your table, who's talking, and how long the session has left. StudySquad is built for college students across India, in English for now.

## What you can do

- **Study at a table.** Walk around a playable 3D library (WASD), press `E` to sit at one of four-seat tables, and join that table's chat, notes and voice.
- **Talk to your table.** Table-scoped WebRTC voice with a speaking indicator, push-to-talk and a listen-only fallback.
- **Stay in sync.** A shared Pomodoro timer and live player positions are synced across devices with Supabase Realtime, and across tabs with `BroadcastChannel` when Supabase isn't configured.
- **Plan for exams.** An SGPA predictor with configurable assessment weights, exam countdowns, a daily plan and a study heatmap.
- **Read without leaving.** Open textbooks and an in-app PDF reader.
- **Stay safe.** Chat and room names go through a moderation check, with moderator tools to review and reinstate.

## How it's built

| Layer | Choice |
| --- | --- |
| App | Next.js (App Router) · React 19 · TypeScript · Tailwind CSS |
| 3D world | Three.js with PBR textures, Draco-compressed avatar models and AABB collision |
| Realtime | Supabase Realtime, with a `localStorage` + `BroadcastChannel` fallback for local multi-tab sync |
| Voice | WebRTC mesh per table with Web Audio voice-activity detection |
| Auth | Email one-time codes: hashed, 5-minute expiry, 5 attempts, 30-second resend cooldown, constant-time comparison, `httpOnly` session cookies |
| Validation | Zod on API inputs |

Where to look first:

| Path | What's there |
| --- | --- |
| [`src/components/world/`](src/components/world) | The 3D library, avatars, camera and seating |
| [`src/lib/world-sync.ts`](src/lib/world-sync.ts) | Player position and state sync across tabs and devices |
| [`src/lib/campus-otp.ts`](src/lib/campus-otp.ts) | One-time code generation, hashing and verification |
| [`src/lib/sgpa-logic.ts`](src/lib/sgpa-logic.ts) | SGPA calculation, hardened against non-finite inputs |
| [`src/app/api/`](src/app/api) | Auth, moderation and book proxy routes |

## Run it locally

Requires Node.js 22+.

```bash
git clone https://github.com/sathiyalabs/studysquad.git
cd studysquad
npm ci
npm run dev
```

Open http://localhost:3000. Without a mail provider, local development shows a temporary one-time-code helper and writes the code to the server log. That fallback only works on localhost and is disabled in production.

<details>
<summary>Environment variables</summary>

Set these in `.env.local`:

```env
# Required in production
CAMPUS_SESSION_SECRET=<random secret, 32+ characters>
GMAIL_USER=<gmail address>
GMAIL_APP_PASSWORD=<gmail app password>

# Optional: fallback mail provider
RESEND_API_KEY=
RESEND_FROM_EMAIL=

# Optional: Gemini classification for /api/moderate (word filter only without it)
GEMINI_API_KEY=

# Optional: cross-device sync (local tabs sync without these)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

# Optional: TURN servers for strict college or mobile networks
NEXT_PUBLIC_TURN_URLS=
NEXT_PUBLIC_TURN_USERNAME=
NEXT_PUBLIC_TURN_CREDENTIAL=
```

Generate a session secret:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

</details>

## Tests

```bash
npm run typecheck   # TypeScript, no emit
npm run lint        # ESLint
npm test            # 46 Vitest unit tests: rooms, voice, sync, SGPA, planner, middleware
npm run test:e2e    # Playwright: sign-in, movement, seating, chat, multi-tab sync
npm run build
```

Every push runs type check, lint, unit tests and a production build in GitHub Actions.

## License

[MIT](LICENSE) © Sathiya Narayanan L
