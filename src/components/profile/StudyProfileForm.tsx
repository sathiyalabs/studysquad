'use client';

import { useId, useState } from 'react';
import { PROGRAMS, STUDY_YEARS } from '@/config/institutions';
import { SUBJECT_LABELS, type SubjectKey } from '@/config/library-catalog';
import type { StudyProfile } from '@/lib/study-profile';
import { InstitutionCombobox } from './InstitutionCombobox';

const PICKABLE_SUBJECTS: SubjectKey[] = [
  'mathematics',
  'physics',
  'chemistry',
  'biology',
  'programming',
  'computer-science',
  'electronics',
  'mechanical',
  'data-science',
  'economics',
  'psychology',
  'literature',
];

interface Props {
  initial: StudyProfile;
  submitLabel: string;
  onSubmit: (profile: Omit<StudyProfile, 'updatedAt'>) => void;
  secondaryAction?: React.ReactNode;
}

/** Light-theme form for /welcome. */
export function StudyProfileForm({ initial, submitLabel, onSubmit, secondaryAction }: Props) {
  const programId = useId();
  const customId = useId();
  const institutionLabelId = useId();
  const [institutionId, setInstitutionId] = useState<string | null>(initial.institutionId);
  const [notListed, setNotListed] = useState(Boolean(!initial.institutionId && initial.customInstitution));
  const [customInstitution, setCustomInstitution] = useState(initial.customInstitution);
  const [program, setProgram] = useState(initial.program);
  const [year, setYear] = useState<number | null>(initial.year);
  const [subjects, setSubjects] = useState<SubjectKey[]>(initial.subjects);
  const [error, setError] = useState<string | null>(null);

  function toggleSubject(s: SubjectKey) {
    setSubjects((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!notListed && !institutionId) {
      setError('Choose your college from the list, or tick “My college isn’t listed”.');
      return;
    }
    if (notListed && !customInstitution.trim()) {
      setError('Type the name of your college.');
      return;
    }
    if (!program) {
      setError('Choose your programme.');
      return;
    }
    if (!year) {
      setError('Choose your year.');
      return;
    }
    setError(null);
    onSubmit({
      institutionId: notListed ? null : institutionId,
      customInstitution: notListed ? customInstitution.trim() : '',
      program,
      year,
      subjects,
    });
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <div>
        <p id={institutionLabelId} className="text-[0.95rem] font-semibold text-ink">College or university</p>
        {!notListed ? (
          <div className="mt-1.5">
            <InstitutionCombobox
              valueId={institutionId}
              labelledBy={institutionLabelId}
              onSelect={(inst) => setInstitutionId(inst?.id ?? null)}
              inputClassName="site-input"
              listClassName="border border-line bg-card"
              optionClassName="text-ink data-[active=true]:bg-paper-2"
            />
          </div>
        ) : (
          <div className="mt-1.5">
            <label htmlFor={customId} className="sr-only">
              Name of your college
            </label>
            <input
              id={customId}
              className="site-input"
              value={customInstitution}
              maxLength={120}
              onChange={(e) => setCustomInstitution(e.target.value)}
              placeholder="Full name of your college"
            />
          </div>
        )}
        <label className="mt-3 inline-flex min-h-10 cursor-pointer items-center gap-2.5 text-[0.95rem] text-ink-2">
          <input
            type="checkbox"
            checked={notListed}
            onChange={(e) => setNotListed(e.target.checked)}
            className="h-4 w-4 accent-[#141414]"
          />
          My college isn’t listed
        </label>
      </div>

      <div>
        <label htmlFor={programId} className="text-[0.95rem] font-semibold text-ink">
          Programme
        </label>
        <select id={programId} value={program} onChange={(e) => setProgram(e.target.value)} className="site-input mt-1.5">
          <option value="">Choose your programme</option>
          {PROGRAMS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <fieldset>
        <legend className="text-[0.95rem] font-semibold text-ink">Year</legend>
        <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Year">
          {STUDY_YEARS.map((y) => (
            <button key={y} type="button" role="radio" aria-checked={year === y} onClick={() => setYear(y)} className="site-chip min-w-14 justify-center">
              Year {y}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-[0.95rem] font-semibold text-ink">
          Subjects you study <span className="font-normal text-muted">(optional)</span>
        </legend>
        <p className="mt-0.5 text-[0.86rem] text-muted">We use these to suggest books in the library.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {PICKABLE_SUBJECTS.map((s) => (
            <button key={s} type="button" aria-pressed={subjects.includes(s)} onClick={() => toggleSubject(s)} className="site-chip">
              {SUBJECT_LABELS[s]}
            </button>
          ))}
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="rounded-xl border border-[#e2b3aa] bg-madder-soft px-4 py-3 text-[0.95rem] text-madder">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button type="submit" className="site-btn site-btn-primary h-12 px-6 text-base">
          {submitLabel}
        </button>
        {secondaryAction}
      </div>
      <p className="text-[0.86rem] leading-5 text-muted">Saved in this browser only. You can change it any time from your dashboard.</p>
    </form>
  );
}
