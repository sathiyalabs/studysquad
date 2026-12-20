import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE } from '@/config/site.config';
import { INSTITUTIONS } from '@/config/institutions';
import { LIBRARY_RESOURCES, LICENSE_KIND_LABELS, type LicenseKind } from '@/config/library-catalog';

export const metadata: Metadata = {
  title: 'About and sources',
  description: 'Who makes StudySquad, where the library’s books come from, how the college list works and what we store.',
};

const TOC = [
  { id: 'about', label: 'About StudySquad' },
  { id: 'sources', label: 'Where the books come from' },
  { id: 'institutions', label: 'Colleges and universities' },
  { id: 'privacy', label: 'What we store' },
  { id: 'open-source', label: 'Open source' },
] as const;

export default function AboutPage() {
  const counts = LIBRARY_RESOURCES.reduce<Record<LicenseKind, number>>(
    (acc, r) => ({ ...acc, [r.license.kind]: acc[r.license.kind] + 1 }),
    { open: 0, 'public-domain': 0, 'free-to-read': 0, original: 0 }
  );

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-10 sm:px-8 md:pt-14">
      <header className="max-w-3xl">
        <p className="site-label text-brand-ink">About</p>
        <h1 className="site-display mt-3 text-4xl text-ink sm:text-5xl">Made by a student, for students.</h1>
      </header>

      <div className="mt-12 grid gap-12 lg:grid-cols-[220px_1fr]">
        <nav aria-label="On this page" className="h-fit lg:sticky lg:top-24">
          <p className="site-label text-muted">On this page</p>
          <ul className="mt-3 space-y-1 border-l border-line">
            {TOC.map((t) => (
              <li key={t.id}>
                <a href={`#${t.id}`} className="-ml-px flex min-h-10 items-center border-l border-transparent pl-4 text-sm text-ink-2 hover:border-ink hover:text-ink">
                  {t.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="site-prose max-w-2xl [&>section]:scroll-mt-24 [&>section+section]:mt-14">
          <section id="about">
            <h2 className="!mt-0">About StudySquad</h2>
            <p>
              StudySquad started as a first-year engineering student’s project: a calm place to study with friends,
              without the noise of a group chat. It combines a shared 3D library with four-seat tables, an exam and
              syllabus planner, a grade predictor and a reading library.
            </p>
            <p>
              StudySquad is an independent project. It is not run by, partnered with or endorsed by any college,
              university or publisher.
            </p>
          </section>

          <section id="sources">
            <h2>Where the books come from</h2>
            <p>The library only lists material that may be shared or linked legally. There are four kinds:</p>
            <ul>
              <li>
                <strong>{LICENSE_KIND_LABELS.open}</strong> ({counts.open}): textbooks and course materials released under licences such as
                Creative Commons or the GNU Free Documentation License. These can be read inside the 3D library, streamed
                from the publisher’s own site.
              </li>
              <li>
                <strong>{LICENSE_KIND_LABELS['public-domain']}</strong> ({counts['public-domain']}): classic books whose
                copyright has expired in the USA, linked at Project Gutenberg. Copyright terms vary by country.
              </li>
              <li>
                <strong>{LICENSE_KIND_LABELS['free-to-read']}</strong> ({counts['free-to-read']}): books and course sites
                that their authors or institutions share free online but don’t openly license. StudySquad links to them
                and never stores copies.
              </li>
              <li>
                <strong>{LICENSE_KIND_LABELS.original}</strong> ({counts.original}): short notes and practice sets written
                for StudySquad, marked as samples. They are released under CC BY 4.0.
              </li>
            </ul>
            <p>
              Every item shows its author, source and licence. StudySquad never uploads copyrighted books. If you think an
              entry is wrong, please{' '}
              <a href={`${SITE.repoUrl}/issues`} target="_blank" rel="noreferrer">
                open an issue on GitHub
              </a>{' '}
              and it will be fixed or removed.
            </p>
          </section>

          <section id="institutions">
            <h2>Colleges and universities</h2>
            <p>
              When you sign up you can pick your college from a list of {INSTITUTIONS.length} names, or type your own. The
              list holds names, cities and countries only, taken from each institution’s public name. It doesn’t mean the
              institution uses, approves of or knows about StudySquad.
            </p>
            <p>
              Course details differ between colleges, so the grade predictor starts from a clearly labelled sample (SRM
              KTR first-year B.Tech, compiled by the StudySquad author) and lets you edit every course, credit and weight.
              Always check against your official syllabus.
            </p>
            <p>
              To add a college to the list, edit <code>src/config/institutions.ts</code> in the repository.
            </p>
          </section>

          <section id="privacy">
            <h2>What we store</h2>
            <ul>
              <li>
                <strong>To sign you in:</strong> your name and email address go into a signed session cookie that lasts
                seven days. Email codes expire after five minutes.
              </li>
              <li>
                <strong>Google sign-in:</strong> when it is switched on, Google confirms your email address through
                Supabase Auth. StudySquad never sees your Google password.
              </li>
              <li>
                <strong>Your plans, marks, college and avatar:</strong> saved in your own browser. If the site owner
                connects a Supabase database, your planner data is stored there instead, protected by row-level security.
              </li>
              <li>
                <strong>Chat and voice:</strong> table chat is checked by an automatic moderation filter. Voice goes
                directly between the people at your table (WebRTC) and isn’t recorded.
              </li>
            </ul>
            <p>
              To remove what’s stored in your browser, sign out and clear this site’s data in your browser settings.
            </p>
          </section>

          <section id="open-source">
            <h2>Open source</h2>
            <p>
              The code is on{' '}
              <a href={SITE.repoUrl} target="_blank" rel="noreferrer">
                GitHub
              </a>
              . The launch film, the hexagon mark and the StudySquad name belong to the project’s author.
            </p>
            <p>
              <Link href="/library">Browse the library</Link> or <Link href="/sign-in?mode=join">join free</Link>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
