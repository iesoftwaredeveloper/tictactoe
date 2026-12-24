import type { NpcPersonality, NpcPersonalityId } from './types';

export const NPC_PERSONALITIES: ReadonlyArray<NpcPersonality> = [
  {
    id: 'rookie',
    name: 'Rookie',
    skillPercent: 5,
    lookaheadDepth: 0,
    description:
      '0-move vision — ignores known games and plays almost randomly.',
  },
  {
    id: 'apprentice',
    name: 'Apprentice',
    skillPercent: 25,
    lookaheadDepth: 1,
    description:
      '1-move vision — occasionally uses learned games with 1-step lookahead.',
  },
  {
    id: 'tactician',
    name: 'Tactician',
    skillPercent: 50,
    lookaheadDepth: 2,
    description:
      '2-move vision — anticipates your next reply using learned games.',
  },
  {
    id: 'master',
    name: 'Master',
    skillPercent: 75,
    lookaheadDepth: 4,
    description:
      '4-move vision — looks 4 moves ahead through learned games.',
  },
  {
    id: 'grandmaster',
    name: 'Grandmaster',
    skillPercent: 100,
    lookaheadDepth: 9,
    description:
      'Full-game vision — looks to the end of the game to win or avoid draws.',
  },
];

export function getNpcPersonality(id: NpcPersonalityId): NpcPersonality {
  return (
    NPC_PERSONALITIES.find((p) => p.id === id) ??
    NPC_PERSONALITIES[NPC_PERSONALITIES.length - 1]
  );
}
