'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Command,
  LayoutGrid,
  MessageSquare,
  Palette,
  Search,
  Users,
  X,
} from 'lucide-react';
import { THEME_CATALOG } from '@/config/template.config';
import { DEFAULT_SEM1_SUBJECTS } from '@/lib/planner-logic';
import { useThemeStudio } from '@/components/ThemeProvider';

export function CommandPaletteButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent('studysquad:open-cmdk'))}
      aria-label="Open Command Palette"
      className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-zinc-300 transition hover:border-white/25 hover:text-white lg:inline-flex"
    >
      <Search className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.5} />
      <span>Quick Jump</span>
      <kbd className="rounded border border-white/15 bg-black/40 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
        ⌘K
      </kbd>
    </button>
  );
}

export function CommandPalette() {
  const router = useRouter();
  const { setThemeId } = useThemeStudio();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const onCustomOpen = () => setOpen(true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('studysquad:open-cmdk', onCustomOpen);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('studysquad:open-cmdk', onCustomOpen);
    };
  }, []);

  const q = query.trim().toLowerCase();

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutGrid },
    { label: 'Common Room', path: '/common-room', icon: MessageSquare },
    { label: 'Live Table · SEM1-7K2', path: '/room/SEM1-7K2', icon: Users },
    { label: 'Home', path: '/', icon: BookOpen },
  ].filter((item) => !q || item.label.toLowerCase().includes(q));

  const themeItems = THEME_CATALOG.filter(
    (t) =>
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.subtitle.toLowerCase().includes(q) ||
      t.tag.toLowerCase().includes(q)
  );

  const subjectItems = DEFAULT_SEM1_SUBJECTS.filter(
    (s) => !q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-24 backdrop-blur-md"
          onClick={() => setOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-xl overflow-hidden rounded-3xl"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3.5">
              <Command className="h-4 w-4 text-zinc-400" strokeWidth={1.5} />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to 2026 subject, switch theme (GTA, Blue Lock, Naruto)..."
                aria-label="Command palette search"
                className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close command palette"
                className="rounded-lg p-1 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="max-h-[380px] space-y-4 overflow-y-auto p-4">
              {navItems.length > 0 && (
                <div>
                  <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
                    Navigation
                  </p>
                  <div className="space-y-1">
                    {navItems.map((item) => (
                      <button
                        key={item.path}
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          router.push(item.path);
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-xs font-medium text-zinc-200 transition hover:bg-white/[0.06] hover:text-white"
                      >
                        <item.icon className="h-4 w-4 text-amber-400" strokeWidth={1.5} />
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {themeItems.length > 0 && (
                <div>
                  <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
                    Switch Theme Atmosphere
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {themeItems.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setThemeId(t.id);
                          setOpen(false);
                        }}
                        className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-left text-xs text-zinc-200 transition hover:border-white/25 hover:bg-white/[0.06]"
                      >
                        <Palette className="h-3.5 w-3.5 shrink-0" style={{ color: t.accentPrimary }} strokeWidth={1.5} />
                        <span className="truncate">{t.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {subjectItems.length > 0 && (
                <div>
                  <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
                    Global Engineering Courses
                  </p>
                  <div className="space-y-1">
                    {subjectItems.map((s) => (
                      <button
                        key={s.code}
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          router.push('/dashboard');
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-zinc-300 transition hover:bg-white/[0.06] hover:text-white"
                      >
                        <span className="truncate">{s.name}</span>
                        <span className="font-mono text-[10px] text-zinc-500">
                          {s.credits} Cr
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
