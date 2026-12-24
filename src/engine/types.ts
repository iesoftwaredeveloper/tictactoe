export type Player = 'X' | 'O';
export type CellValue = Player | 'BLOCKED' | null;
export type Board = CellValue[];
export type GridSize = 3 | 4 | 5 | 6;

export type GameMode = 'pvp' | 'pve' | 'eve';
export type RuleVariant = 'standard' | 'misere' | 'blocked';
export type BlitzSeconds = 0 | 5 | 10;
export type MarkStyleId = 'classic' | 'cyber' | 'celestial' | 'elemental' | 'royal';
export type TerminalOutcome = Player | 'draw';
export type GameOutcome = TerminalOutcome | null;

export type ThemeId = 'light' | 'dark' | 'neon';
export type EveSpeed = 'slow' | 'normal' | 'fast' | 'lightning' | 'light';

export type NpcPersonalityId =
  | 'rookie'
  | 'apprentice'
  | 'tactician'
  | 'master'
  | 'grandmaster';

export interface NpcPersonality {
  id: NpcPersonalityId;
  name: string;
  skillPercent: 5 | 25 | 50 | 75 | 100;
  lookaheadDepth: number;
  description: string;
}

export interface UniqueGameRecord {
  id: string;
  gridSize?: GridSize;
  moves: number[];
  outcome: TerminalOutcome;
  mode: GameMode;
  playCount: number;
  firstPlayedAt: number;
  lastPlayedAt: number;
}

export interface DagEdgeStats {
  cell: number;
  targetState: string;
  visits: number;
  wins: number;
  draws: number;
  losses: number;
  qValue: number;
}

export interface DagNode {
  stateKey: string;
  turn: Player;
  edges: Record<number, DagEdgeStats>;
}

export interface LearningPoint {
  gameNumber: number;
  xWins: number;
  oWins: number;
  draws: number;
  knownStates: number;
}

export interface SerializedDagBrain {
  version: number;
  gridSize?: GridSize;
  totalGames: number;
  xWins: number;
  oWins: number;
  draws: number;
  nodes: Array<[string, DagNode]>;
  uniqueGames: UniqueGameRecord[];
  learningHistory: LearningPoint[];
}

export interface PlayerStats {
  totalGames: number;
  humanVsNpcGames: number;
  humanWins: number;
  humanLosses: number;
  humanDraws: number;
  currentWinStreak: number;
  bestWinStreak: number;
  npcTrainedDraws: number;
  eveSessionsCompleted: number;
  winsByNpc: Record<NpcPersonalityId, number>;
}

export interface UnlockedBadge {
  id: string;
  unlockedAt: number;
}

export interface DailyChallengeState {
  lastCompletedDate: string | null;
  streak: number;
}
