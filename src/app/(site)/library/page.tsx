import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { LibraryBrowser } from '@/components/library/LibraryBrowser';
import { LIBRARY_RESOURCES } from '@/config/library-catalog';
import { SITE } from '@/config/site.config';

export const metadata: Metadata = {
  title: 'Library',
  description:
    'Open textbooks, revision notes, practice questions, free courses and public-domain reading for college students. Every item shows its source and licence.',
};

export default function LibraryPage() {
  const openCount = LIBRARY_RESOURCES.filter((r) => r.license.kind === 'open').length;
  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-10 sm:px-8 md:pt-14">
      <header className="max-w-3xl">
        <p className="site-label text-brand-ink">The library</p>
        <h1 className="site-display mt-3 text-4xl text-ink sm:text-5xl">Read, revise and practise.</h1>
        <p className="mt-4 text-lg leading-8 text-ink-2">
          {LIBRARY_RESOURCES.length} free resources, including {openCount} openly licensed textbooks you can also read in
          the 3D library. Each item says where it comes from and what its licence allows.
        </p>
        <p className="mt-3 text-sm leading-6 text-muted">
          This is a starter collection, not a complete catalogue. Know a good free resource?{' '}
          <a href={`${SITE.repoUrl}/blob/main/docs/ADDING_RESOURCES.md`} className="font-medium text-ink underline underline-offset-4" target="_blank" rel="noreferrer">
            Suggest it on GitHub
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          , or read <Link href="/about#sources" className="font-medium text-ink underline underline-offset-4">how we choose sources</Link>.
        </p>
      </header>
      <div className="mt-10">
        <Suspense fallback={<p className="text-sm text-muted">Loading the library…</p>}>
          <LibraryBrowser />
        </Suspense>
      </div>
    </div>
  );
}
