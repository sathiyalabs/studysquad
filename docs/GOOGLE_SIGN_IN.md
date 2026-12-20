# Turning on “Continue with Google”

StudySquad’s Google sign-in uses **Supabase Auth** (OAuth 2.0 with PKCE). Google confirms the student’s
email address, Supabase hands the result back to `/auth/callback`, and StudySquad then sets the same
signed session cookie that the email-code sign-in uses. StudySquad never sees a Google password, and no
client secret lives in this repository.

The button stays visible but disabled, with an explanation, until everything below is done.

## What you need

- A Supabase project (the free tier is enough).
- A Google Cloud project where you can create an OAuth client.
- Access to your hosting environment variables (for example Vercel → Project → Settings → Environment Variables).

## 1. Supabase project keys

1. In Supabase, open **Project Settings → API**.
2. Copy the **Project URL** into `NEXT_PUBLIC_SUPABASE_URL`.
3. Copy the **anon public** key into `NEXT_PUBLIC_SUPABASE_ANON_KEY`. (This key is designed to be public;
   the database is protected by the row-level security rules in `supabase/schema.sql`.)

## 2. Google OAuth client

1. In Google Cloud Console, open **APIs & Services → OAuth consent screen**. Choose **External**, add the
   app name “StudySquad”, a support email and your site’s domain. Scopes: `openid`, `email`, `profile`.
2. Open **APIs & Services → Credentials → Create credentials → OAuth client ID**, type **Web application**.
3. **Authorized JavaScript origins:** your site, for example `https://your-domain.example`, and
   `http://localhost:3000` for local testing.
4. **Authorized redirect URIs:** `https://<your-project-ref>.supabase.co/auth/v1/callback`
   (Supabase shows this exact address on its Google provider page).
5. Save, then copy the **Client ID** and **Client secret**.

## 3. Enable Google in Supabase

1. In Supabase, open **Authentication → Providers → Google** and switch it on.
2. Paste the Client ID and Client secret there. The secret stays in Supabase only.
3. Open **Authentication → URL Configuration**:
   - **Site URL:** `https://your-domain.example`
   - **Redirect URLs:** add `https://your-domain.example/auth/callback` and
     `http://localhost:3000/auth/callback`.

## 4. StudySquad environment variables

Set these in your hosting provider (and in `.env.local` for local testing; see `.env.example`):

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | from step 1 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | from step 1 |
| `NEXT_PUBLIC_GOOGLE_SIGN_IN` | `true` |
| `CAMPUS_SESSION_SECRET` | 32+ random characters (see `.env.example`) |
| `NEXT_PUBLIC_SITE_URL` | `https://your-domain.example` |

Redeploy after changing them, because `NEXT_PUBLIC_` values are built into the page.

## 5. Check it

1. Open `/sign-in` and press **Continue with Google**.
2. Pick a Google account. You should land on `/welcome` or `/dashboard`, signed in.
3. If you come back to `/sign-in?error=…`, the message on the page says what failed:
   - `google_not_configured`: `NEXT_PUBLIC_GOOGLE_SIGN_IN` isn’t `true`, or the Supabase keys are missing.
   - `session_not_configured`: `CAMPUS_SESSION_SECRET` is missing or shorter than 32 characters.
   - `google_failed`: usually a redirect URL mismatch in step 2 or 3.

## How it works in the code

- `src/components/auth/GoogleButton.tsx` calls `supabase.auth.signInWithOAuth({ provider: 'google' })`.
- `src/app/auth/callback/route.ts` exchanges the code, checks the account in
  `buildGoogleCampusSession` (`src/lib/google-auth.ts`: Google provider, confirmed email) and sets the
  `studysquad_campus_session` cookie (HTTP-only, SameSite=Lax, Secure on HTTPS, 7 days).
- `src/lib/supabase/middleware.ts` protects `/dashboard`, `/room/*` and `/common-room` with that cookie.
