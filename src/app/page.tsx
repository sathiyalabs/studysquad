import { Suspense } from 'react';
import { LandingClient } from '@/components/LandingClient';
import { sanitizeNextPath } from '@/lib/auth-redirect';

interface HomePageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

async function HomeContent({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const nextPath = sanitizeNextPath(params.next);

  return (
    <LandingClient
      nextPath={nextPath}
      authError={params.error ?? null}
    />
  );
}

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0E0C0A]" />}>
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}
