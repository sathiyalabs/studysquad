import Link from 'next/link';
import { LogoMark } from '@/components/site/Logo';

export default function NotFound() {
  return (
    <main className="site flex min-h-screen items-center justify-center px-5">
      <div className="max-w-md text-center">
        <LogoMark size={44} className="mx-auto text-ink" />
        <p className="site-label mt-6 text-brand-ink">Page not found</p>
        <h1 className="site-display mt-3 text-4xl text-ink">This shelf is empty.</h1>
        <p className="mt-4 leading-7 text-ink-2">The page may have moved, or the link has a typo.</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/" className="site-btn site-btn-primary h-12 px-6">
            Go to the home page
          </Link>
          <Link href="/library" className="site-btn site-btn-secondary h-12 px-6">
            Browse the library
          </Link>
        </div>
      </div>
    </main>
  );
}
