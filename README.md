# StudySquad | The Library

A shared 3D study space with live study tables, open textbooks, and academic tools.

## Local development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Without a mail provider, localhost displays a temporary OTP helper; the code is also written to the server log. This fallback is restricted to localhost and disabled in production.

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

Supabase Realtime is optional. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to enable cross-device synchronization; local tabs synchronize without them.

## Verification

```bash
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:e2e
```
