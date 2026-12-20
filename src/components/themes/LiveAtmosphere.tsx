'use client';

import type { ThemeSpec } from '@/config/themes.config';

/**
 * The still backdrop behind the app: the theme's base colour with one soft wash of lamp
 * light at the top. Nothing moves behind study work, on any device.
 */
export function LiveAtmosphere({ theme }: { theme: ThemeSpec }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{ backgroundColor: theme.bgBase }}
    >
      <div
        className="absolute -top-48 left-1/2 h-[420px] w-[900px] -translate-x-1/2 rounded-full blur-[120px]"
        style={{ background: theme.meshPrimary }}
      />
    </div>
  );
}
