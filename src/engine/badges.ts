import type { NpcPersonalityId, PlayerStats, UnlockedBadge } from './types';

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  condition: (stats: PlayerStats, npcTrainedGames: number) => boolean;
}

const ALL_PERSONALITIES: NpcPersonalityId[] = [
  'rookie',
  'apprentice',
  'tactician',
  'master',
  'grandmaster',
];

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first-steps',
    name: 'First Steps',
    description: 'Play your first game.',
    icon: '🎮',
    condition: (stats) => stats.totalGames >= 1,
  },
  {
    id: 'first-blood',
    name: 'First Blood',
    description: 'Win your first game against any NPC.',
    icon: '⚔️',
    condition: (stats) => stats.humanWins >= 1,
  },
  {
    id: 'beat-rookie',
    name: 'Rookie Crusher',
    description: 'Defeat the Rookie NPC.',
    icon: '🌱',
    condition: (stats) => (stats.winsByNpc?.rookie ?? 0) >= 1,
  },
  {
    id: 'beat-apprentice',
    name: 'Apprentice Slayer',
    description: 'Defeat the Apprentice NPC.',
    icon: '📘',
    condition: (stats) => (stats.winsByNpc?.apprentice ?? 0) >= 1,
  },
  {
    id: 'beat-tactician',
    name: "Tactician's Foil",
    description: 'Defeat the Tactician NPC.',
    icon: '🧭',
    condition: (stats) => (stats.winsByNpc?.tactician ?? 0) >= 1,
  },
  {
    id: 'beat-master',
    name: 'Mastermind',
    description: 'Defeat the Master NPC.',
    icon: '🎯',
    condition: (stats) => (stats.winsByNpc?.master ?? 0) >= 1,
  },
  {
    id: 'beat-grandmaster',
    name: 'Grandmaster Conqueror',
    description: 'Defeat the Grandmaster NPC.',
    icon: '🏆',
    condition: (stats) => (stats.winsByNpc?.grandmaster ?? 0) >= 1,
  },
  {
    id: 'clean-sweep',
    name: 'Clean Sweep',
    description: 'Defeat all 5 NPC personalities at least once.',
    icon: '🌟',
    condition: (stats) =>
      ALL_PERSONALITIES.every((id) => (stats.winsByNpc?.[id] ?? 0) >= 1),
  },
  {
    id: 'hot-streak',
    name: 'Hot Streak',
    description: 'Win 3 games in a row against NPCs.',
    icon: '🔥',
    condition: (stats) => stats.bestWinStreak >= 3,
  },
  {
    id: 'unstoppable',
    name: 'Unstoppable',
    description: 'Win 5 games in a row against NPCs.',
    icon: '👑',
    condition: (stats) => stats.bestWinStreak >= 5,
  },
  {
    id: 'giant-slayer',
    name: 'Giant Slayer',
    description: 'Beat Master or Grandmaster after 25+ learned games.',
    icon: '🐉',
    condition: (stats, npcTrainedGames) =>
      npcTrainedGames >= 25 &&
      ((stats.winsByNpc?.master ?? 0) >= 1 ||
        (stats.winsByNpc?.grandmaster ?? 0) >= 1),
  },
  {
    id: 'stalemate-master',
    name: 'Stalemate Master',
    description: 'Draw 5 games against a trained NPC (25+ games).',
    icon: '🤝',
    condition: (stats) => stats.npcTrainedDraws >= 5,
  },
  {
    id: 'veteran',
    name: 'Veteran',
    description: 'Play 25 total games.',
    icon: '🛡️',
    condition: (stats) => stats.totalGames >= 25,
  },
  {
    id: 'centurion',
    name: 'Centurion',
    description: 'Play 100 total games.',
    icon: '🏛️',
    condition: (stats) => stats.totalGames >= 100,
  },
];

export function createInitialStats(): PlayerStats {
  return {
    totalGames: 0,
    humanVsNpcGames: 0,
    humanWins: 0,
    humanLosses: 0,
    humanDraws: 0,
    currentWinStreak: 0,
    bestWinStreak: 0,
    npcTrainedDraws: 0,
    eveSessionsCompleted: 0,
    winsByNpc: {
      rookie: 0,
      apprentice: 0,
      tactician: 0,
      master: 0,
      grandmaster: 0,
    },
  };
}

export function evaluateBadges(
  stats: PlayerStats,
  npcTrainedGames: number,
  alreadyUnlocked: UnlockedBadge[],
  justBeatTrainedHighNpc = false,
): UnlockedBadge[] {
  const unlockedIds = new Set(alreadyUnlocked.map((b) => b.id));
  const newlyUnlocked: UnlockedBadge[] = [];
  const now = Date.now();

  for (const def of BADGE_DEFINITIONS) {
    if (unlockedIds.has(def.id)) continue;
    const met =
      def.id === 'giant-slayer'
        ? justBeatTrainedHighNpc && npcTrainedGames >= 25
        : def.condition(stats, npcTrainedGames);
    if (met) {
      newlyUnlocked.push({ id: def.id, unlockedAt: now });
    }
  }

  return newlyUnlocked;
}
