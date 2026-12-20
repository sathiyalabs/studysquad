'use client';

import { useEffect, useId, useState } from 'react';
import { Award, Calculator, Info, Pencil, Plus, RotateCcw, Target, Trash2 } from 'lucide-react';
import { RollingNumber } from '@/components/ui/RollingNumber';
import {
  calculateProjectedSgpa,
  createBlankCourse,
  GRADE_BANDS,
  loadSgpaCourses,
  resolveEndSemWeight,
  saveSgpaCourses,
  SGPA_PRESETS,
  toFourPointScale,
  type SgpaCourseInput,
} from '@/lib/sgpa-logic';

type NumberField = 'ca1Score' | 'ca2Score' | 'ca3Score' | 'endSemExpected' | 'credits' | 'ca1Max' | 'ca2Max' | 'ca3Max' | 'endSemWeight';

const inputClass =
  'mt-1 w-full rounded-xl border border-white/12 bg-black/40 px-2.5 py-2 font-mono text-sm tabular-nums text-white focus:border-[var(--accent-primary)] focus:outline-none';

export function SgpaPredictor() {
  const [courses, setCourses] = useState<SgpaCourseInput[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [gpaScale, setGpaScale] = useState<'10' | '4'>('10');
  const presetSelectId = useId();

  useEffect(() => {
    queueMicrotask(() => {
      setCourses(loadSgpaCourses());
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (loaded) saveSgpaCourses(courses);
  }, [courses, loaded]);

  const { sgpa, totalCredits, projections } = calculateProjectedSgpa(courses);
  const displayedGpa = gpaScale === '4' ? toFourPointScale(sgpa).toFixed(2) : sgpa.toFixed(2);

  function updateNumber(idx: number, field: NumberField, raw: string) {
    const val = raw === '' ? 0 : Number(raw);
    setCourses((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, [field]: Number.isFinite(val) ? val : 0 } : c))
    );
  }

  function updateText(idx: number, field: 'code' | 'name', value: string) {
    setCourses((prev) => prev.map((c, i) => (i === idx ? { ...c, [field]: value.slice(0, 80) } : c)));
  }

  function applyPreset(id: string) {
    const preset = SGPA_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setCourses(preset.courses.map((c) => ({ ...c })));
    if (preset.courses.length === 0) setEditing(true);
  }

  return (
    <section className="glass-panel rounded-3xl p-5 sm:p-6" aria-labelledby="sgpa-heading">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-[var(--accent-primary)]">
            <Calculator className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <div>
            <h2 id="sgpa-heading" className="theme-heading font-display text-xl font-bold text-white">
              Grade predictor
            </h2>
            <p className="mt-0.5 text-sm text-zinc-300">
              {courses.length} courses · {totalCredits} credits. Enter your marks to see the end-semester score you need.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl border border-white/10 bg-black/40 p-1 text-xs font-medium" role="group" aria-label="Grade scale">
            {(['10', '4'] as const).map((scale) => (
              <button
                key={scale}
                type="button"
                aria-pressed={gpaScale === scale}
                onClick={() => setGpaScale(scale)}
                className={`min-h-9 rounded-lg px-3 transition ${
                  gpaScale === scale ? 'bg-[var(--accent-primary)] font-semibold text-[var(--accent-fg)]' : 'text-zinc-300 hover:text-white'
                }`}
              >
                {scale}-point
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5">
            <Award className="h-5 w-5 text-emerald-400" strokeWidth={1.5} aria-hidden="true" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-300">Projected GPA</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-white" aria-live="polite">
                <RollingNumber value={displayedGpa} />{' '}
                <span className="text-xs font-normal text-zinc-300">/ {gpaScale === '4' ? '4.0' : '10.0'}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-white/10 bg-black/25 p-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 flex-1">
          <label htmlFor={presetSelectId} className="text-xs font-medium text-zinc-300">
            Start from a course list
          </label>
          <select
            id={presetSelectId}
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) applyPreset(e.target.value);
              e.target.value = '';
            }}
            className="mt-1 w-full rounded-xl border border-white/12 bg-[var(--panel-deep)] px-3 py-2 text-sm text-white focus:outline-none lg:max-w-md"
          >
            <option value="">Choose a list…</option>
            {SGPA_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <p className="mt-2 flex items-start gap-1.5 text-xs leading-5 text-zinc-400">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {SGPA_PRESETS[0].source} Your changes are saved on this device.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            aria-pressed={editing}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 text-sm font-medium text-white transition hover:border-white/30"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            {editing ? 'Done editing' : 'Edit courses'}
          </button>
          <button
            type="button"
            onClick={() => {
              setCourses((prev) => [...prev, createBlankCourse(prev.length)]);
              setEditing(true);
            }}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 text-sm font-medium text-white transition hover:border-white/30"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add course
          </button>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {courses.length === 0 && (
          <div className="rounded-2xl border border-dashed border-white/15 px-5 py-10 text-center">
            <p className="text-sm font-medium text-white">No courses yet</p>
            <p className="mt-1 text-sm text-zinc-400">Add your first course to see your projected grade.</p>
            <button
              type="button"
              onClick={() => {
                setCourses([createBlankCourse(0)]);
                setEditing(true);
              }}
              className="btn-theme-primary mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add a course
            </button>
          </div>
        )}

        {courses.map((course, idx) => {
          const proj = projections[idx];
          const endSemWeight = resolveEndSemWeight(course);
          const caOnly = endSemWeight === 0;
          const rowLabel = course.name || course.code || `Course ${idx + 1}`;

          return (
            <div
              key={idx}
              className="rounded-2xl border border-white/8 bg-white/[0.025] p-4"
              role="group"
              aria-label={rowLabel}
            >
              {editing ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                  <label className="col-span-2 block sm:col-span-3">
                    <span className="text-xs text-zinc-300">Course name</span>
                    <input value={course.name} onChange={(e) => updateText(idx, 'name', e.target.value)} className={`${inputClass} font-sans`} />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="text-xs text-zinc-300">Code</span>
                    <input value={course.code} onChange={(e) => updateText(idx, 'code', e.target.value)} className={inputClass} />
                  </label>
                  <label className="block">
                    <span className="text-xs text-zinc-300">Credits</span>
                    <input type="number" inputMode="decimal" min={0} max={30} value={course.credits} onChange={(e) => updateNumber(idx, 'credits', e.target.value)} className={inputClass} />
                  </label>
                  {(['ca1Max', 'ca2Max', 'ca3Max'] as const).map((f, i) => (
                    <label key={f} className="block">
                      <span className="text-xs text-zinc-300">Internal {i + 1} out of</span>
                      <input type="number" inputMode="numeric" min={0} max={100} value={course[f]} onChange={(e) => updateNumber(idx, f, e.target.value)} className={inputClass} />
                    </label>
                  ))}
                  <label className="block">
                    <span className="text-xs text-zinc-300">End-sem weight %</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={100}
                      value={endSemWeight}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setCourses((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, isPureCla: v === 0, endSemWeight: Number.isFinite(v) ? v : 50 } : c))
                        );
                      }}
                      className={inputClass}
                    />
                  </label>
                  <div className="col-span-2 flex items-end justify-end sm:col-span-2">
                    <button
                      type="button"
                      onClick={() => setCourses((prev) => prev.filter((_, i) => i !== idx))}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-rose-400/30 px-3 text-sm text-rose-200 transition hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Remove <span className="sr-only">{rowLabel}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--accent-primary)]">{course.code}</span>
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                        {course.credits} credits
                      </span>
                      {caOnly && (
                        <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-200">
                          Internal marks only
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-medium text-white">{course.name}</p>
                  </div>

                  <div className="grid grid-cols-4 gap-2 lg:col-span-5">
                    {(['ca1Score', 'ca2Score', 'ca3Score'] as const).map((field, i) => {
                      const max = [course.ca1Max, course.ca2Max, course.ca3Max][i];
                      return (
                        <label key={field} className="block">
                          <span className="block text-[11px] text-zinc-300">
                            Int. {i + 1} <span className="text-zinc-500">/{max}</span>
                          </span>
                          <input
                            type="number"
                            inputMode="decimal"
                            min={0}
                            max={max}
                            value={course[field]}
                            onChange={(e) => updateNumber(idx, field, e.target.value)}
                            className={inputClass}
                          />
                        </label>
                      );
                    })}
                    {caOnly ? (
                      <div className="flex flex-col justify-end">
                        <span className="text-[11px] text-zinc-500">End-sem</span>
                        <span className="mt-1 rounded-xl border border-white/5 bg-black/25 px-2.5 py-2 font-mono text-sm text-zinc-500">None</span>
                      </div>
                    ) : (
                      <label className="block">
                        <span className="block text-[11px] text-zinc-300">
                          End-sem <span className="text-zinc-500">/100</span>
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={100}
                          value={course.endSemExpected}
                          onChange={(e) => updateNumber(idx, 'endSemExpected', e.target.value)}
                          className={inputClass}
                        />
                      </label>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 lg:col-span-3 lg:justify-end">
                    <div className="text-left lg:text-right">
                      <p className="font-mono text-sm tabular-nums text-zinc-200">{proj.projectedTotalOutOf100}/100</p>
                      <p className="inline-flex items-center gap-1 text-xs text-zinc-300">
                        <Target className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.5} aria-hidden="true" />
                        {caOnly
                          ? `${GRADE_BANDS[0].letter} needs ${GRADE_BANDS[0].min}+ overall`
                          : proj.endSemNeededForOOutOf100 === null
                            ? `${GRADE_BANDS[0].letter} is out of reach`
                            : `Need ${proj.endSemNeededForOOutOf100}/100 for ${GRADE_BANDS[0].letter}`}
                      </p>
                    </div>
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-xl border font-mono text-sm font-bold ${
                        proj.gradeLetter === 'O'
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                          : proj.gradeLetter === 'F'
                            ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                            : 'border-amber-500/35 bg-amber-500/15 text-amber-100'
                      }`}
                      aria-label={`Projected grade ${proj.gradeLetter}`}
                    >
                      {proj.gradeLetter}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex flex-col gap-3 border-t border-white/[0.08] pt-4 text-xs leading-5 text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
        <p>
          Grade bands: {GRADE_BANDS.map((b) => `${b.letter} ${b.min}+`).join(' · ')}. The 4-point figure is a simple
          conversion; your college may use its own table.
        </p>
        <button
          type="button"
          onClick={() => applyPreset(SGPA_PRESETS[0].id)}
          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 self-start rounded-lg px-2 text-zinc-300 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset to sample
        </button>
      </div>
    </section>
  );
}
