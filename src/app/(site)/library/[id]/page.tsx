import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, BookOpen, Info } from 'lucide-react';
import {
  KIND_SINGULAR,
  LEVEL_LABELS,
  LIBRARY_RESOURCES,
  SUBJECT_LABELS,
  getResourceById,
  type LibraryResource,
  type ResourceSection,
} from '@/config/library-catalog';
import { BookCover } from '@/components/library/BookCover';
import { LicenseBadge, ResourceCard } from '@/components/library/ResourceCard';
import { PracticeQuestions } from '@/components/library/PracticeQuestions';
import { RecordResourceVisit } from '@/components/library/RecordResourceVisit';

interface Props {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return LIBRARY_RESOURCES.map((r) => ({ id: r.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const r = getResourceById(id);
  if (!r) return { title: 'Not found' };
  return { title: r.title, description: r.summary };
}

function Section({ section }: { section: ResourceSection }) {
  const blocks: React.ReactNode[] = [];
  let bullets: string[] = [];
  const flush = (key: string) => {
    if (bullets.length) {
      blocks.push(
        <ul key={key}>
          {bullets.map((b) => (
            <li key={b}>{renderInline(b)}</li>
          ))}
        </ul>
      );
      bullets = [];
    }
  };
  section.body.forEach((line, i) => {
    if (line.startsWith('- ')) {
      bullets.push(line.slice(2));
      return;
    }
    flush(`ul-${i}`);
    if (line.startsWith('```')) {
      blocks.push(
        <pre key={i}>
          <code>{line.replace(/^```\n?/, '').replace(/\n?```$/, '')}</code>
        </pre>
      );
    } else {
      blocks.push(<p key={i}>{renderInline(line)}</p>);
    }
  });
  flush('ul-end');
  return (
    <section>
      <h2>{section.heading}</h2>
      {blocks}
    </section>
  );
}

/** Turns `code` spans into <code>. Nothing else is interpreted. */
function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, i) =>
    part.startsWith('`') && part.endsWith('`') ? <code key={i}>{part.slice(1, -1)}</code> : part
  );
}

function Facts({ r }: { r: LibraryResource }) {
  const rows: [string, React.ReactNode][] = [
    ['Type', KIND_SINGULAR[r.kind]],
    ['Level', LEVEL_LABELS[r.level]],
    ['Subjects', r.subjects.map((s) => SUBJECT_LABELS[s]).join(', ')],
    [
      'Licence',
      r.license.url ? (
        <a href={r.license.url} target="_blank" rel="noreferrer" className="site-link">
          {r.license.name}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ) : (
        r.license.name
      ),
    ],
    [
      'Source',
      r.source.url.startsWith('/') ? (
        r.source.name
      ) : (
        <a href={r.source.url} target="_blank" rel="noreferrer" className="site-link">
          {r.source.name}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ),
    ],
  ];
  return (
    <dl className="divide-y divide-line">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[92px_1fr] gap-3 py-3 text-[0.95rem]">
          <dt className="text-muted">{k}</dt>
          <dd className="text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function ResourcePage({ params }: Props) {
  const { id } = await params;
  const r = getResourceById(id);
  if (!r) notFound();

  const related = LIBRARY_RESOURCES.filter(
    (o) => o.id !== r.id && o.subjects.some((s) => r.subjects.includes(s))
  ).slice(0, 3);

  const external = r.readUrl && !r.readUrl.startsWith('/');
  const actionLabel =
    r.kind === 'course' ? 'Open the course site' : r.format === 'pdf' ? 'Read the PDF at its source' : 'Read at the source';

  return (
    <article className="mx-auto max-w-6xl px-5 pb-24 pt-8 sm:px-8 md:pt-12">
      <RecordResourceVisit id={r.id} />
      <Link href="/library" className="inline-flex min-h-11 items-center gap-2 text-[0.98rem] font-medium text-ink-2 hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to the library
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <div className="grid gap-7 md:grid-cols-[168px_1fr] md:items-start">
            <BookCover resource={r} className="w-[132px] md:w-[168px]" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <LicenseBadge resource={r} />
                {r.sample && (
                  <span className="inline-flex items-center rounded-md bg-madder-soft px-2 py-0.5 text-[0.82rem] font-medium text-madder">
                    Sample content
                  </span>
                )}
              </div>
              <h1 className="site-display mt-4 text-[2.3rem] text-ink sm:text-[2.9rem]">{r.title}</h1>
              <p className="mt-3 text-[1.1rem] text-ink-2">{r.authors.join(', ')}</p>
            </div>
          </div>
          <p className="mt-8 max-w-2xl text-[1.12rem] leading-8 text-ink-2">{r.summary}</p>

          {external && (
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a href={r.readUrl} target="_blank" rel="noreferrer" className="site-btn site-btn-primary h-[50px] px-6 text-[1.02rem]">
                {actionLabel}
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              {r.readerPdfUrl && (
                <Link href="/sign-in?next=/common-room" className="site-btn site-btn-secondary h-[50px] px-6 text-[1.02rem]">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  Read it in the 3D library
                </Link>
              )}
            </div>
          )}

          {r.license.kind === 'free-to-read' && (
            <p className="mt-6 flex max-w-2xl items-start gap-2 rounded-xl border border-line bg-card p-4 text-[0.95rem] leading-7 text-ink-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              The author or publisher shares this for free on their own site but keeps all rights. StudySquad only links to
              it and never stores a copy.
            </p>
          )}
          {r.license.kind === 'public-domain' && (
            <p className="mt-6 flex max-w-2xl items-start gap-2 rounded-xl border border-line bg-card p-4 text-[0.95rem] leading-7 text-ink-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              Project Gutenberg lists this book as public domain in the USA. Copyright terms differ between countries, so
              check the rules where you live before sharing copies.
            </p>
          )}

          {r.sections && (
            <div className="site-prose mt-10 max-w-2xl">
              {r.sections.map((s) => (
                <Section key={s.heading} section={s} />
              ))}
            </div>
          )}

          {r.questions && (
            <div className="mt-10 max-w-2xl">
              <PracticeQuestions questions={r.questions} resourceId={r.id} />
            </div>
          )}
        </div>

        <aside className="h-fit space-y-5 lg:sticky lg:top-24">
          <div className="site-card p-5">
            <h2 className="site-title text-[1.15rem] text-ink">About this item</h2>
            <div className="mt-2">
              <Facts r={r} />
            </div>
          </div>
          {r.sample && (
            <p className="rounded-xl border border-line bg-card p-4 text-[0.95rem] leading-7 text-ink-2">
              StudySquad wrote this sample to show how notes and practice sets work. Check anything important against your
              own course material.
            </p>
          )}
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-20 border-t border-line pt-12" aria-labelledby="related-heading">
          <h2 id="related-heading" className="site-display text-[1.9rem] text-ink">
            More on {SUBJECT_LABELS[r.subjects[0]].toLowerCase()}
          </h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((o) => (
              <ResourceCard key={o.id} resource={o} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
