'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  FileText,
  FolderOpen,
  GraduationCap,
  Link2,
  Monitor,
  MonitorOff,
  PlaySquare,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { AcademicVaultPanel } from '@/components/dashboard/AcademicVaultPanel';
import type { TableMediaConsentRequest } from '@/lib/table-media-consent';

interface StudyDockProps {
  approvedYoutubeUrl: string | null;
  pendingConsent: TableMediaConsentRequest | null;
  mediaNotice: string | null;
  localPlayerId: string;
  tableMemberCount: number;
  screenShareActive: boolean;
  activeSharerName: string | null;
  localScreenStream: MediaStream | null;
  remoteScreenStream: MediaStream | null;
  onRequestYoutubeStream: (url: string, title: string) => void;
  onVoteYoutubeConsent: (requestId: string, decision: 'allow' | 'reject') => void;
  onStopYoutubeStream: () => void;
  onToggleScreenShare: () => void;
}

const PRESETS = [
  { label: 'Lo-Fi Study', url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk' },
  { label: 'Dark Academia', url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY' },
  { label: 'C Pointers', url: 'https://www.youtube.com/watch?v=zuegQmMdy8M' },
];

const YOUTUBE_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com']);

/**
 * Returns the 11-character video id, or null. The URL can arrive from another player over
 * the table sync channel, so only a real YouTube host and a well-formed id are accepted;
 * anything else could steer the embed to another YouTube path.
 */
export function extractYoutubeId(rawUrl: string | null): string | null {
  if (!rawUrl) return null;
  let candidate: string | null = null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (host === 'youtu.be') {
      candidate = parsed.pathname.slice(1).split('/')[0] ?? null;
    } else if (YOUTUBE_HOSTS.has(host)) {
      candidate = parsed.pathname.startsWith('/embed/')
        ? parsed.pathname.slice('/embed/'.length).split('/')[0] ?? null
        : parsed.searchParams.get('v');
    }
  } catch {
    return null;
  }
  return candidate && YOUTUBE_VIDEO_ID.test(candidate) ? candidate : null;
}

export function StudyDock({
  approvedYoutubeUrl,
  pendingConsent,
  mediaNotice,
  localPlayerId,
  tableMemberCount,
  screenShareActive,
  activeSharerName,
  localScreenStream,
  remoteScreenStream,
  onRequestYoutubeStream,
  onVoteYoutubeConsent,
  onStopYoutubeStream,
  onToggleScreenShare,
}: StudyDockProps) {
  const [urlInput, setUrlInput] = useState(approvedYoutubeUrl ?? PRESETS[0].url);
  const [searchQuery, setSearchQuery] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const videoId = extractYoutubeId(approvedYoutubeUrl);
  const activeStream = localScreenStream ?? remoteScreenStream;

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.srcObject = activeStream ?? null;
  }, [activeStream]);

  function handleRequestVideo(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = urlInput.trim();
    if (!cleaned || !extractYoutubeId(cleaned)) return;
    onRequestYoutubeStream(cleaned, 'Shared Lecture Stream');
  }

  function handleSelectPreset(url: string, label: string) {
    setUrlInput(url);
    onRequestYoutubeStream(url, label);
  }

  function handleGoogleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    window.open(
      `https://www.google.com/search?q=${encodeURIComponent(q)}`,
      '_blank',
      'noopener,noreferrer'
    );
  }

  const isRequester = pendingConsent?.requesterId === localPlayerId;
  const alreadyVotedAllow = Boolean(
    pendingConsent?.approvedVoterIds.includes(localPlayerId)
  );

  return (
    <div className="space-y-4">
      {/* Table Computer Screen Share (100% isolated to this table) */}
      <div
        className="rounded-xl border border-white/10 bg-black/30 p-3.5"
        data-testid="screen-share-panel"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Monitor className="h-4 w-4 text-emerald-400" strokeWidth={1.5} />
            <div>
              <h3 className="font-display text-sm font-semibold text-white">
                Table Screen Share
              </h3>
              <p className="text-[11px] text-zinc-400">
                Visible only to the {tableMemberCount} seated member{tableMemberCount === 1 ? '' : 's'} here
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="toggle-screen-share"
            onClick={onToggleScreenShare}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${localScreenStream || screenShareActive
                ? 'bg-rose-500/20 text-rose-200 border border-rose-400/40 hover:bg-rose-500/30'
                : 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
              }`}
          >
            {localScreenStream ? (
              <>
                <MonitorOff className="h-3.5 w-3.5" />
                Stop Sharing
              </>
            ) : (
              <>
                <Monitor className="h-3.5 w-3.5" />
                Share Screen
              </>
            )}
          </button>
        </div>

        {(activeStream || screenShareActive) && (
          <div
            className="mt-3 rounded-xl border border-emerald-500/30 bg-black/70 overflow-hidden"
            data-testid="screen-share-live-banner"
          >
            <div className="flex items-center justify-between px-3 py-1.5 bg-emerald-500/12 text-[11px] text-emerald-200">
              <span className="font-medium">
                Screen Live · {activeSharerName ?? 'Tablemate'}
              </span>
              <span className="font-mono uppercase tracking-wider text-[10px] text-emerald-300">
                Table Only
              </span>
            </div>
            {activeStream && (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted={Boolean(localScreenStream)}
                data-testid="screen-share-stage"
                className="aspect-video w-full bg-black object-contain"
              />
            )}
          </div>
        )}
      </div>

      {/* Quick Google Access Bar */}
      <div className="border-t border-white/[0.07] pt-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-white">
            Google Study Tools
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { label: 'Scholar', href: 'https://scholar.google.com', icon: GraduationCap },
              { label: 'Docs', href: 'https://docs.google.com', icon: FileText },
              { label: 'Drive', href: 'https://drive.google.com', icon: FolderOpen },
            ].map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] font-medium text-zinc-200 transition hover:border-amber-500/40 hover:text-amber-200"
              >
                <item.icon className="h-3 w-3 text-amber-400" strokeWidth={1.5} />
                {item.label}
                <ExternalLink className="h-2.5 w-2.5 text-zinc-500" strokeWidth={1.5} />
              </a>
            ))}
          </div>
        </div>

        <form onSubmit={handleGoogleSearch} className="mt-2.5 flex gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Quick Google search..."
              aria-label="Quick Google search"
              className="w-full rounded-xl border border-white/10 bg-black/40 py-2 pl-8 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-amber-500/40 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 text-xs font-medium text-white hover:border-amber-500/40"
          >
            Search
          </button>
        </form>
      </div>

      {/* Unanimous Consent YouTube Lecture Player */}
      <div className="border-t border-white/[0.07] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PlaySquare className="h-4 w-4 text-rose-400" strokeWidth={1.5} />
            <div>
              <h3 className="font-display text-sm font-semibold text-white">
                Table YouTube Study Stream
              </h3>
              <p className="text-[11px] text-zinc-400">
                Requires 100% unanimous approval from seated tablemates
              </p>
            </div>
          </div>

          {approvedYoutubeUrl && (
            <button
              type="button"
              onClick={onStopYoutubeStream}
              className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] text-zinc-300 hover:bg-white/10"
            >
              Stop Stream
            </button>
          )}
        </div>

        {/* Pending Unanimous Consent Card */}
        {pendingConsent && pendingConsent.status === 'pending' && (
          <div
            data-testid="yt-consent-card"
            className="mt-3 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs"
          >
            <div className="font-semibold text-amber-200">
              {pendingConsent.requesterName} wants to play YouTube: {pendingConsent.videoTitle}
            </div>
            <div className="mt-1 text-[11px] text-amber-100/75 truncate">
              {pendingConsent.youtubeUrl}
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span className="text-[11px] text-amber-200/80">
                Approvals: {pendingConsent.approvedVoterIds.length}/{pendingConsent.requiredVoterIds.length}
              </span>
              {!isRequester && !alreadyVotedAllow ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="yt-consent-reject"
                    onClick={() => onVoteYoutubeConsent(pendingConsent.id, 'reject')}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 text-xs font-semibold text-rose-200 hover:bg-rose-500/35"
                  >
                    <X className="h-3 w-3" />
                    Reject
                  </button>
                  <button
                    type="button"
                    data-testid="yt-consent-allow"
                    onClick={() => onVoteYoutubeConsent(pendingConsent.id, 'allow')}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                  >
                    <Check className="h-3 w-3" />
                    Allow
                  </button>
                </div>
              ) : (
                <span className="text-[11px] text-amber-200">
                  Waiting for tablemates...
                </span>
              )}
            </div>
          </div>
        )}

        {/* Declined / Approval Status Notice */}
        {mediaNotice && (
          <div
            data-testid="yt-consent-notice"
            className="mt-2.5 flex items-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
          >
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-300" />
            <span>{mediaNotice}</span>
          </div>
        )}

        <form onSubmit={handleRequestVideo} className="mt-2.5 flex gap-2">
          <div className="relative flex-1">
            <Link2
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
              strokeWidth={1.5}
            />
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              data-testid="yt-url-input"
              placeholder="Paste YouTube URL..."
              aria-label="YouTube URL"
              className="w-full rounded-xl border border-white/10 bg-black/40 py-2 pl-8 pr-3 text-xs text-zinc-200 focus:border-amber-500/40 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            data-testid="yt-propose-btn"
            className="rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
          >
            {tableMemberCount > 1 ? 'Request Play' : 'Load'}
          </button>
        </form>

        <div className="mt-2 flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => handleSelectPreset(p.url, p.label)}
              className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-300 transition hover:border-amber-500/40 hover:text-amber-200"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="mt-3 aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black">
          {videoId ? (
            <iframe
              title="StudySquad YouTube Player"
              data-testid="yt-approved-iframe"
              src={`https://www.youtube.com/embed/${videoId}?rel=0`}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="flex h-full items-center justify-center px-4 text-center text-xs text-zinc-500">
              {tableMemberCount > 1
                ? 'Propose a YouTube video above — playback begins only if every seated member clicks Allow.'
                : 'Paste a valid YouTube link above to start studying.'}
            </div>
          )}
        </div>
      </div>

      {/* Global Engineering Academic Vault */}
      <div className="border-t border-white/[0.07] pt-4">
        <AcademicVaultPanel
          compact
          onPlayVideoUrl={(url) => {
            handleSelectPreset(url, 'Engineering Lecture');
          }}
        />
      </div>
    </div>
  );
}
