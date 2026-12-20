'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { SITE_NAV } from '@/config/site.config';
import { useSessionStatus } from '@/lib/use-session-status';
import { Logo } from './Logo';

function isActive(pathname: string, href: string) {
  if (href.startsWith('/#')) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  const session = useSessionStatus();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const [lastPath, setLastPath] = useState(pathname);

  // Close the mobile menu after navigating.
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  const signedIn = session === 'signed-in';

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors ${
        scrolled || open
          ? 'border-line bg-paper/95 backdrop-blur-md'
          : 'border-transparent bg-paper'
      }`}
    >
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {SITE_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(pathname, item.href) ? 'page' : undefined}
              className="whitespace-nowrap border-y-2 border-transparent px-3 py-2 text-[1rem] font-medium text-ink-2 transition-colors hover:text-ink hover:border-b-line aria-[current=page]:border-b-brand aria-[current=page]:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {signedIn ? (
            <Link href="/dashboard" className="site-btn site-btn-primary">
              Open your desk
            </Link>
          ) : (
            <>
              <Link href="/sign-in" className="site-btn site-btn-secondary">
                Sign in
              </Link>
              <Link href="/sign-in?mode=join" className="site-btn site-btn-primary">
                Join free
              </Link>
            </>
          )}
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-card text-ink lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {open && (
        <div
          id="mobile-menu"
          className="fixed inset-x-0 top-[68px] bottom-0 z-40 overflow-y-auto border-t border-line bg-paper px-5 pb-10 pt-4 lg:hidden"
        >
          <nav aria-label="Main" className="flex flex-col">
            {SITE_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(pathname, item.href) ? 'page' : undefined}
                className="flex min-h-14 items-center border-b border-line font-display text-xl font-semibold text-ink aria-[current=page]:text-brand-ink"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-6 flex flex-col gap-3">
            {signedIn ? (
              <Link href="/dashboard" className="site-btn site-btn-primary w-full">
                Open your desk
              </Link>
            ) : (
              <>
                <Link href="/sign-in?mode=join" className="site-btn site-btn-primary w-full">
                  Join free
                </Link>
                <Link href="/sign-in" className="site-btn site-btn-secondary w-full">
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
