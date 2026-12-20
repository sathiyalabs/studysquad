'use client';

import { useEffect, useId, useRef, useState } from 'react';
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
  { value: '25/5', label: '25 / 5', desc: 'Short rounds' },
  { value: '50/10', label: '50 / 10', desc: 'Long focus' },
  { value: '90/15', label: '90 / 15', desc: 'Full session' },
];

export function SquadLobbyModal({
  isOpen,
  subjects = [],
  onClose,
  onCreateSquad,
  onJoinSquad,
}: SquadLobbyModalProps) {
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [roomName, setRoomName] = useState('');
  const [subjectFocus, setSubjectFocus] = useState(
    subjects[0]?.name ?? GENERAL_FOCUS_OPTIONS[0]
  );
  const [preset, setPreset] = useState<'25/5' | '50/10' | '90/15'>('25/5');
  const [startLocked, setStartLocked] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const uid = useId();
  const titleId = `${uid}-title`;
  const firstFieldRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const t = window.setTimeout(() => firstFieldRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, tab, onClose]);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    onCreateSquad({
      roomName: roomName.trim() || `${subjectFocus} table`,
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

  const label = 'block text-[0.95rem] font-semibold text-white';
  const field =
    'mt-1.5 w-full min-h-11 rounded-lg border border-white/15 bg-[var(--panel-deep)] px-3.5 text-[0.95rem] text-white placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(18,26,51,0.62)] p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="glass-panel w-full max-w-lg rounded-xl p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Users className="mt-1 h-5 w-5 text-amber-400" strokeWidth={1.7} aria-hidden="true" />
                <div>
                  <h2 id={titleId} className="font-display text-[1.4rem] font-semibold text-white">
                    {tab === 'create' ? 'Start a study room' : 'Join a study room'}
                  </h2>
                  <p className="mt-1 text-[0.95rem] text-zinc-400">
                    Four seats, one shared focus timer, and voice that stays at the table.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/15 text-zinc-300 transition hover:bg-white/5 hover:text-white"
              >
                <X className="h-4 w-4" strokeWidth={1.7} />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg border border-white/15 p-1" role="tablist" aria-label="Start or join">
              {[
                { id: 'create' as const, label: 'Start a room', icon: Plus },
                { id: 'join' as const, label: 'Join with a code', icon: DoorOpen },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  onClick={() => setTab(item.id)}
                  className={`flex min-h-11 items-center justify-center gap-2 rounded-md text-[0.95rem] font-semibold transition ${
                    tab === item.id ? 'bg-amber-500 text-[#121a33]' : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  <item.icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                  {item.label}
                </button>
              ))}
            </div>

            {tab === 'create' ? (
              <form onSubmit={handleCreate} className="mt-5 space-y-5">
                <div>
                  <label htmlFor={`${uid}-name`} className={label}>
                    Room name <span className="font-normal text-zinc-400">(optional)</span>
                  </label>
                  <input
                    ref={firstFieldRef}
                    id={`${uid}-name`}
                    type="text"
                    value={roomName}
                    maxLength={60}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="Thursday revision table"
                    className={field}
                  />
                </div>

                <div>
                  <label htmlFor={`${uid}-subject`} className={label}>
                    Subject
                  </label>
                  <select
                    id={`${uid}-subject`}
                    value={subjectFocus}
                    onChange={(e) => setSubjectFocus(e.target.value)}
                    className={field}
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

                <fieldset>
                  <legend className={label}>Focus and break, in minutes</legend>
                  <div className="mt-1.5 grid grid-cols-3 gap-2">
                    {PRESETS.map((p) => (
                      <button
                        key={p.value}
                        type="button"
                        aria-pressed={preset === p.value}
                        onClick={() => setPreset(p.value)}
                        className={`min-h-14 rounded-lg border px-3 py-2 text-left transition ${
                          preset === p.value
                            ? 'border-amber-500 bg-amber-500/15 text-white'
                            : 'border-white/15 text-zinc-300 hover:border-white/30'
                        }`}
                      >
                        <span className="block text-[0.95rem] font-semibold tabular-nums">{p.label}</span>
                        <span className="block text-[13px] text-zinc-300">{p.desc}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>

                <div className="flex items-center justify-between gap-4 rounded-lg border border-white/15 px-4 py-3">
                  <div className="flex items-start gap-2.5">
                    {startLocked ? (
                      <Lock className="mt-0.5 h-4 w-4 text-rose-400" strokeWidth={1.7} aria-hidden="true" />
                    ) : (
                      <Unlock className="mt-0.5 h-4 w-4 text-emerald-400" strokeWidth={1.7} aria-hidden="true" />
                    )}
                    <div>
                      <p className="text-[0.95rem] font-semibold text-white">
                        {startLocked ? 'Invite only' : 'Open to anyone with the code'}
                      </p>
                      <p className="text-[13px] text-zinc-400">The room closes to new people once all four seats are taken.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={startLocked}
                    aria-label="Invite only"
                    onClick={() => setStartLocked((prev) => !prev)}
                    className={`relative h-7 w-12 shrink-0 rounded-full border transition ${
                      startLocked ? 'border-amber-500 bg-amber-500' : 'border-white/25 bg-white/10'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                        startLocked ? 'left-[1.45rem]' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>

                <button
                  type="submit"
                  className="min-h-12 w-full rounded-lg bg-amber-500 text-[1rem] font-semibold text-[#121a33] transition hover:brightness-105"
                >
                  Start the room
                </button>
              </form>
            ) : (
              <form onSubmit={handleJoin} className="mt-5 space-y-5">
                <div>
                  <label htmlFor={`${uid}-code`} className={label}>
                    Room code
                  </label>
                  <input
                    ref={firstFieldRef}
                    id={`${uid}-code`}
                    type="text"
                    value={joinCode}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="DEMO-7K2"
                    className={`${field} font-code tracking-wide`}
                  />
                </div>

                <div className="rounded-lg border border-white/15 px-4 py-3 text-[0.95rem] text-zinc-300">
                  <p>No code yet? Try a sample table:</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onJoinSquad('DEMO-7K2')}
                      className="min-h-11 rounded-lg border border-white/20 px-3 font-code text-[0.9rem] text-white transition hover:border-amber-500"
                    >
                      DEMO-7K2 <span className="font-sans text-zinc-400">(open)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onJoinSquad('LOCKED-4')}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-white/20 px-3 font-code text-[0.9rem] text-white transition hover:border-amber-500"
                    >
                      <Lock className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
                      LOCKED-4 <span className="font-sans text-zinc-400">(full)</span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!joinCode.trim()}
                  className="min-h-12 w-full rounded-lg bg-amber-500 text-[1rem] font-semibold text-[#121a33] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Join the room
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
