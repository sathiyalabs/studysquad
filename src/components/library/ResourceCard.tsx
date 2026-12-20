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

const KIND_TINT: Record<ResourceKind, string> = {
  textbook: 'bg-[#efe9ff] text-[#4b2fa6]',
  notes: 'bg-[#e4f2ea] text-[#17663a]',
  practice: 'bg-brand-soft text-brand-ink',
  reading: 'bg-[#e7eef8] text-[#1d4f8f]',
  course: 'bg-[#f6efd9] text-[#6d5308]',
};

export function LicenseBadge({ resource }: { resource: LibraryResource }) {
  const tone =
    resource.license.kind === 'open' || resource.license.kind === 'original'
      ? 'border-[#bcdcc8] bg-[#f1f9f4] text-[#17663a]'
      : resource.license.kind === 'public-domain'
        ? 'border-[#c7d6ec] bg-[#f2f6fc] text-[#1d4f8f]'
        : 'border-line bg-paper text-muted';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${tone}`}>
      {LICENSE_KIND_LABELS[resource.license.kind]}
    </span>
  );
}

export function ResourceCard({ resource, headingLevel = 3 }: { resource: LibraryResource; headingLevel?: 2 | 3 }) {
  const Icon = KIND_ICON[resource.kind];
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <article className="site-card group relative flex h-full flex-col p-5 transition-shadow hover:shadow-[0_12px_32px_rgba(20,20,20,0.08)]">
      <div className="flex items-center justify-between gap-3">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${KIND_TINT[resource.kind]}`}>
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          {KIND_SINGULAR[resource.kind]}
        </span>
        <span className="text-xs text-muted">{LEVEL_LABELS[resource.level]}</span>
      </div>
      <Heading className="mt-4 text-[1.05rem] font-semibold leading-snug tracking-[-0.015em] text-ink">
        <Link href={`/library/${resource.id}`} className="after:absolute after:inset-0 after:rounded-[20px] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-brand focus-visible:after:[outline-style:solid]">
          {resource.title}
        </Link>
      </Heading>
      <p className="mt-1 text-sm text-muted">{resource.authors.join(', ')}</p>
      <p className="mt-3 line-clamp-3 text-sm leading-6 text-ink-2">{resource.summary}</p>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
        <LicenseBadge resource={resource} />
        {resource.subjects.slice(0, 2).map((s) => (
          <span key={s} className="text-xs text-muted">
            {SUBJECT_LABELS[s]}
          </span>
        ))}
        {resource.sample && <span className="text-xs font-medium text-brand-ink">Sample</span>}
      </div>
    </article>
  );
}
