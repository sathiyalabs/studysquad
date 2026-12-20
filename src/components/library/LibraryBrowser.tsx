'use client';

import { useId, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  filterResources,
  KIND_LABELS,
  LEVEL_LABELS,
  LIBRARY_RESOURCES,
  LICENSE_KIND_LABELS,
  SUBJECT_LABELS,
  type Level,
  type LicenseKind,
  type ResourceKind,
  type SubjectKey,
} from '@/config/library-catalog';
import { KIND_SPINE, ResourceCard } from './ResourceCard';

function pick<T extends string>(value: string | null, allowed: readonly T[]): T | 'all' {
  return value && (allowed as readonly string[]).includes(value) ? (value as T) : 'all';
}

const KINDS = Object.keys(KIND_LABELS) as ResourceKind[];
const SUBJECTS = Object.keys(SUBJECT_LABELS) as SubjectKey[];
const LEVELS = Object.keys(LEVEL_LABELS) as Level[];
const LICENSES = Object.keys(LICENSE_KIND_LABELS) as LicenseKind[];

export function LibraryBrowser() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const searchId = useId();
  const [showFilters, setShowFilters] = useState(false);

  const kind = pick(params.get('kind'), KINDS);
  const subject = pick(params.get('subject'), SUBJECTS);
  const level = pick(params.get('level'), LEVELS);
  const license = pick(params.get('license'), LICENSES);
  const [query, setQuery] = useState(params.get('q') ?? '');

  // Only show subjects that have at least one resource.
  const usedSubjects = useMemo(
    () => SUBJECTS.filter((s) => LIBRARY_RESOURCES.some((r) => r.subjects.includes(s))),
    []
  );

  const results = useMemo(
    () => filterResources(LIBRARY_RESOURCES, { query, kind, subject, level, license }),
    [query, kind, subject, level, license]
  );

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(params.toString());
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function onQueryChange(value: string) {
    setQuery(value);
    setParam('q', value.trim() || null);
  }

  const activeCount = [subject, level, license].filter((v) => v !== 'all').length;
  const anyFilter = kind !== 'all' || activeCount > 0 || query.trim() !== '';

  function clearAll() {
    setQuery('');
    router.replace(pathname, { scroll: false });
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor={searchId} className="sr-only">
            Search the library
          </label>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search by title, author or subject"
            className="site-input h-12 pl-12 text-base"
            autoComplete="off"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowFilters((v) => !v)}
          aria-expanded={showFilters}
          aria-controls="library-filters"
          className="site-btn site-btn-secondary h-12 lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          Filters{activeCount > 0 ? ` (${activeCount})` : ''}
        </button>
      </div>

      <div className="-mx-5 mt-5 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0" role="group" aria-label="Type of resource">
        <div className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
          <button type="button" className="site-chip" aria-pressed={kind === 'all'} onClick={() => setParam('kind', null)}>
            Everything
          </button>
          {KINDS.map((k) => (
            <button key={k} type="button" className="site-chip" aria-pressed={kind === k} onClick={() => setParam('kind', k)}>
              <span aria-hidden="true" className="h-4 w-1.5 rounded-sm" style={{ background: KIND_SPINE[k] }} />
              {KIND_LABELS[k]}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside
          id="library-filters"
          className={`${showFilters ? 'block' : 'hidden'} h-fit space-y-5 rounded-xl border border-line bg-card p-5 lg:sticky lg:top-24 lg:block`}
          aria-label="Filters"
        >
          <div>
            <label htmlFor="filter-subject" className="text-[0.95rem] font-semibold text-ink">
              Subject
            </label>
            <div className="relative mt-1.5"><select id="filter-subject" value={subject} onChange={(e) => setParam('subject', e.target.value)} className="site-input appearance-none pr-10">
              <option value="all">All subjects</option>
              {usedSubjects.map((s) => (
                <option key={s} value={s}>
                  {SUBJECT_LABELS[s]}
                </option>
              ))}
            </select><ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" /></div>
          </div>
          <div>
            <label htmlFor="filter-level" className="text-[0.95rem] font-semibold text-ink">
              Level
            </label>
            <div className="relative mt-1.5"><select id="filter-level" value={level} onChange={(e) => setParam('level', e.target.value)} className="site-input appearance-none pr-10">
              <option value="all">All levels</option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {LEVEL_LABELS[l]}
                </option>
              ))}
            </select><ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" /></div>
          </div>
          <div>
            <label htmlFor="filter-license" className="text-[0.95rem] font-semibold text-ink">
              Licence
            </label>
            <div className="relative mt-1.5"><select id="filter-license" value={license} onChange={(e) => setParam('license', e.target.value)} className="site-input appearance-none pr-10">
              <option value="all">Any licence</option>
              {LICENSES.map((l) => (
                <option key={l} value={l}>
                  {LICENSE_KIND_LABELS[l]}
                </option>
              ))}
            </select><ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" /></div>
          </div>
          {anyFilter && (
            <button type="button" onClick={clearAll} className="site-btn site-btn-secondary w-full">
              <X className="h-4 w-4" aria-hidden="true" />
              Clear search and filters
            </button>
          )}
          <p className="border-t border-line pt-4 text-[0.88rem] leading-6 text-muted">
            Items marked <span className="rounded-md bg-madder-soft px-1.5 font-medium text-madder">Sample</span> are short notes and practice sets written
            for StudySquad to show how the library works.
          </p>
        </aside>

        <div>
          <p className="text-[0.95rem] text-muted" role="status" aria-live="polite">
            {results.length === LIBRARY_RESOURCES.length
              ? `Showing all ${results.length} resources`
              : `${results.length} of ${LIBRARY_RESOURCES.length} resources match`}
          </p>
          {results.length > 0 ? (
            <ul className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((r) => (
                <li key={r.id}>
                  <ResourceCard resource={r} headingLevel={2} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-[#b9bfcd] bg-card px-6 py-14 text-center">
              <div aria-hidden="true" className="mx-auto flex h-16 w-24 items-end justify-center gap-1">
                <span className="h-10 w-3 rounded-sm bg-ink" />
                <span className="h-14 w-3 rounded-sm bg-ok" />
                <span className="h-8 w-3 -rotate-12 rounded-sm bg-brand" />
                <span className="ml-2 h-12 w-3 rounded-sm bg-madder" />
              </div>
              <p className="site-title mt-5 text-[1.35rem] text-ink">Nothing on the shelf matches that</p>
              <p className="mx-auto mt-2 max-w-sm text-[0.98rem] leading-7 text-muted">
                Try a shorter search, or clear the filters. The library is still growing; you can suggest a free, legal
                resource on GitHub.
              </p>
              <button type="button" onClick={clearAll} className="site-btn site-btn-primary mt-6">
                Clear search and filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
