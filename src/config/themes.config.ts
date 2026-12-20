import type { ThemeId } from '@/lib/types';

export type DialStyle =
  | 'chronometer'
  | 'vice-arc'
  | 'ego-radar'
  | 'chakra-seal'
  | 'match-clock'
  | 'scoreboard'
  | 'terminal-hud'
  | 'swiss-minimal';

export interface ThemeSpec {
  id: ThemeId;
  name: string;
  subtitle: string;
  tag: string;
  bgBase: string;
  meshPrimary: string;
  meshSecondary: string;
  glassBg: string;
  glassBorder: string;
  specularTop: string;
  cardRadius: string;
  cardClipPath: string;
  headingItalic: boolean;
  headingTracking: string;
  accentPrimary: string;
  accentSecondary: string;
  accentTextOnPrimary: string;
  ringFocus: string;
  ringBreak: string;
  /** Light themes flip the app's white-on-dark utilities to ink-on-paper. */
  isLight?: boolean;
  dialStyle: DialStyle;
  spring: { stiffness: number; damping: number };
  previewGradient: string;
  motif:
    | 'campus-grid'
    | 'vice-horizon'
    | 'bluelock-hex'
    | 'naruto-embers'
    | 'football-pitch'
    | 'cricket-floodlight'
    | 'cyber-hud'
    | 'zen-arch';
}

