'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Palette, RotateCcw, Upload, X } from 'lucide-react';
import { TEMPLATE_CONFIG, THEME_CATALOG } from '@/config/template.config';
import { useThemeStudio } from '@/components/ThemeProvider';

export function BrandLogoMonogram({ customLogoUrl }: { customLogoUrl: string | null }) {
  if (customLogoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={customLogoUrl}
        alt="Institution Logo"
        className="h-6 w-6 rounded-md object-contain"
      />
    );
  }
  return (
    <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none" aria-hidden="true">
      <path
        d="M14 2.5L24.5 8.5V19.5L14 25.5L3.5 19.5V8.5L14 2.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M9.5 11.5C9.5 10.1 10.6 9 12 9H16C17.4 9 18.5 10.1 18.5 11.5C18.5 12.9 17.4 13.7 14 14C10.6 14.3 9.5 15.1 9.5 16.5C9.5 17.9 10.6 19 12 19H16C17.4 19 18.5 17.9 18.5 16.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BrandStudioButton() {
  const { themeId, theme, customLogoUrl, setThemeId, setCustomLogoUrl } =
    useThemeStudio();
  const [open, setOpen] = useState(false);
  const [logoUrlInput, setLogoUrlInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open Theme and Brand Studio"
        data-testid="brand-studio-btn"
        className="group flex items-center gap-2.5 rounded-2xl border border-white/14 bg-[var(--panel-deep)]/85 px-3 py-1.5 text-left shadow-xl backdrop-blur-md transition hover:border-white/30 hover:bg-[#141720]/90"
      >
        <div
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 transition"
          style={{
            backgroundColor: `${theme.accentPrimary}25`,
            color: theme.accentPrimary,
            boxShadow: `0 0 18px ${theme.accentPrimary}30`,
          }}
        >
          <BrandLogoMonogram customLogoUrl={customLogoUrl} />
        </div>
        <div className="hidden sm:block">
          <div className="flex items-center gap-2">
            <span className="font-display text-sm font-bold tracking-tight text-white">
              {TEMPLATE_CONFIG.appName}
            </span>
            <span
              className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold"
              style={{
                borderColor: `${theme.accentPrimary}55`,
                backgroundColor: `${theme.accentPrimary}18`,
                color: theme.accentPrimary,
              }}
            >
              Themes &amp; Logo
              <ChevronDown
                className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`}
                strokeWidth={1.75}
              />
            </span>
          </div>
          <p className="text-[10px] font-medium tracking-wide text-zinc-400">
            {TEMPLATE_CONFIG.institutionName}
          </p>
        </div>
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="glass-panel fixed left-4 right-4 top-20 z-50 mx-auto max-w-xl rounded-3xl p-5 sm:absolute sm:left-0 sm:right-auto sm:top-14 sm:w-[460px]"
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <div className="flex items-center gap-2">
                  <Palette
                    className="h-4 w-4"
                    style={{ color: theme.accentPrimary }}
                    strokeWidth={1.5}
                  />
                  <div>
                    <h3 className="font-display text-sm font-semibold text-white">
                      Theme &amp; Brand Studio
                    </h3>
                    <p className="text-[11px] text-zinc-400">
                      {THEME_CATALOG.length} themes and your own logo
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close theme studio"
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>

              {/* 8 Theme Grid */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 max-h-[320px] overflow-y-auto pr-1">
                {THEME_CATALOG.map((spec) => {
                  const selected = spec.id === themeId;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      onClick={() => setThemeId(spec.id)}
                      className={`group relative flex flex-col overflow-hidden rounded-2xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-white/50 bg-white/[0.08]'
                          : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                      }`}
                    >
                      <div
                        className="mb-2 h-8 w-full rounded-xl border border-white/15"
                        style={{ background: spec.previewGradient }}
                      />
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-semibold text-white">
                          {spec.name}
                        </span>
                        {selected && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" strokeWidth={2} />
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[10px] text-zinc-400">
                        {spec.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Custom Logo Upload / Paste */}
              <div className="mt-4 border-t border-white/[0.08] pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-zinc-300">
                    Custom Campus / Club Logo (PNG / SVG)
                  </span>
                  {customLogoUrl && (
                    <button
                      type="button"
                      onClick={() => setCustomLogoUrl(null)}
                      className="inline-flex items-center gap-1 text-[10px] text-rose-300 hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
                      Reset Default
                    </button>
                  )}
                </div>

                <div className="mt-2 flex gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/svg+xml,image/jpeg,image/webp"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-1.5 text-[11px] font-medium text-white hover:border-white/25"
                  >
                    <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Upload
                  </button>
                  <input
                    type="url"
                    value={logoUrlInput}
                    onChange={(e) => setLogoUrlInput(e.target.value)}
                    placeholder="Or paste logo image URL..."
                    className="flex-1 rounded-xl border border-white/10 bg-black/40 px-2.5 py-1.5 text-[11px] text-white placeholder:text-zinc-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (logoUrlInput.trim()) {
                        setCustomLogoUrl(logoUrlInput.trim());
                        setLogoUrlInput('');
                      }
                    }}
                    className="rounded-xl border border-white/10 bg-white/[0.08] px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-white/15"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
