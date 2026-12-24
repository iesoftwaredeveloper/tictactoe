import type {
  BlitzSeconds,
  GameMode,
  GridSize,
  NpcPersonalityId,
  RuleVariant,
} from './types';
import { getNpcPersonality } from './personalities';

export interface LevelProgress {
  level: number;
  rank: string;
  currentLevelXp: number;
  nextLevelXp: number;
  totalXp: number;
  progressPercent: number;
}

const RANKS: Array<{ minLevel: number; title: string }> = [
  { minLevel: 12, title: 'Legend' },
  { minLevel: 9, title: 'Grandmaster' },
  { minLevel: 7, title: 'Master' },
  { minLevel: 5, title: 'Strategist' },
  { minLevel: 3, title: 'Tactician' },
  { minLevel: 2, title: 'Apprentice' },
  { minLevel: 1, title: 'Novice' },
];

export function xpRequiredForLevel(level: number): number {
  if (level <= 1) return 0;
  // Cumulative XP needed for `level`: 100, 250, 450, 700, ...
  return Math.round(25 * level * (level + 1) - 50);
}

export function getLevelProgress(totalXp: number): LevelProgress {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (xpRequiredForLevel(level + 1) <= safeXp) {
    level += 1;
  }

  const floorXp = xpRequiredForLevel(level);
  const ceilXp = xpRequiredForLevel(level + 1);
  const span = Math.max(1, ceilXp - floorXp);
  const currentLevelXp = safeXp - floorXp;
  const progressPercent = Math.min(
    100,
    Math.round((currentLevelXp / span) * 100),
  );

  const rank =
    RANKS.find((r) => level >= r.minLevel)?.title ?? RANKS[RANKS.length - 1].title;

  return {
    level,
    rank,
    currentLevelXp,
    nextLevelXp: span,
    totalXp: safeXp,
    progressPercent,
  };
}

export interface XpAwardInput {
  mode: GameMode;
  gridSize: GridSize;
  outcome: 'win' | 'draw' | 'loss';
  npcId?: NpcPersonalityId;
  isNewUniqueGame?: boolean;
  blitzSeconds?: BlitzSeconds;
  variant?: RuleVariant;
  completedDaily?: boolean;
}

export function calculateGameXp(input: XpAwardInput): number {
  if (input.mode === 'eve') return 0;

  const baseOutcomeXp =
    input.outcome === 'win' ? 40 : input.outcome === 'draw' ? 20 : 10;

  const gridMultiplier =
    input.gridSize === 3
      ? 1.0
      : input.gridSize === 4
        ? 1.4
        : input.gridSize === 5
          ? 1.8
          : 2.2;

  let npcBonus = 0;
  if (input.mode === 'pve' && input.npcId) {
    const skill = getNpcPersonality(input.npcId).skillPercent;
    npcBonus = input.outcome === 'win' ? Math.round(skill * 0.4) : Math.round(skill * 0.15);
  }

  let xp = Math.round(baseOutcomeXp * gridMultiplier) + npcBonus;

  if (input.isNewUniqueGame) xp += 25;
  if (input.blitzSeconds && input.blitzSeconds > 0 && input.outcome === 'win') {
    xp += input.blitzSeconds === 5 ? 25 : 15;
  }
  if (input.variant && input.variant !== 'standard' && input.outcome === 'win') {
    xp += 20;
  }
  if (input.completedDaily) {
    xp += 100;
  }

  return xp;
}