export const THEME_CATALOG: ThemeSpec[] = [
  {
    id: 'campus-paper',
    name: 'Reading Room',
    subtitle: 'Limewash, indigo ink and turmeric, like the hall by day',
    tag: 'DAY',
    bgBase: '#F1F2F5',
    meshPrimary: 'rgba(232, 168, 49, 0.10)',
    meshSecondary: 'rgba(28, 39, 71, 0.05)',
    glassBg: 'rgba(255, 255, 255, 0.94)',
    glassBorder: 'rgba(28, 39, 71, 0.13)',
    specularTop: 'rgba(255, 255, 255, 0.9)',
    cardRadius: '12px',
    cardClipPath: 'none',
    headingItalic: false,
    headingTracking: '-0.01em',
    accentPrimary: '#E8A831',
    accentSecondary: '#1C2747',
    accentTextOnPrimary: '#121A33',
    ringFocus: '#E8A831',
    ringBreak: '#2D6A52',
    isLight: true,
    dialStyle: 'swiss-minimal',
    spring: { stiffness: 380, damping: 34 },
    previewGradient: 'linear-gradient(135deg, #F1F2F5 0%, #E6E8EE 55%, #E8A831 100%)',
    motif: 'campus-grid',
  },
  {
    id: 'imperial-prestige',
    name: 'Night Library',
    subtitle: 'Indigo night and lamp light, for late study',
    tag: 'NIGHT',
    bgBase: '#121A33',
    meshPrimary: 'rgba(232, 168, 49, 0.12)',
    meshSecondary: 'rgba(166, 58, 44, 0.10)',
    glassBg: 'rgba(28, 39, 71, 0.82)',
    glassBorder: 'rgba(233, 223, 203, 0.14)',
    specularTop: 'rgba(255, 255, 255, 0.08)',
    cardRadius: '12px',
    cardClipPath: 'none',
    headingItalic: false,
    headingTracking: '-0.01em',
    accentPrimary: '#E8A831',
    accentSecondary: '#E9DFCB',
    accentTextOnPrimary: '#121A33',
    ringFocus: '#E8A831',
    ringBreak: '#5FB08C',
    dialStyle: 'swiss-minimal',
    spring: { stiffness: 380, damping: 34 },
    previewGradient: 'linear-gradient(135deg, #121A33 0%, #1C2747 55%, #E8A831 100%)',
    motif: 'campus-grid',
  },
  {
    id: 'gta-vice',
    name: 'Sunset Neon',
    subtitle: 'Twilight magenta and cyan haze',
    tag: 'VICE',
    bgBase: '#12071A',
    meshPrimary: 'rgba(244, 63, 94, 0.42)',
    meshSecondary: 'rgba(34, 211, 238, 0.30)',
    glassBg: 'rgba(26, 12, 36, 0.54)',
    glassBorder: 'rgba(251, 113, 133, 0.24)',
    specularTop: 'rgba(34, 211, 238, 0.32)',
    cardRadius: '22px',
    cardClipPath: 'none',
    headingItalic: true,
    headingTracking: '-0.03em',
    accentPrimary: '#FB7185',
    accentSecondary: '#22D3EE',
    accentTextOnPrimary: '#0C0612',
    ringFocus: '#FB7185',
    ringBreak: '#22D3EE',
    dialStyle: 'vice-arc',
    spring: { stiffness: 380, damping: 30 },
    previewGradient: 'linear-gradient(135deg, #1E0B24 0%, #F43F5E 55%, #22D3EE 100%)',
    motif: 'vice-horizon',
  },
  {
    id: 'blue-lock',
    name: 'Striker Blue',
    subtitle: 'Carbon arena & electric cobalt spotlights',
    tag: 'PITCH',
    bgBase: '#040916',
    meshPrimary: 'rgba(0, 102, 255, 0.42)',
    meshSecondary: 'rgba(56, 189, 248, 0.26)',
    glassBg: 'rgba(8, 15, 30, 0.62)',
    glassBorder: 'rgba(56, 189, 248, 0.26)',
    specularTop: 'rgba(56, 189, 248, 0.36)',
    cardRadius: '6px',
    cardClipPath:
      'polygon(12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 12px)',
    headingItalic: true,
    headingTracking: '-0.025em',
    accentPrimary: '#2563EB',
    accentSecondary: '#38BDF8',
    accentTextOnPrimary: '#FFFFFF',
    ringFocus: '#38BDF8',
    ringBreak: '#34D399',
    dialStyle: 'ego-radar',
    spring: { stiffness: 440, damping: 32 },
    previewGradient: 'linear-gradient(135deg, #030712 0%, #0066FF 65%, #38BDF8 100%)',
    motif: 'bluelock-hex',
  },
  {
    id: 'naruto-sage',
    name: 'Ember Night',
    subtitle: 'Sumi-ink charcoal & drifting amber embers',
    tag: 'EMBER',
    bgBase: '#110A06',
    meshPrimary: 'rgba(234, 88, 12, 0.38)',
    meshSecondary: 'rgba(245, 158, 11, 0.24)',
    glassBg: 'rgba(24, 15, 10, 0.58)',
    glassBorder: 'rgba(251, 146, 60, 0.24)',
    specularTop: 'rgba(251, 191, 36, 0.28)',
    cardRadius: '12px',
    cardClipPath: 'none',
    headingItalic: false,
    headingTracking: '-0.03em',
    accentPrimary: '#F97316',
    accentSecondary: '#FBBF24',
    accentTextOnPrimary: '#0A0705',
    ringFocus: '#F97316',
    ringBreak: '#34D399',
    dialStyle: 'chakra-seal',
    spring: { stiffness: 400, damping: 30 },
    previewGradient: 'linear-gradient(135deg, #170D06 0%, #EA580C 60%, #FBBF24 100%)',
    motif: 'naruto-embers',
  },
  {
    id: 'football-ucl',
    name: 'Night Match',
    subtitle: 'Midnight stadium haze & turf emerald',
    tag: 'MATCH',
    bgBase: '#05100C',
    meshPrimary: 'rgba(16, 185, 129, 0.34)',
    meshSecondary: 'rgba(59, 130, 246, 0.16)',
    glassBg: 'rgba(8, 22, 17, 0.58)',
    glassBorder: 'rgba(16, 185, 129, 0.24)',
    specularTop: 'rgba(16, 185, 129, 0.30)',
    cardRadius: '14px',
    cardClipPath: 'none',
    headingItalic: false,
    headingTracking: '-0.03em',
    accentPrimary: '#10B981',
    accentSecondary: '#E2E8F0',
    accentTextOnPrimary: '#04120D',
    ringFocus: '#10B981',
    ringBreak: '#60A5FA',
    dialStyle: 'match-clock',
    spring: { stiffness: 410, damping: 32 },
    previewGradient: 'linear-gradient(135deg, #041712 0%, #10B981 65%, #E2E8F0 100%)',
    motif: 'football-pitch',
  },
  {
    id: 'cricket-arena',
    name: 'Floodlights',
    subtitle: 'Night-sky navy, stadium cones & gold',
    tag: 'LIGHTS',
    bgBase: '#060C1C',
    meshPrimary: 'rgba(29, 78, 216, 0.36)',
    meshSecondary: 'rgba(245, 158, 11, 0.22)',
    glassBg: 'rgba(10, 18, 38, 0.60)',
    glassBorder: 'rgba(147, 197, 253, 0.18)',
    specularTop: 'rgba(251, 191, 36, 0.28)',
    cardRadius: '14px',
    cardClipPath: 'none',
    headingItalic: false,
    headingTracking: '-0.025em',
    accentPrimary: '#F59E0B',
    accentSecondary: '#EF4444',
    accentTextOnPrimary: '#090D16',
    ringFocus: '#F59E0B',
    ringBreak: '#38BDF8',
    dialStyle: 'scoreboard',
    spring: { stiffness: 410, damping: 32 },
    previewGradient: 'linear-gradient(135deg, #0F172A 0%, #1D4ED8 60%, #F59E0B 100%)',
    motif: 'cricket-floodlight',
  },
  {
    id: 'cyber-tokyo',
    name: 'Rain City',
    subtitle: 'Wet-asphalt indigo & rain-blurred bokeh',
    tag: 'RAIN',
    bgBase: '#090718',
    meshPrimary: 'rgba(139, 92, 246, 0.38)',
    meshSecondary: 'rgba(6, 182, 212, 0.26)',
    glassBg: 'rgba(14, 11, 30, 0.56)',
    glassBorder: 'rgba(167, 139, 250, 0.24)',
    specularTop: 'rgba(6, 182, 212, 0.32)',
    cardRadius: '10px',
    cardClipPath: 'none',
    headingItalic: false,
    headingTracking: '-0.02em',
    accentPrimary: '#A855F7',
    accentSecondary: '#06B6D4',
    accentTextOnPrimary: '#FFFFFF',
    ringFocus: '#A855F7',
    ringBreak: '#06B6D4',
    dialStyle: 'terminal-hud',
    spring: { stiffness: 420, damping: 32 },
    previewGradient: 'linear-gradient(135deg, #130F2E 0%, #7C3AED 55%, #06B6D4 100%)',
    motif: 'cyber-hud',
  },
  {
    id: 'zen-monochrome',
    name: 'Monochrome',
    subtitle: 'Obsidian and alabaster',
    tag: 'ZEN',
    bgBase: '#08080A',
    meshPrimary: 'rgba(255, 255, 255, 0.10)',
    meshSecondary: 'rgba(161, 161, 170, 0.06)',
    glassBg: 'rgba(16, 16, 18, 0.68)',
    glassBorder: 'rgba(255, 255, 255, 0.14)',
    specularTop: 'rgba(245, 245, 247, 0.22)',
    cardRadius: '6px',
    cardClipPath: 'none',
    headingItalic: false,
    headingTracking: '-0.03em',
    accentPrimary: '#F5F5F7',
    accentSecondary: '#A1A1AA',
    accentTextOnPrimary: '#050507',
    ringFocus: '#F5F5F7',
    ringBreak: '#A1A1AA',
    dialStyle: 'swiss-minimal',
    spring: { stiffness: 360, damping: 34 },
    previewGradient: 'linear-gradient(135deg, #09090B 0%, #27272A 60%, #F5F5F7 100%)',
    motif: 'zen-arch',
  },
];

/**
 * The two looks people can choose: the Reading Room by day and the Night Library. The older
 * themed looks stay in the catalogue only so saved choices still load, mapped to one of these.
 */
export const PICKER_THEME_IDS: ThemeId[] = ['campus-paper', 'imperial-prestige'];
export const PICKER_THEMES: ThemeSpec[] = THEME_CATALOG.filter((t) => PICKER_THEME_IDS.includes(t.id));

export function normalizeThemeId(id: ThemeId | null | undefined): ThemeId {
  if (!id) return 'campus-paper';
  if (PICKER_THEME_IDS.includes(id)) return id;
  const spec = THEME_CATALOG.find((t) => t.id === id);
  return spec && !spec.isLight ? 'imperial-prestige' : 'campus-paper';
}

export function getThemeSpec(id: ThemeId): ThemeSpec {
  const normalized = normalizeThemeId(id);
  return THEME_CATALOG.find((t) => t.id === normalized) ?? THEME_CATALOG[0];
}
