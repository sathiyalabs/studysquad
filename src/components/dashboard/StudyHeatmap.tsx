'use client';

import { useState } from 'react';
import { CalendarDays, History } from 'lucide-react';
import type { StudySession } from '@/lib/types';

interface StudyHeatmapProps {
  sessions: StudySession[];
}

export function StudyHeatmap({ sessions }: StudyHeatmapProps) {
  const [nowMs] = useState(() => Date.now());
  const days = Array.from({ length: 14 }, (_, idx) => {
    const d = new Date(nowMs - (13 - idx) * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const mins = sessions
      .filter((s) => s.created_at.slice(0, 10) === iso)
      .reduce((acc, s) => acc + s.duration_minutes, 0);
    return {
      iso,
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      mins,
    };
  });

  function getCellColor(mins: number): string {
    if (mins === 0) return 'bg-white/[0.03] border-white/8';
    if (mins < 30) return 'bg-emerald-500/15 border-emerald-500/25';
    if (mins < 60) return 'bg-emerald-500/30 border-emerald-400/40';
    return 'bg-amber-500/30 border-amber-400/50 shadow-[0_0_14px_rgba(245,158,11,0.2)]';
  }

  return (
    <section className="glass-panel rounded-3xl p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <CalendarDays className="h-4.5 w-4.5 text-white/55" strokeWidth={1.6} />
          <h3 className="font-display text-base font-semibold text-white">
            14-Day Study Log
          </h3>
        </div>
        <span className="text-[12.5px] text-zinc-400">Minutes / Day</span>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-2">
        {days.map((day) => (
          <div
            key={day.iso}
            title={`${day.label}: ${day.mins} min`}
            className={`flex flex-col items-center justify-center rounded-xl border py-2.5 text-[12px] transition ${getCellColor(
              day.mins
            )}`}
          >
            <span className="font-mono text-zinc-200">{day.iso.slice(8)}</span>
            <span className="font-mono tabular-nums text-[12.5px] text-zinc-400">
              {day.mins > 0 ? `${day.mins}m` : '—'}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-5 border-t border-white/[0.06] pt-4">
        <div className="mb-3 flex items-center gap-1.5 text-xs font-medium text-zinc-300">
          <History className="h-3.5 w-3.5 text-amber-400" strokeWidth={1.5} />
          Recent Study Log
        </div>
        <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
          {sessions.slice(0, 10).map((sess) => (
            <div
              key={sess.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 text-xs"
            >
              <span className="truncate text-zinc-200">
                {sess.subject_name ?? 'Focus Block'}
              </span>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="font-mono tabular-nums font-medium text-emerald-300">
                  +{sess.duration_minutes}m
                </span>
                <span className="font-mono text-[12px] text-zinc-500">
                  {sess.created_at.slice(0, 10)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
