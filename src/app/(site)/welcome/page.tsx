import type { Metadata } from 'next';
import { Suspense } from 'react';
import { WelcomeClient } from './WelcomeClient';

export const metadata: Metadata = {
  title: 'Where do you study?',
  robots: { index: false },
};

export default function WelcomePage() {
  return (
    <div className="bg-[radial-gradient(ellipse_at_top,#e6e8ee,transparent_70%)]">
      <div className="mx-auto max-w-2xl px-5 py-10 sm:px-8 md:py-16">
        <Suspense fallback={<div className="site-card h-[600px] animate-pulse" aria-hidden="true" />}>
          <WelcomeClient />
        </Suspense>
      </div>
    </div>
  );
}
