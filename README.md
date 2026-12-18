# StudySquad | The Library

A shared 3D study space with live study tables, open textbooks, and academic tools.

## Local development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. If no mail provider is configured, local development displays a temporary OTP helper and writes the code to the server log. This fallback is restricted to localhost and is disabled in production.

## Email OTP configuration

Set these in `.env.local` for real Gmail delivery:

```env
CAMPUS_SESSION_SECRET=<random secret of at least 32 characters>
GMAIL_USER=<gmail address>
GMAIL_APP_PASSWORD=<gmail app password>
```

Generate a session secret with:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Gmail SMTP is used first; `RESEND_API_KEY` and optionally `RESEND_FROM_EMAIL` can be set as a fallback. Production requires a configured mail provider and session secret.

Set `GEMINI_API_KEY` to add Gemini classification to `/api/moderate`; without it only the built-in word filter runs.

Supabase Realtime is optional. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to enable cross-device synchronization; local tabs synchronize without them.

## Verification

```bash
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:e2e
```
