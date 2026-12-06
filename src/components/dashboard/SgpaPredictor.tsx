'use client';

import { useState } from 'react';
import { Award, Calculator, CheckCircle2, ShieldAlert, Target } from 'lucide-react';
import { RollingNumber } from '@/components/ui/RollingNumber';
import {
  calculateProjectedSgpa,
  DEFAULT_SGPA_COURSES,
  FOREIGN_LANGUAGE_OPTIONS,
  type SgpaCourseInput,
} from '@/lib/sgpa-logic';

export function SgpaPredictor() {
  const [courses, setCourses] = useState<SgpaCourseInput[]>(DEFAULT_SGPA_COURSES);
  const [nonCreditCleared, setNonCreditCleared] = useState(true);
  const [gpaScale, setGpaScale] = useState<'10' | '4'>('10');
  const { sgpa, totalCredits, projections } = calculateProjectedSgpa(courses);
  const displayedGpa = gpaScale === '4' ? ((sgpa / 10) * 4).toFixed(2) : sgpa.toFixed(2);

  function updateField(
    idx: number,
    field: 'ca1Score' | 'ca2Score' | 'ca3Score' | 'endSemExpected',
    val: number
  ) {
    setCourses((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, [field]: Number.isNaN(val) ? 0 : val } : c))
    );
  }

  function handleLanguageChange(code: string) {
    const found = FOREIGN_LANGUAGE_OPTIONS.find((l) => l.code === code);
    if (!found) return;
    setCourses((prev) =>
      prev.map((c) =>
        c.code.startsWith('26LCA') ? { ...c, code: found.code, name: found.name } : c
      )
    );
  }

  return (
    <section className="glass-panel rounded-3xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10 text-amber-400">
            <Calculator className="h-5 w-5" strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="theme-heading font-display text-xl font-bold text-white">
              Global GPA &amp; O-Grade Target Predictor
            </h2>
            <p className="text-xs text-zinc-400">
              Worldwide Engineering Weights ({totalCredits} Credits) · Includes 26MEE1001L
              100% CLA Workshop
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-xl border border-white/10 bg-black/40 p-1 text-[11px] font-medium">
            <button
              type="button"
              onClick={() => setGpaScale('10')}
              className={`rounded-lg px-2.5 py-1 transition ${
                gpaScale === '10' ? 'bg-amber-400 text-black font-semibold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              10.0 Scale
            </button>
            <button
              type="button"
              onClick={() => setGpaScale('4')}
              className={`rounded-lg px-2.5 py-1 transition ${
                gpaScale === '4' ? 'bg-amber-400 text-black font-semibold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              4.0 Scale
            </button>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5">
            <Award className="h-5 w-5 text-emerald-400" strokeWidth={1.5} />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-300">
                Projected GPA
              </p>
              <p className="font-mono text-2xl font-bold tabular-nums text-white">
                <RollingNumber value={displayedGpa} />{' '}
                <span className="text-xs font-normal text-zinc-400">/ {gpaScale === '4' ? '4.0' : '10.0'}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {courses.map((course, idx) => {
          const proj = projections[idx];
          const isLang = course.code.startsWith('26LCA');

          return (
            <div
              key={`${course.code}-${idx}`}
              className="grid grid-cols-1 items-center gap-4 rounded-2xl border border-white/8 bg-white/[0.025] p-4 lg:grid-cols-12"
            >
              <div className="lg:col-span-4">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-amber-300">
                    {course.code}
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-zinc-400">
                    {course.credits} Cr
                  </span>
                  {course.isPureCla && (
                    <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[10px] font-medium text-sky-300">
                      100% CLA
                    </span>
                  )}
                </div>
                {isLang ? (
                  <select
                    value={course.code}
                    onChange={(e) => handleLanguageChange(e.target.value)}
                    aria-label="Select 26LCA Foreign Language"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0D12] px-2.5 py-1.5 text-xs font-medium text-white focus:outline-none"
                  >
                    {FOREIGN_LANGUAGE_OPTIONS.map((opt) => (
                      <option key={opt.code} value={opt.code}>
                        {opt.code} · {opt.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="mt-0.5 text-sm font-medium text-white">{course.name}</p>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2 lg:col-span-5">
                {[
                  {
                    label: course.isPureCla ? `CLA1/${course.ca1Max}` : `CA1/${course.ca1Max}`,
                    field: 'ca1Score' as const,
                    max: course.ca1Max,
                    val: course.ca1Score,
                  },
                  {
                    label: course.isPureCla ? `CLA2/${course.ca2Max}` : `CA2/${course.ca2Max}`,
                    field: 'ca2Score' as const,
                    max: course.ca2Max,
                    val: course.ca2Score,
                  },
                  {
                    label: course.isPureCla ? `CLA3/${course.ca3Max}` : `CA3/${course.ca3Max}`,
                    field: 'ca3Score' as const,
                    max: course.ca3Max,
                    val: course.ca3Score,
                  },
                ].map((inp) => (
                  <label key={inp.field} className="block">
                    <span className="block text-[10px] text-zinc-400">{inp.label}</span>
                    <input
                      type="number"
                      min={0}
                      max={inp.max}
                      value={inp.val}
                      onChange={(e) => updateField(idx, inp.field, Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-2.5 py-1.5 font-mono text-xs tabular-nums text-white focus:border-amber-500/50 focus:outline-none"
                    />
                  </label>
                ))}

                {course.isPureCla ? (
                  <div className="flex flex-col justify-end pb-1">
                    <span className="text-[10px] text-zinc-500">EndSem</span>
                    <span className="mt-1 rounded-xl border border-white/5 bg-black/25 px-2.5 py-1.5 font-mono text-xs text-zinc-500">
                      0%
                    </span>
                  </div>
                ) : (
                  <label className="block">
                    <span className="block text-[10px] text-zinc-400">EndSem%</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={course.endSemExpected}
                      onChange={(e) =>
                        updateField(idx, 'endSemExpected', Number(e.target.value))
                      }
                      className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-2.5 py-1.5 font-mono text-xs tabular-nums text-white focus:border-amber-500/50 focus:outline-none"
                    />
                  </label>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 lg:col-span-3 lg:justify-end">
                <div className="text-right">
                  <p className="font-mono text-xs tabular-nums text-zinc-300">
                    {proj.projectedTotalOutOf100}/100
                  </p>
                  <p className="inline-flex items-center gap-1 text-[10px] text-zinc-400">
                    <Target className="h-3 w-3 text-amber-400" strokeWidth={1.5} />
                    {proj.isPureCla
                      ? 'CLA Total ≥ 91 for O'
                      : proj.endSemNeededForOOutOf100 === null
                        ? 'O unreachable'
                        : `Need ${proj.endSemNeededForOOutOf100}/100 for O`}
                  </p>
                </div>
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border font-mono text-sm font-bold ${
                    proj.gradeLetter === 'O'
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : 'border-amber-500/35 bg-amber-500/15 text-amber-200'
                  }`}
                >
                  {proj.gradeLetter}
                </span>
              </div>
            </div>
          );
        })}

        {/* Mandatory Non-Credit Course (0 Cr) Clearance */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/35 px-4 py-3.5">
          <div className="flex items-center gap-3">
            {nonCreditCleared ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400" strokeWidth={1.5} />
            ) : (
              <ShieldAlert className="h-5 w-5 text-rose-400" strokeWidth={1.5} />
            )}
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-zinc-200">
                  MANDATORY NON-CREDIT COURSE
                </span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-zinc-400">
                  0 Cr · Excluded from SGPA
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                Required Satisfactory/Pass clearance for Sem 1 promotion
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setNonCreditCleared((prev) => !prev)}
            className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
              nonCreditCleared
                ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-500/35 bg-rose-500/15 text-rose-200'
            }`}
          >
            {nonCreditCleared ? 'Satisfactory (Cleared)' : 'Pending Clearance'}
          </button>
        </div>
      </div>
    </section>
  );
}
