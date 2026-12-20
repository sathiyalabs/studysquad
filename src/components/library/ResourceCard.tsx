import Link from 'next/link';
import { BookOpen, FileText, GraduationCap, ListChecks, NotebookPen } from 'lucide-react';
import {
  KIND_SINGULAR,
  LEVEL_LABELS,
  LICENSE_KIND_LABELS,
  SUBJECT_LABELS,
  type LibraryResource,
  type ResourceKind,
} from '@/config/library-catalog';

const KIND_ICON: Record<ResourceKind, typeof BookOpen> = {
  textbook: BookOpen,
  notes: NotebookPen,
  practice: ListChecks,
  reading: FileText,
  course: GraduationCap,
};

// Each kind of item gets the spine colour of a book on the shelf: indigo textbooks, leaf-green
// notes, turmeric practice, madder reading and slate courses.
export const KIND_SPINE: Record<ResourceKind, string> = {
  textbook: '#1c2747',
  notes: '#2d6a52',
  practice: '#e8a831',
  reading: '#a63a2c',
  course: '#56607e',
};

const KIND_TEXT: Record<ResourceKind, string> = {
  textbook: 'text-ink',
  notes: 'text-ok',
  practice: 'text-brand-ink',
  reading: 'text-madder',
  course: 'text-muted',
};

export function LicenseBadge({ resource }: { resource: LibraryResource }) {
  const tone =
    resource.license.kind === 'open' || resource.license.kind === 'original'
      ? 'border-[#b7d6c6] bg-ok-soft text-ok'
      : resource.license.kind === 'public-domain'
        ? 'border-[#c3cade] bg-[#eceff6] text-ink'
        : 'border-line bg-paper text-muted';
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[0.82rem] font-medium ${tone}`}>
      {LICENSE_KIND_LABELS[resource.license.kind]}
    </span>
  );
}

/** A catalogue card: a coloured spine for the kind of item, the title set like a book title. */
export function ResourceCard({ resource, headingLevel = 3 }: { resource: LibraryResource; headingLevel?: 2 | 3 }) {
  const Icon = KIND_ICON[resource.kind];
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <article className="group relative flex h-full overflow-hidden rounded-xl border border-line bg-card transition-[box-shadow,border-color] duration-200 hover:border-[#b9bfcd] hover:shadow-[0_14px_34px_-18px_rgba(18,26,51,0.35)]">
      <span aria-hidden="true" className="w-2 shrink-0" style={{ background: KIND_SPINE[resource.kind] }} />
      <div className="flex min-w-0 flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-3 text-[0.88rem]">
          <span className={`inline-flex items-center gap-1.5 font-semibold ${KIND_TEXT[resource.kind]}`}>
            <Icon className="h-4 w-4" aria-hidden="true" />
            {KIND_SINGULAR[resource.kind]}
          </span>
          <span className="text-muted">{LEVEL_LABELS[resource.level]}</span>
        </div>
        <Heading className="site-title mt-3 text-[1.22rem] text-ink">
          <Link href={`/library/${resource.id}`} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-brand focus-visible:after:[outline-style:solid]">
            {resource.title}
          </Link>
        </Heading>
        <p className="mt-1 text-[0.92rem] text-muted">{resource.authors.join(', ')}</p>
        <p className="mt-3 line-clamp-3 text-[0.98rem] leading-7 text-ink-2">{resource.summary}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-4 text-[0.85rem] text-muted">
          <LicenseBadge resource={resource} />
          <span>{resource.subjects.slice(0, 2).map((x) => SUBJECT_LABELS[x]).join(', ')}</span>
          {resource.sample && (
            <span className="rounded-md bg-madder-soft px-2 py-0.5 font-medium text-madder">Sample</span>
          )}
        </div>
      </div>
    </article>
  );
}
