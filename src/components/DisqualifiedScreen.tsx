'use client';

import { ShieldBan } from 'lucide-react';
import { TEMPLATE_CONFIG } from '@/config/template.config';

interface DisqualifiedScreenProps {
  reason?: string | null;
  onReinstateDemo?: () => void;
}

export function DisqualifiedScreen({
  reason,
  onReinstateDemo,
}: DisqualifiedScreenProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <div className="glass-panel w-full max-w-lg rounded-3xl border border-rose-500/35 p-8">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-500/35 bg-rose-500/15 text-rose-400">
          <ShieldBan className="h-8 w-8" strokeWidth={1.5} />
        </div>

        <p className="mt-5 font-mono text-xs uppercase tracking-widest text-rose-300">
          AI MODERATION ENFORCEMENT
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold text-white">
          Account Disqualified by AI Moderation
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-zinc-300">
          {reason ||
            'Your account was automatically disqualified for submitting abusive, profane, or harassing language in a StudySquad campus space.'}
        </p>

        <div className="mt-5 rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-xs text-zinc-400">
          To appeal this automated enforcement, contact Campus Group Moderators at{' '}
          <span className="font-mono text-amber-300">
            {TEMPLATE_CONFIG.moderationPolicy.moderatorEmail}
          </span>
          .
        </div>

        {onReinstateDemo && (
          <button
            type="button"
            onClick={onReinstateDemo}
            className="mt-6 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
          >
            Moderator Review: Reinstate Account
          </button>
        )}
      </div>
    </div>
  );
}
