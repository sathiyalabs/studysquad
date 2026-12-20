import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SignInClient } from '@/components/auth/SignInClient';
import { sanitizeNextPath } from '@/lib/auth-redirect';
import { headers } from 'next/headers';
import { isGoogleSignInEnabled } from '@/lib/google-auth';
import { hasCampusMailCredentials } from '@/lib/campus-mailer';
import { hasCampusSessionSecret } from '@/lib/campus-otp';

function isLocalHost(host: string | null): boolean {
  const name = (host ?? '').split(':')[0].toLowerCase();
  return name === 'localhost' || name === '127.0.0.1' || name === '[::1]';
}

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to StudySquad, or try it as a guest.',
  robots: { index: false },
};

interface Props {
  searchParams: Promise<{ next?: string; error?: string; mode?: string }>;
}

async function SignInContent({ searchParams }: Props) {
  const params = await searchParams;
  const local = isLocalHost((await headers()).get('host'));
  return (
    <SignInClient
      nextPath={sanitizeNextPath(params.next, '/dashboard')}
      googleEnabled={isGoogleSignInEnabled()}
      initialError={params.error ?? null}
      mode={params.mode === 'join' ? 'join' : 'sign-in'}
      emailEnabled={hasCampusMailCredentials() || local}
      guestEnabled={hasCampusSessionSecret(local)}
    />
  );
}

export default function SignInPage(props: Props) {
  return (
    <div className="site-grid-bg">
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 md:py-16">
        <Suspense fallback={<div className="site-card mx-auto h-[540px] max-w-md animate-pulse" aria-hidden="true" />}>
          <SignInContent {...props} />
        </Suspense>
      </div>
    </div>
  );
}
