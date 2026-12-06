import type { ThemeId } from '@/lib/types';
export {
  THEME_CATALOG,
  getThemeSpec,
  type ThemeSpec,
  type DialStyle,
} from '@/config/themes.config';

export const TEMPLATE_CONFIG = {
  appName: 'StudySquad',
  institutionName: 'Global Engineering Campus',
  institutionShort: 'Global Campus · 2026',
  freeBadgeText: 'Free for worldwide students',
  defaultThemeId: 'imperial-prestige' as ThemeId,
  moderationPolicy: {
    autoDisqualifyOnViolation: true,
    moderatorEmail: 'campus-mods@studysquad.campus',
  },
} as const;
