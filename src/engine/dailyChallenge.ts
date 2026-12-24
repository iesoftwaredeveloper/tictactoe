import type {
  BlitzSeconds,
  GridSize,
  NpcPersonalityId,
  Player,
  RuleVariant,
} from './types';

export interface DailyChallenge {
  dateKey: string;
  title: string;
  description: string;
  gridSize: GridSize;
  humanSide: Player;
  npcId: NpcPersonalityId;
  variant: RuleVariant;
  blitzSeconds: BlitzSeconds;
  xpReward: number;
}

const CHALLENGE_TEMPLATES: Array<Omit<DailyChallenge, 'dateKey' | 'xpReward'>> = [
  {
    title: 'Second-Seat Strategist',
    description: 'Win on 3×3 as O against Tactician.',
    gridSize: 3,
    humanSide: 'O',
    npcId: 'tactician',
    variant: 'standard',
    blitzSeconds: 0,
  },
  {
    title: 'Expanded Arena',
    description: 'Win on 4×4 as X against Master.',
    gridSize: 4,
    humanSide: 'X',
    npcId: 'master',
    variant: 'standard',
    blitzSeconds: 0,
  },
  {
    title: 'Reverse Psychology',
    description: 'Win in Misère mode (3×3) against Tactician.',
    gridSize: 3,
    humanSide: 'X',
    npcId: 'tactician',
    variant: 'misere',
    blitzSeconds: 0,
  },
  {
    title: 'Blitz Reflex',
    description: 'Win a 5s Blitz game on 3×3 against Apprentice.',
    gridSize: 3,
    humanSide: 'X',
    npcId: 'apprentice',
    variant: 'standard',
    blitzSeconds: 5,
  },
  {
    title: 'Obstacle Course',
    description: 'Win in Blocked Squares mode (4×4) against Tactician.',
    gridSize: 4,
    humanSide: 'X',
    npcId: 'tactician',
    variant: 'blocked',
    blitzSeconds: 0,
  },
  {
    title: 'Grand Arena',
    description: 'Win on 5×5 as X against Apprentice.',
    gridSize: 5,
    humanSide: 'X',
    npcId: 'apprentice',
    variant: 'standard',
    blitzSeconds: 0,
  },
];

export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyChallenge(date: Date = new Date()): DailyChallenge {
  const dateKey = getTodayDateKey(date);
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const tpl = CHALLENGE_TEMPLATES[hash % CHALLENGE_TEMPLATES.length];
  return {
    ...tpl,
    dateKey,
    xpReward: 100,
  };
}

export function isChallengeMatch(
  challenge: DailyChallenge,
  config: {
    mode: string;
    gridSize: GridSize;
    humanSide: Player;
    npcId: NpcPersonalityId;
    variant: RuleVariant;
    blitzSeconds: BlitzSeconds;
    humanWon: boolean;
  },
): boolean {
  return (
    config.humanWon &&
    config.mode === 'pve' &&
    config.gridSize === challenge.gridSize &&
    config.humanSide === challenge.humanSide &&
    config.npcId === challenge.npcId &&
    config.variant === challenge.variant &&
    config.blitzSeconds >= challenge.blitzSeconds
  );
}
