import type { ThemeId } from '@/lib/types';
export {
  THEME_CATALOG,
  PICKER_THEMES,
  normalizeThemeId,
  getThemeSpec,
  type ThemeSpec,
  type DialStyle,
} from '@/config/themes.config';

export const TEMPLATE_CONFIG = {
  appName: 'StudySquad',
  institutionName: 'The Library',
  institutionShort: 'The Library',
  freeBadgeText: 'Open access',
  defaultThemeId: 'campus-paper' as ThemeId,
  moderationPolicy: {
    autoDisqualifyOnViolation: true,
    moderatorEmail: 'campus-mods@studysquad.campus',
  },
} as const;
