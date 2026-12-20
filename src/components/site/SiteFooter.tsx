import Link from 'next/link';
import { SITE } from '@/config/site.config';
import { LogoMark } from './Logo';

const COLUMNS = [
  {
    title: 'Study',
    links: [
      { href: '/library', label: 'Library' },
      { href: '/library?kind=notes', label: 'Notes and revision' },
      { href: '/library?kind=practice', label: 'Practice questions' },
      { href: '/library?kind=reading', label: 'Fiction and reading' },
    ],
  },
  {
    title: 'StudySquad',
    links: [
      { href: '/#features', label: 'Features' },
      { href: '/watch', label: 'Watch the film' },
      { href: '/sign-in', label: 'Sign in' },
      { href: '/dashboard', label: 'Dashboard' },
    ],
  },
  {
    title: 'About',
    links: [
      { href: '/about', label: 'About and sources' },
      { href: '/about#institutions', label: 'Colleges and universities' },
      { href: '/about#privacy', label: 'Privacy' },
      { href: SITE.repoUrl, label: 'Source code on GitHub', external: true },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-paper-2/60">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.3fr_repeat(3,1fr)]">
          <div>
            <div className="flex items-center gap-2 text-ink">
              <LogoMark size={26} />
              <span className="text-lg font-semibold tracking-[-0.03em]">StudySquad</span>
            </div>
            <p className="mt-3 max-w-xs text-sm leading-6 text-muted">
              A free study space for students at any college or university.{' '}
              <span className="text-ink">{SITE.tagline}</span>
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h2 className="site-label text-muted">{col.title}</h2>
              <ul className="mt-3 space-y-1">
                {col.links.map((l) => (
                  <li key={l.href}>
                    {'external' in l && l.external ? (
                      <a
                        href={l.href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-9 items-center text-sm text-ink-2 hover:text-ink hover:underline"
                      >
                        {l.label}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ) : (
                      <Link
                        href={l.href}
                        className="inline-flex min-h-9 items-center text-sm text-ink-2 hover:text-ink hover:underline"
                      >
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col gap-2 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            StudySquad v{SITE.version}. An independent student project, not affiliated with any
            college or university.
          </p>
          <p>Textbooks and books belong to their authors. Each one lists its source and licence.</p>
        </div>
      </div>
    </footer>
  );
}
