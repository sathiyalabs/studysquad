'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { sanitizeNextPath } from '@/lib/auth-redirect';
import { useStudyProfile } from '@/lib/study-profile';
import { StudyProfileForm } from '@/components/profile/StudyProfileForm';

export function WelcomeClient() {
  const router = useRouter();
  const params = useSearchParams();
  const nextPath = sanitizeNextPath(params.get('next'), '/dashboard');
  const { profile, loaded, save } = useStudyProfile();

  return (
    <div className="site-card p-6 sm:p-8">
      <p className="site-label text-brand-ink">Step 2 of 2</p>
      <h1 className="mt-2 text-[1.75rem] font-semibold tracking-[-0.03em] text-ink">Where do you study?</h1>
      <p className="mt-2 text-ink-2">
        This labels your profile and helps us suggest books. StudySquad isn’t connected to your college; nothing is shared
        with it.
      </p>
      <div className="mt-8">
        {loaded ? (
          <StudyProfileForm
            initial={profile}
            submitLabel="Save and continue"
            onSubmit={(p) => {
              save(p);
              router.push(nextPath);
            }}
            secondaryAction={
              <Link href={nextPath} className="site-btn site-btn-secondary h-12 px-6 text-base">
                Skip for now
              </Link>
            }
          />
        ) : (
          <div className="h-80 animate-pulse rounded-xl bg-paper-2" aria-hidden="true" />
        )}
      </div>
    </div>
  );
}
