import { describe, expect, it } from 'vitest';
import { getMarkStyle, MARK_STYLES } from '../cosmetics';
import { getDailyChallenge, isChallengeMatch } from '../dailyChallenge';
import { calculateGameXp, getLevelProgress } from '../progression';

describe('gamification', () => {
  it('calculates XP scaled by grid size, NPC skill, discovery, and daily bonus', () => {
    const baseXp = calculateGameXp({
      mode: 'pve',
      gridSize: 3,
      outcome: 'win',
      npcId: 'rookie',
    });
    const hard6x6Xp = calculateGameXp({
      mode: 'pve',
      gridSize: 6,
      outcome: 'win',
      npcId: 'grandmaster',
      isNewUniqueGame: true,
      blitzSeconds: 5,
      variant: 'misere',
      completedDaily: true,
    });

    expect(hard6x6Xp).toBeGreaterThan(baseXp * 3);
    expect(calculateGameXp({ mode: 'eve', gridSize: 3, outcome: 'win' })).toBe(0);
  });

  it('advances levels and ranks as XP accumulates', () => {
    expect(getLevelProgress(0).level).toBe(1);
    expect(getLevelProgress(0).rank).toBe('Novice');
    expect(getLevelProgress(500).level).toBeGreaterThan(2);
    expect(getLevelProgress(5000).rank).toBe('Legend');
  });

  it('generates deterministic daily challenges and matches completion criteria', () => {
    const d1 = getDailyChallenge(new Date('2026-12-24T12:00:00'));
    const d2 = getDailyChallenge(new Date('2026-12-24T23:00:00'));
    expect(d1.dateKey).toBe('2026-12-24');
    expect(d1.title).toBe(d2.title);

    expect(
      isChallengeMatch(d1, {
        mode: 'pve',
        gridSize: d1.gridSize,
        humanSide: d1.humanSide,
        npcId: d1.npcId,
        variant: d1.variant,
        blitzSeconds: d1.blitzSeconds,
        humanWon: true,
      }),
    ).toBe(true);

    expect(
      isChallengeMatch(d1, {
        mode: 'pve',
        gridSize: d1.gridSize,
        humanSide: d1.humanSide,
        npcId: d1.npcId,
        variant: d1.variant,
        blitzSeconds: d1.blitzSeconds,
        humanWon: false,
      }),
    ).toBe(false);
  });

  it('provides unlockable cosmetic mark styles', () => {
    expect(MARK_STYLES.length).toBeGreaterThanOrEqual(5);
    expect(getMarkStyle('classic').requiredLevel).toBe(1);
    expect(getMarkStyle('royal').requiredLevel).toBe(12);
  });
});
