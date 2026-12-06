export interface RpgRank {
  title: string;
  tier: number;
  minXp: number;
  nextXp: number | null;
  badgeColor: string;
}

export const RPG_RANKS: RpgRank[] = [
  {
    title: 'Year 1',
    tier: 1,
    minXp: 0,
    nextXp: 300,
    badgeColor: '#9CA3AF',
  },
  {
    title: 'Steady',
    tier: 2,
    minXp: 300,
    nextXp: 900,
    badgeColor: '#34D399',
  },
  {
    title: 'Focused',
    tier: 3,
    minXp: 900,
    nextXp: 2000,
    badgeColor: '#60A5FA',
  },
  {
    title: 'Honors',
    tier: 4,
    minXp: 2000,
    nextXp: 4000,
    badgeColor: '#A78BFA',
  },
  {
    title: 'Centum',
    tier: 5,
    minXp: 4000,
    nextXp: null,
    badgeColor: '#E2E8F0',
  },
];

export function getRpgRank(xp: number): RpgRank {
  let current = RPG_RANKS[0];
  for (const rank of RPG_RANKS) {
    if (xp >= rank.minXp) {
      current = rank;
    }
  }
  return current;
}

export function getRankProgressPercent(xp: number): number {
  const rank = getRpgRank(xp);
  if (rank.nextXp === null) return 100;
  const span = rank.nextXp - rank.minXp;
  if (span <= 0) return 100;
  return Math.min(100, Math.max(0, Math.round(((xp - rank.minXp) / span) * 100)));
}

export function calculateSquadComboMultiplier(activeMemberCount: number): number {
  if (activeMemberCount >= 4) return 1.5;
  if (activeMemberCount === 3) return 1.25;
  if (activeMemberCount === 2) return 1.1;
  return 1.0;
}

export function calculateXpForMinutes(minutes: number, squadMemberCount = 1): number {
  const baseXp = Math.max(0, Math.round(minutes * 2));
  const multiplier = calculateSquadComboMultiplier(squadMemberCount);
  return Math.round(baseXp * multiplier);
}
