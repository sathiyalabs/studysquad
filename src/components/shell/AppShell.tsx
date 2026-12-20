'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookMarked,
  Calculator,
  CalendarDays,
  Clock,
  DoorOpen,
  LayoutGrid,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
import type { Profile } from '@/lib/types';
import { FOREIGN_LANGUAGE_OPTIONS } from '@/lib/sgpa-logic';
import { BrandStudioButton } from '@/components/BrandStudioPopover';
import { useThemeStudio } from '@/components/ThemeProvider';
import { institutionLabel, useStudyProfile } from '@/lib/study-profile';

export type DashboardTab = 'overview' | 'syllabus' | 'sgpa' | 'history';

interface AppShellProps {
  pageTitle: string;
  pageSubtitle?: string;
  profile: Profile | null;
  /** Kept for callers; sign-out now works with or without Supabase. */
  isConfigured?: boolean;
  activeRoute: 'dashboard' | 'common-room';
  activeTab?: DashboardTab;
  onTabChange?: (tab: DashboardTab) => void;
  onOpenNewRoom: () => void;
  onJoinCode: (code: string) => void;
  onSignOut?: () => void;
  extraHeaderAction?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  pageTitle,
  pageSubtitle = 'The Library · Study',
  profile,
  activeRoute,
  activeTab = 'overview',
  onTabChange,
  onOpenNewRoom,
  onJoinCode,
  onSignOut,
  extraHeaderAction,
  children,
}: AppShellProps) {
  const router = useRouter();
  const { theme, selectedLanguageCode, setSelectedLanguageCode } = useThemeStudio();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinCode, setJoinCode] = useState('');

  const hours = profile ? (profile.total_study_minutes / 60).toFixed(1) : '0.0';
  const { profile: studyProfile, loaded: studyProfileLoaded } = useStudyProfile();
  const campusLabel = institutionLabel(studyProfile);

  const navItems: {
    id: string;
    label: string;
    icon: typeof LayoutGrid;
    active: boolean;
    onClick: () => void;
  }[] = [
    {
      id: 'overview',
      label: 'Overview',
      icon: LayoutGrid,
      active: activeRoute === 'dashboard' && activeTab === 'overview',
      onClick: () => {
        if (activeRoute === 'dashboard' && onTabChange) {
          onTabChange('overview');
        } else {
          router.push('/dashboard');
        }
        setMobileOpen(false);
      },
    },
    {
      id: 'syllabus',
      label: 'Syllabus and notes',
      icon: BookMarked,
      active: activeRoute === 'dashboard' && activeTab === 'syllabus',
      onClick: () => {
        if (activeRoute === 'dashboard' && onTabChange) {
          onTabChange('syllabus');
        } else {
          router.push('/dashboard?tab=syllabus');
        }
        setMobileOpen(false);
      },
    },
    {
      id: 'sgpa',
      label: 'Grade predictor',
      icon: Calculator,
      active: activeRoute === 'dashboard' && activeTab === 'sgpa',
      onClick: () => {
        if (activeRoute === 'dashboard' && onTabChange) {
          onTabChange('sgpa');
        } else {
          router.push('/dashboard?tab=sgpa');
        }
        setMobileOpen(false);
      },
    },
    {
      id: 'rooms',
      label: 'Study rooms',
      icon: Users,
      active: false,
      onClick: () => {
        setMobileOpen(false);
        onOpenNewRoom();
      },
    },
    {
      id: 'common-room',
      label: 'The 3D library',
      icon: MessageSquare,
      active: activeRoute === 'common-room',
      onClick: () => {
        setMobileOpen(false);
        router.push('/common-room');
      },
    },
    {
      id: 'history',
      label: 'Focus log',
      icon: CalendarDays,
      active: activeRoute === 'dashboard' && activeTab === 'history',
      onClick: () => {
        if (activeRoute === 'dashboard' && onTabChange) {
          onTabChange('history');
        } else {
          router.push('/dashboard?tab=history');
        }
        setMobileOpen(false);
      },
    },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        {/* Top Brand & Theme Studio Card */}
        <div>
          <BrandStudioButton />
          <div className="mt-2.5 flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-1.5 text-[11px]">
            <span className="text-white/55">Theme</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-white/85">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: theme.accentPrimary }}
              />
              {theme.name}
            </span>
          </div>
        </div>

        {/* Primary Vertical Navigation */}
        <nav aria-label="Workspace navigation" className="space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`relative flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                item.active ? 'text-white' : 'text-white/55 hover:bg-white/[0.04] hover:text-white'
              }`}
            >
              {item.active && (
                <motion.span
                  layoutId="sidebarNavPill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl border border-white/10 bg-white/[0.08]"
                />
              )}
              <item.icon className="relative z-10 h-4 w-4 shrink-0" strokeWidth={1.6} />
              <span className="relative z-10 truncate">{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Where the student studies (saved on this device) */}
        <div className="border-t border-white/[0.07] pt-4">
          <p className="text-[10px] font-medium uppercase tracking-widest text-white/50">Your campus</p>
          {studyProfileLoaded && campusLabel ? (
            <div className="mt-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2.5">
              <p className="truncate text-xs font-medium text-white/90" title={campusLabel}>
                {campusLabel}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-white/55">
                {[studyProfile.program, studyProfile.year ? `Year ${studyProfile.year}` : null].filter(Boolean).join(' · ')}
              </p>
              <Link href="/welcome?next=/dashboard" className="mt-1.5 inline-block text-[11px] font-medium text-white/70 underline-offset-2 hover:text-white hover:underline">
                Edit
              </Link>
            </div>
          ) : (
            <Link
              href="/welcome?next=/dashboard"
              className="mt-2 block rounded-xl border border-dashed border-white/20 px-3 py-2.5 text-xs text-white/75 transition hover:border-white/40 hover:text-white"
            >
              Add your college, course and year
            </Link>
          )}
          {studyProfile.institutionId === 'srm-ktr' && (
            <div className="mt-3">
              <label htmlFor="sidebar-lang-select" className="block text-[10px] font-medium uppercase tracking-widest text-white/50">
                Language elective
              </label>
              <select
                id="sidebar-lang-select"
                value={selectedLanguageCode}
                onChange={(e) => setSelectedLanguageCode(e.target.value)}
                className="mt-2 w-full rounded-xl border border-white/10 bg-black/35 px-2.5 py-2 text-xs text-white/90 focus:border-white/25 focus:outline-none"
              >
                {FOREIGN_LANGUAGE_OPTIONS.map((lang) => (
                  <option key={lang.code} value={lang.code} className="bg-[var(--panel-deep)]">
                    {lang.name.replace('Foreign Language — ', '')} ({lang.code})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Status Pill & Quick Jump (pb-14 keeps clear of Next.js bottom-left badge) */}
      <div className="space-y-2 border-t border-white/[0.07] pt-4 pb-14">
        {profile && (
          <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2 text-xs text-white/75">
            <span className="font-mono tabular-nums">{profile.streak_count}d streak</span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums text-white/65">
              <Clock className="h-3.5 w-3.5 text-white/50" strokeWidth={1.6} />
              {hours}h
            </span>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('studysquad:open-cmdk'))}
            className="flex flex-1 items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-white/60 transition hover:border-white/25 hover:text-white"
          >
            <span className="inline-flex items-center gap-1.5">
              <Search className="h-3.5 w-3.5" strokeWidth={1.6} />
              Quick Jump
            </span>
            <kbd className="font-mono text-[10px] text-white/45">⌘K</kbd>
          </button>
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              title="Sign out"
              className="rounded-xl border border-white/10 bg-white/[0.03] p-2 text-white/55 transition hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full">
      {/* Desktop Fixed Left Sidebar (248px) */}
      <aside className="relative z-40 hidden w-[248px] shrink-0 border-r border-white/[0.08] bg-black/30 backdrop-blur-2xl lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex lg:hidden"
          >
            <div
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="relative z-10 h-full w-[260px] border-r border-white/10 bg-[var(--panel-deep)]"
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="absolute right-3 top-3 rounded-lg p-1.5 text-white/60 hover:text-white"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
              {sidebarContent}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Full-Bleed Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Minimal 64px Top Workspace Header (Max 3 items) */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-white/[0.07] bg-black/30 px-4 backdrop-blur-2xl sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg border border-white/10 p-1.5 text-white/70 lg:hidden"
            >
              <Menu className="h-4 w-4" strokeWidth={1.6} />
            </button>
            <div className="flex items-baseline gap-3 min-w-0">
              <h1 className="truncate font-display text-lg font-semibold tracking-tight text-white">
                {pageTitle}
              </h1>
              <span className="hidden truncate text-xs text-white/45 sm:inline">
                {pageSubtitle}
              </span>
            </div>
          </div>

          <div className="relative flex items-center gap-2.5 shrink-0">
            {extraHeaderAction}

            <button
              type="button"
              onClick={() => setJoinOpen((prev) => !prev)}
              aria-expanded={joinOpen}
              aria-label="Join a room with a code"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2 text-xs font-medium text-white/80 transition hover:border-white/25 hover:text-white"
            >
              <DoorOpen className="h-4 w-4 text-white/60" strokeWidth={1.6} aria-hidden="true" />
              <span className="hidden sm:inline">Join with code</span>
            </button>

            <button
              type="button"
              onClick={onOpenNewRoom}
              aria-label="New study room"
              className="btn-theme-primary inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition"
            >
              <Plus className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
              <span className="hidden sm:inline">New study room</span>
            </button>

            <AnimatePresence>
              {joinOpen && (
                <motion.form
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (joinCode.trim()) {
                      setJoinOpen(false);
                      onJoinCode(joinCode.trim().toUpperCase());
                    }
                  }}
                  className="glass-panel absolute right-0 top-12 z-40 flex w-[min(18rem,calc(100vw-2rem))] gap-2 p-2.5"
                >
                  <input
                    type="text"
                    autoFocus
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="Room code"
                    aria-label="Join room code"
                    className="flex-1 rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 font-mono text-xs uppercase text-white placeholder:text-white/40 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="btn-theme-primary rounded-lg px-3 py-1.5 text-xs font-semibold"
                  >
                    Join
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </header>

        <main className="flex-1 px-6 py-6 lg:px-8">{children}</main>

        <footer className="border-t border-white/[0.06] px-6 py-3 text-[11px] text-white/40 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>StudySquad v0.1.0</span>
            <span className="flex flex-wrap items-center gap-4">
              <Link href="/" className="hover:text-white/70">
                Home
              </Link>
              <Link href="/library" className="hover:text-white/70">
                Reading library
              </Link>
              <Link href="/about#privacy" className="hover:text-white/70">
                Privacy
              </Link>
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
