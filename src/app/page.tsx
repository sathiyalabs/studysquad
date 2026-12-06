import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/env';
import { createClient } from '@/lib/supabase/server';
import { LandingClient } from '@/components/LandingClient';

interface HomePageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

async function HomeContent({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const configured = isSupabaseConfigured();
  const nextPath = params.next && params.next.startsWith('/') ? params.next : '/dashboard';

  if (configured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      redirect(nextPath);
    }
  }

  return (
    <LandingClient
      isConfigured={configured}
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
