'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { DoorOpen, Lock, Plus, Unlock, Users, X } from 'lucide-react';
import type { Subject } from '@/lib/types';

export interface CreateRoomPayload {
  roomName: string;
  subjectFocus: string;
  preset: '25/5' | '50/10' | '90/15';
  startLocked: boolean;
}

interface SquadLobbyModalProps {
  isOpen: boolean;
  subjects?: Subject[];
  onClose: () => void;
  onCreateSquad: (payload: CreateRoomPayload) => void;
  onJoinSquad: (roomCode: string) => void;
}

/** Shown when the student hasn't added their own subjects yet. */
const GENERAL_FOCUS_OPTIONS = [
  'General study',
  'Exam revision',
  'Mathematics',
  'Programming',
  'Physics',
  'Chemistry',
  'Electronics',
  'Project work',
];

const PRESETS: { value: '25/5' | '50/10' | '90/15'; label: string; desc: string }[] = [
  { value: '25/5', label: '25 / 5', desc: 'Sprint' },
  { value: '50/10', label: '50 / 10', desc: 'Deep Work' },
  { value: '90/15', label: '90 / 15', desc: 'Marathon' },
];

export function SquadLobbyModal({
  isOpen,
  subjects = [],
  onClose,
  onCreateSquad,
  onJoinSquad,
}: SquadLobbyModalProps) {
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [roomName, setRoomName] = useState('Engineering Wing · Table 04');
  const [subjectFocus, setSubjectFocus] = useState(
    subjects[0]?.name ?? GENERAL_FOCUS_OPTIONS[0]
  );
  const [preset, setPreset] = useState<'25/5' | '50/10' | '90/15'>('25/5');
  const [startLocked, setStartLocked] = useState(false);
  const [joinCode, setJoinCode] = useState('');

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    onCreateSquad({
      roomName: roomName.trim() || 'Engineering Wing · Table 04',
      subjectFocus,
      preset,
      startLocked,
    });
  }

  function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) return;
    onJoinSquad(cleaned);
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className="glass-panel w-full max-w-lg rounded-3xl p-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Users className="h-4 w-4 text-white/60" strokeWidth={1.6} />
                <div>
                  <h2 className="font-display text-lg font-semibold tracking-tight text-white">
                    New Study Room
                  </h2>
                  <p className="text-xs text-zinc-400">
                    4 seats with synced timer and voice
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close squad lobby"
                className="rounded-xl border border-white/10 p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* Segmented Switch */}
            <div className="mt-5 grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-black/30 p-1">
              {[
                { id: 'create' as const, label: 'Create Room', icon: Plus },
                { id: 'join' as const, label: 'Join via Code', icon: DoorOpen },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`relative flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-medium transition ${
                    tab === item.id ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {tab === item.id && (
                    <motion.span
                      layoutId="lobbyTabPill"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className="absolute inset-0 rounded-xl border border-white/10 bg-white/10"
                    />
                  )}
                  <item.icon className="relative z-10 h-3.5 w-3.5" strokeWidth={1.5} />
                  <span className="relative z-10">{item.label}</span>
                </button>
              ))}
            </div>

            {tab === 'create' ? (
              <form onSubmit={handleCreate} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-300">
                    Room Name
                  </label>
                  <input
                    type="text"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="e.g., Sem 1 Linear Algebra Sprint"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-500/50 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300">
                    Primary Subject Focus
                  </label>
                  <select
                    value={subjectFocus}
                    onChange={(e) => setSubjectFocus(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[var(--panel-deep)] px-3.5 py-2.5 text-xs text-zinc-200 focus:border-amber-500/50 focus:outline-none"
                  >
                    {(subjects.length > 0
                      ? subjects.map((s) => s.name)
                      : GENERAL_FOCUS_OPTIONS
                    ).map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300">
                    Pomodoro Cadence
                  </label>
                  <div className="mt-1.5 grid grid-cols-3 gap-2">
                    {PRESETS.map((p) => (
                      <button
                        key={p.value}
                        type="button"
                        onClick={() => setPreset(p.value)}
                        className={`rounded-xl border px-3 py-2 text-left transition ${
                          preset === p.value
                            ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                            : 'border-white/10 bg-black/30 text-zinc-400 hover:border-white/20'
                        }`}
                      >
                        <div className="font-mono text-xs font-semibold tabular-nums">
                          {p.label}
                        </div>
                        <div className="text-[10px] opacity-75">{p.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/30 px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    {startLocked ? (
                      <Lock className="h-4 w-4 text-rose-400" strokeWidth={1.5} />
                    ) : (
                      <Unlock className="h-4 w-4 text-emerald-400" strokeWidth={1.5} />
                    )}
                    <div>
                      <p className="text-xs font-medium text-white">
                        {startLocked ? 'Private (Start Locked)' : 'Open Table (4 Seats)'}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        Auto-locks when the 4th scholar joins
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStartLocked((prev) => !prev)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                      startLocked
                        ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                        : 'border-white/15 bg-white/5 text-zinc-300'
                    }`}
                  >
                    {startLocked ? 'Locked' : 'Open'}
                  </button>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 py-3 text-xs font-semibold text-zinc-950 shadow-[0_0_28px_rgba(245,158,11,0.3)] transition hover:brightness-110"
                >
                  Launch Room &amp; Take Seat 1
                </button>
              </form>
            ) : (
              <form onSubmit={handleJoin} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-300">
                    Room Invite Code
                  </label>
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="e.g. SEM1-7K2"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-3 font-mono text-sm uppercase tracking-wider text-white placeholder:text-zinc-500 focus:border-amber-500/50 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-black/25 px-3.5 py-2.5 text-[11px] text-zinc-400">
                  <span>Demo tables to try:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onJoinSquad('SEM1-7K2')}
                      className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-emerald-300 transition hover:bg-emerald-500/20"
                    >
                      SEM1-7K2
                    </button>
                    <button
                      type="button"
                      onClick={() => onJoinSquad('LOCKED-4')}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 font-mono text-rose-300 transition hover:bg-rose-500/20"
                    >
                      <Lock className="h-3 w-3" strokeWidth={1.5} />
                      LOCKED-4
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-white py-3 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
                >
                  Join Study Table
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
