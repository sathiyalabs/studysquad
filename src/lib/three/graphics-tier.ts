import type { GraphicsTier } from '@/components/world/LibraryWorld';

export const GRAPHICS_TIER_KEY = 'studysquad_graphics_tier_v1';

interface DeviceHints {
  deviceMemory?: number;
  hardwareConcurrency?: number;
  coarsePointer?: boolean;
  shortestScreenSide?: number;
  saveData?: boolean;
}

/**
 * Picks a starting 3D quality for this device. Phones, low-memory laptops and data-saver mode
 * start on Ultra-Lite; strong desktops start on Smooth. 4K Studio is only ever chosen by the user.
 */
export function pickGraphicsTier(hints: DeviceHints): GraphicsTier {
  const lowMemory = typeof hints.deviceMemory === 'number' && hints.deviceMemory <= 4;
  const fewCores = typeof hints.hardwareConcurrency === 'number' && hints.hardwareConcurrency <= 4;
  const smallTouch = Boolean(hints.coarsePointer) && (hints.shortestScreenSide ?? 9999) < 600;
  if (hints.saveData || lowMemory || fewCores || smallTouch) return 'ultra-lite';
  return 'smooth';
}

export function loadInitialGraphicsTier(): GraphicsTier {
  if (typeof window === 'undefined') return 'smooth';
  const saved = window.localStorage.getItem(GRAPHICS_TIER_KEY);
  if (saved === 'ultra-lite' || saved === 'smooth' || saved === '4k-studio') return saved;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return pickGraphicsTier({
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
    coarsePointer: window.matchMedia?.('(pointer: coarse)').matches,
    shortestScreenSide: Math.min(window.screen?.width ?? 9999, window.screen?.height ?? 9999),
    saveData: nav.connection?.saveData,
  });
}

export function saveGraphicsTier(tier: GraphicsTier): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(GRAPHICS_TIER_KEY, tier);
}
