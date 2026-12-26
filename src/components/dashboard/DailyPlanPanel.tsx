'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Circle, Plus, Trash2, X } from 'lucide-react';
import type { DailyPlan, Subject, TaskPriority } from '@/lib/types';

interface DailyPlanPanelProps {
  plan: DailyPlan;
  subjects: Subject[];
  onAddTask: (input: {
    title: string;
    subject_name: string;
    estimated_minutes: number;
    priority: TaskPriority;
  }) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
}

const PRIORITY_DOT: Record<TaskPriority, string> = {
  High: 'bg-rose-400',
  Medium: 'bg-amber-400',
  Low: 'bg-emerald-400',
};

export function DailyPlanPanel({
  plan,
  subjects,
  onAddTask,
  onToggleTask,
  onDeleteTask,
}: DailyPlanPanelProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [subjectName, setSubjectName] = useState(
    subjects[0]?.name ?? '26CSE1002J · Programming for Problem Solving'
  );
  const [minutes, setMinutes] = useState(30);
  const [priority, setPriority] = useState<TaskPriority>('High');

  const progressPct = Math.min(
    100,
    plan.target_minutes > 0
      ? Math.round((plan.logged_minutes / plan.target_minutes) * 100)
      : 0
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAddTask({
      title: trimmed,
      subject_name: subjectName,
      estimated_minutes: minutes,
      priority,
    });
    setTitle('');
    setFormOpen(false);
  }

  return (
    <section className="glass-panel flex h-full flex-col justify-between p-6">
      <div>
        <div className="flex items-center justify-between gap-4 border-b border-white/[0.06] pb-4">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-semibold tracking-tight text-white">
              Today&apos;s Focus
            </h2>
            <div className="mt-1.5 flex items-center gap-3">
              <span className="whitespace-nowrap font-mono text-xs tabular-nums text-white/60">
                {plan.logged_minutes} / {plan.target_minutes} min
              </span>
              <div className="h-1 min-w-0 max-w-32 flex-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-white/80 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFormOpen((prev) => !prev)}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/85 transition hover:border-white/25 hover:text-white"
          >
            {formOpen ? (
              <>
                <X className="h-3.5 w-3.5" strokeWidth={1.6} /> Cancel
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" strokeWidth={1.6} /> Add Task
              </>
            )}
          </button>
        </div>

        {/* Clean Expandable 2-Row Form (Never squashed into 1 line) */}
        <AnimatePresence>
          {formOpen && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleSubmit}
              className="overflow-hidden border-b border-white/[0.06]"
            >
              <div className="space-y-2.5 py-4">
                <input
                  type="text"
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Task title (e.g., Trace C pointer recursion exercises)"
                  aria-label="New study task title"
                  className="w-full rounded-xl border border-white/10 bg-black/35 px-3.5 py-2.5 text-xs text-white placeholder:text-white/40 focus:border-white/30 focus:outline-none"
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <select
                    value={subjectName}
                    onChange={(e) => setSubjectName(e.target.value)}
                    aria-label="Task subject"
                    className="sm:col-span-6 rounded-xl border border-white/10 bg-[#0B0D14] px-3 py-2 text-xs text-white/90 focus:outline-none"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={5}
                    max={240}
                    step={5}
                    value={minutes}
                    onChange={(e) => setMinutes(Number(e.target.value) || 25)}
                    aria-label="Estimated minutes"
                    className="sm:col-span-2 rounded-xl border border-white/10 bg-black/35 px-3 py-2 font-mono text-xs tabular-nums text-white focus:outline-none"
                  />
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    aria-label="Task priority"
                    className="sm:col-span-2 rounded-xl border border-white/10 bg-[#0B0D14] px-2.5 py-2 text-xs text-white/90 focus:outline-none"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                  <button
                    type="submit"
                    className="btn-theme-primary sm:col-span-2 rounded-xl px-3 py-2 text-xs font-semibold"
                  >
                    Save
                  </button>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Flush Hairline-Divided Architectural Task Rows (No box-inside-box) */}
        <div className="divide-y divide-white/[0.06]">
          {plan.tasks_json.length === 0 ? (
            <div className="py-12 text-center text-xs text-white/45">
              No tasks scheduled for today. Click + Add Task above.
            </div>
          ) : (
            plan.tasks_json.map((task) => (
              <div
                key={task.id}
                className="group flex items-center justify-between gap-4 py-3.5 transition hover:bg-white/[0.02] px-1 -mx-1 rounded-lg"
              >
                <button
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  className="flex flex-1 items-center gap-3.5 text-left min-w-0"
                >
                  {task.completed ? (
                    <CheckCircle2
                      className="h-4.5 w-4.5 shrink-0 text-emerald-400"
                      strokeWidth={1.6}
                    />
                  ) : (
                    <Circle
                      className="h-4.5 w-4.5 shrink-0 text-white/35 transition group-hover:text-white/80"
                      strokeWidth={1.6}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium sm:truncate ${
                        task.completed ? 'line-through text-white/40' : 'text-white'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-white/45">
                      {task.subject_name}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${PRIORITY_DOT[task.priority]}`}
                    title={`${task.priority} priority`}
                  />
                  <span className="font-mono text-xs tabular-nums text-white/55">
                    {task.estimated_minutes}m
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label={`Delete ${task.title}`}
                    className="rounded-lg p-1 text-white/30 transition hover:text-rose-400 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
