import Link from 'next/link';
import { LogoMark } from '@/components/site/Logo';

export default function NotFound() {
  return (
    <main className="site flex min-h-screen items-center justify-center px-5">
      <div className="max-w-md text-center">
        <LogoMark size={44} className="mx-auto text-ink" />
        <h1 className="site-display mt-6 text-[2.6rem] text-ink">This shelf is empty.</h1>
        <p className="mt-4 text-[1.05rem] leading-7 text-ink-2">We couldn’t find that page. It may have moved, or the link may have a typo.</p>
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
