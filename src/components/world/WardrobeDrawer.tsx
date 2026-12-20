'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Droplets, ShieldCheck, X } from 'lucide-react';
import {
  ATELIER_COLOR_SWATCHES,
  BLAZER_STYLE_OPTIONS,
  FABRIC_WEAVE_OPTIONS,
  HAIR_COLOR_SWATCHES,
  SKIN_TONE_SWATCHES,
  HAIR_STYLE_OPTIONS,
  LUXURY_OUTFITS,
  LUXURY_PERFUMES,
  PANTS_STYLE_OPTIONS,
  SHIRT_STYLE_OPTIONS,
  SHOES_STYLE_OPTIONS,
  resolveAvatarAppearance,
} from '@/config/wardrobe.config';
import { AnimatedHangerIcon } from '@/components/ui/MotionIcons';
import { sfx } from '@/lib/sfx-engine';
import type { AvatarConfig } from '@/lib/types';

type WardrobeTab = 'outfits' | 'hair' | 'shirt' | 'blazer' | 'pants' | 'shoes' | 'fragrance';

interface WardrobeDrawerProps {
  open: boolean;
  avatar: AvatarConfig;
  onSelectOutfit: (outfitId: string) => void;
  onSelectPerfume: (perfumeId: string) => void;
  onUpdateAvatar: (patch: Partial<AvatarConfig>) => void;
  onClose: () => void;
}

const TABS: { id: WardrobeTab; label: string }[] = [
  { id: 'outfits', label: 'Outfits' },
  { id: 'hair', label: 'Skin and hair' },
  { id: 'shirt', label: 'Shirt' },
  { id: 'blazer', label: 'Blazer' },
  { id: 'pants', label: 'Pants' },
  { id: 'shoes', label: 'Shoes' },
];

