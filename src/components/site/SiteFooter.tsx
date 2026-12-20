import Link from 'next/link';
import { SITE } from '@/config/site.config';
import { LogoMark } from './Logo';
import { WovenBand } from './WovenBand';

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
      { href: '/dashboard', label: 'Your desk' },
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
    <footer className="site-on-night bg-night text-white">
      <WovenBand />
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.3fr_repeat(3,1fr)]">
          <div>
            <div className="flex items-center gap-2 text-white">
              <LogoMark size={26} />
              <span className="font-display text-xl font-semibold">StudySquad</span>
            </div>
            <p className="mt-3 max-w-xs text-[0.95rem] leading-7 text-white/75">
              A free study space for students at every college in India.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h2 className="text-[0.95rem] font-semibold text-brand">{col.title}</h2>
              <ul className="mt-3 space-y-1">
                {col.links.map((l) => (
                  <li key={l.href}>
                    {'external' in l && l.external ? (
                      <a
                        href={l.href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-10 items-center text-[0.95rem] text-white/80 hover:text-white hover:underline"
                      >
                        {l.label}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ) : (
                      <Link
                        href={l.href}
                        className="inline-flex min-h-10 items-center text-[0.95rem] text-white/80 hover:text-white hover:underline"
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
        <div className="mt-12 flex flex-col gap-2 border-t border-white/15 pt-6 text-sm text-white/60 sm:flex-row sm:items-center sm:justify-between">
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
