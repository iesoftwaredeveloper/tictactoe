import type { MarkStyleId } from './types';

export interface MarkStyleDefinition {
  id: MarkStyleId;
  name: string;
  xLabel: string;
  oLabel: string;
  requiredLevel: number;
}

export const MARK_STYLES: ReadonlyArray<MarkStyleDefinition> = [
  {
    id: 'classic',
    name: 'Classic',
    xLabel: 'X',
    oLabel: 'O',
    requiredLevel: 1,
  },
  {
    id: 'cyber',
    name: 'Cyber',
    xLabel: '⚡',
    oLabel: '💠',
    requiredLevel: 3,
  },
  {
    id: 'celestial',
    name: 'Celestial',
    xLabel: '☀️',
    oLabel: '🌙',
    requiredLevel: 5,
  },
  {
    id: 'elemental',
    name: 'Elemental',
    xLabel: '🔥',
    oLabel: '❄️',
    requiredLevel: 8,
  },
  {
    id: 'royal',
    name: 'Royal',
    xLabel: '⚔️',
    oLabel: '🛡️',
    requiredLevel: 12,
  },
];

export function getMarkStyle(id: MarkStyleId): MarkStyleDefinition {
  return MARK_STYLES.find((s) => s.id === id) ?? MARK_STYLES[0];
}