export function WardrobeDrawer({
  open,
  avatar,
  onSelectOutfit,
  onSelectPerfume,
  onUpdateAvatar,
  onClose,
}: WardrobeDrawerProps) {
  const [tab, setTab] = useState<WardrobeTab>('outfits');
  const resolved = resolveAvatarAppearance(avatar);
  const activeOutfit = resolved.outfitSpec.id;
  const hairOptions = HAIR_STYLE_OPTIONS.filter(
    (h) => !h.gender || h.gender === avatar.gender
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          data-testid="wardrobe-drawer"
          initial={{ x: 42, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 42, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="glass-panel fixed right-4 top-16 bottom-24 z-40 flex w-[94vw] max-w-md flex-col rounded-3xl p-5 shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-amber-200">
                <AnimatedHangerIcon active className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold tracking-tight text-white">
                  Your look
                </h2>
                <p className="inline-flex items-center gap-1 text-[12px] text-emerald-300/90">
                  <ShieldCheck className="h-3 w-3" />
                  Campus outfits, hair and shoes
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close Wardrobe Studio"
              onClick={onClose}
              className="rounded-lg p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-4 gap-1.5">
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`wardrobe-tab-${t.id}`}
                  onClick={() => {
                    sfx.playUiClick();
                    setTab(t.id);
                  }}
                  className={`relative overflow-hidden rounded-lg border px-2 py-1.5 text-[12.5px] font-semibold transition ${
                    active
                      ? 'border-white/40 text-white'
                      : 'border-white/10 bg-black/30 text-white/60 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="wardrobe-tab-pill"
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-0 -z-10 bg-white/15"
                    />
                  )}
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto pr-1">
            {tab === 'outfits' &&
              LUXURY_OUTFITS.map((item) => {
                const active = activeOutfit === item.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => {
                      sfx.playUiClick();
                      onSelectOutfit(item.id);
                    }}
                    className={`w-full rounded-2xl border p-3 text-left transition ${
                      active
                        ? 'border-amber-400/60 bg-amber-500/12'
                        : 'border-white/10 bg-black/35 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-4 w-4 rounded-full border border-white/25"
                          style={{ backgroundColor: item.topHex }}
                        />
                        <span
                          className="h-4 w-4 rounded-full border border-white/25"
                          style={{ backgroundColor: item.bottomHex }}
                        />
                        <span className="text-xs font-bold text-white">{item.brand}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[12.5px] text-white/70">
                          {item.fabricLabel}
                        </span>
                        {active && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                      </div>
                    </div>
                    <p className="mt-1.5 text-[12.5px] font-medium text-amber-200/90">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-white/60">
                      {avatar.gender === 'female' ? item.femaleSilhouette : item.maleSilhouette}
                    </p>
                  </motion.button>
                );
              })}

            {tab === 'hair' && (
              <div className="space-y-3">
                <div>
                  <p className="mb-1.5 text-[12.5px] font-semibold text-white/70">Skin tone</p>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Skin tone">
                    {SKIN_TONE_SWATCHES.map((sw) => {
                      const active = (avatar.skinTone ?? '#FFFFFF').toLowerCase() === sw.hex.toLowerCase();
                      return (
                        <button
                          key={sw.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            sfx.playUiClick();
                            onUpdateAvatar({ skinTone: sw.hex });
                          }}
                          className={`flex min-h-10 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[12.5px] ${
                            active ? 'border-amber-400 bg-amber-500/15 text-white' : 'border-white/12 bg-black/35 text-white/75'
                          }`}
                        >
                          <span
                            className="h-4 w-4 rounded-full border border-white/30"
                            style={{ background: `linear-gradient(135deg, #f3d6bd, #f3d6bd) , ${sw.hex}`, backgroundBlendMode: 'multiply' }}
                          />
                          {sw.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-[12px] font-semibold text-white/55">
                    Hair colour
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {HAIR_COLOR_SWATCHES.map((sw) => {
                      const active = resolved.hairColorHex.toLowerCase() === sw.hex.toLowerCase();
                      return (
                        <button
                          key={sw.id}
                          type="button"
                          onClick={() => {
                            sfx.playUiClick();
                            onUpdateAvatar({ hairColorHex: sw.hex, hairColor: sw.hex });
                          }}
                          className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[12.5px] ${
                            active ? 'border-amber-400 bg-amber-500/15 text-white' : 'border-white/12 bg-black/35 text-white/70'
                          }`}
                        >
                          <span className="h-3 w-3 rounded-full border border-white/30" style={{ backgroundColor: sw.hex }} />
                          {sw.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="space-y-2">
                  {hairOptions.map((opt) => {
                    const active = resolved.hairStyleId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`hair-option-${opt.id}`}
                        onClick={() => {
                          sfx.playUiClick();
                          onUpdateAvatar({ hairStyleId: opt.id });
                        }}
                        className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left ${
                          active ? 'border-amber-400/60 bg-amber-500/12' : 'border-white/10 bg-black/35 hover:border-white/25'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-semibold text-white">{opt.label}</p>
                          <p className="text-[12px] text-white/60">{opt.detail}</p>
                        </div>
                        {active && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'shirt' && (
              <div className="space-y-3">
                <div>
                  <p className="mb-1.5 text-[12px] font-semibold text-white/55">
                    Shirt Tone
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ATELIER_COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        title={sw.label}
                        aria-label={`Shirt color ${sw.label}`}
                        onClick={() => {
                          sfx.playUiClick();
                          onUpdateAvatar({ shirtColorHex: sw.hex });
                        }}
                        className={`h-6 w-6 rounded-full border-2 ${
                          resolved.shirtColorHex.toLowerCase() === sw.hex.toLowerCase()
                            ? 'border-amber-400 scale-110'
                            : 'border-white/25'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  {SHIRT_STYLE_OPTIONS.map((opt) => {
                    const active = resolved.shirtStyleId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`shirt-option-${opt.id}`}
                        onClick={() => {
                          sfx.playUiClick();
                          onUpdateAvatar({ shirtStyleId: opt.id });
                        }}
                        className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left ${
                          active ? 'border-amber-400/60 bg-amber-500/12' : 'border-white/10 bg-black/35 hover:border-white/25'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-semibold text-white">{opt.label}</p>
                          <p className="text-[12px] text-white/60">{opt.detail}</p>
                        </div>
                        {active && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'blazer' && (
              <div className="space-y-3">
                <div>
                  <p className="mb-1.5 text-[12px] font-semibold text-white/55">
                    Blazer / Jacket Color &amp; Weave
                  </p>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {ATELIER_COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        title={sw.label}
                        aria-label={`Blazer color ${sw.label}`}
                        onClick={() => {
                          sfx.playUiClick();
                          onUpdateAvatar({ blazerColorHex: sw.hex });
                        }}
                        className={`h-6 w-6 rounded-full border-2 ${
                          resolved.blazerColorHex.toLowerCase() === sw.hex.toLowerCase()
                            ? 'border-amber-400 scale-110'
                            : 'border-white/25'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {FABRIC_WEAVE_OPTIONS.map((fw) => (
                      <button
                        key={fw.id}
                        type="button"
                        onClick={() => {
                          sfx.playUiClick();
                          onUpdateAvatar({ fabricWeave: fw.id });
                        }}
                        className={`rounded-lg border px-2 py-1 text-[12px] font-mono ${
                          resolved.fabricWeave === fw.id
                            ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                            : 'border-white/12 bg-black/35 text-white/65'
                        }`}
                      >
                        {fw.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  {BLAZER_STYLE_OPTIONS.map((opt) => {
                    const active = resolved.blazerStyleId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`blazer-option-${opt.id}`}
                        onClick={() => {
                          sfx.playUiClick();
                          onUpdateAvatar({ blazerStyleId: opt.id });
                        }}
                        className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left ${
                          active ? 'border-amber-400/60 bg-amber-500/12' : 'border-white/10 bg-black/35 hover:border-white/25'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-semibold text-white">{opt.label}</p>
                          <p className="text-[12px] text-white/60">{opt.detail}</p>
                        </div>
                        {active && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'pants' && (
              <div className="space-y-3">
                <div>
                  <p className="mb-1.5 text-[12px] font-semibold text-white/55">
                    Baggy Trouser Color
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ATELIER_COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        title={sw.label}
                        aria-label={`Pants color ${sw.label}`}
                        onClick={() => {
                          sfx.playUiClick();
                          onUpdateAvatar({ pantsColorHex: sw.hex });
                        }}
                        className={`h-6 w-6 rounded-full border-2 ${
                          resolved.pantsColorHex.toLowerCase() === sw.hex.toLowerCase()
                            ? 'border-amber-400 scale-110'
                            : 'border-white/25'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  {PANTS_STYLE_OPTIONS.map((opt) => {
                    const active = resolved.pantsStyleId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`pants-option-${opt.id}`}
                        onClick={() => {
                          sfx.playUiClick();
                          onUpdateAvatar({ pantsStyleId: opt.id });
                        }}
                        className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left ${
                          active ? 'border-amber-400/60 bg-amber-500/12' : 'border-white/10 bg-black/35 hover:border-white/25'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-semibold text-white">{opt.label}</p>
                          <p className="text-[12px] text-white/60">{opt.detail}</p>
                        </div>
                        {active && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'shoes' && (
              <div className="space-y-3">
                <div>
                  <p className="mb-1.5 text-[12px] font-semibold text-white/55">
                    Footwear Material Color
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ATELIER_COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        title={sw.label}
                        aria-label={`Shoes color ${sw.label}`}
                        onClick={() => {
                          sfx.playUiClick();
                          onUpdateAvatar({ shoesColorHex: sw.hex });
                        }}
                        className={`h-6 w-6 rounded-full border-2 ${
                          resolved.shoesColorHex.toLowerCase() === sw.hex.toLowerCase()
                            ? 'border-amber-400 scale-110'
                            : 'border-white/25'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  {SHOES_STYLE_OPTIONS.map((opt) => {
                    const active = resolved.shoesStyleId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`shoes-option-${opt.id}`}
                        onClick={() => {
                          sfx.playUiClick();
                          onUpdateAvatar({ shoesStyleId: opt.id });
                        }}
                        className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left ${
                          active ? 'border-amber-400/60 bg-amber-500/12' : 'border-white/10 bg-black/35 hover:border-white/25'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-semibold text-white">{opt.label}</p>
                          <p className="text-[12px] text-white/60">{opt.detail}</p>
                        </div>
                        {active && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'fragrance' &&
              LUXURY_PERFUMES.map((scent) => {
                const active = avatar.perfumeId === scent.id;
                return (
                  <motion.button
                    key={scent.id}
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => {
                      sfx.playAtomizerMist();
                      onSelectPerfume(scent.id);
                    }}
                    className={`w-full rounded-2xl border p-3 text-left transition ${
                      active
                        ? 'border-amber-400/60 bg-amber-500/12'
                        : 'border-white/10 bg-black/35 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[12px] text-white/55">
                          {scent.brand}
                        </span>
                        <p className="text-xs font-bold text-white">{scent.name}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-3 w-3 rounded-full border border-white/30"
                          style={{ backgroundColor: scent.shimmerHex }}
                        />
                        {active ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Droplets className="h-3.5 w-3.5 text-white/40" />
                        )}
                      </div>
                    </div>
                    <p className="mt-1 font-mono text-[12px] text-amber-200/80">{scent.notes}</p>
                  </motion.button>
                );
              })}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
