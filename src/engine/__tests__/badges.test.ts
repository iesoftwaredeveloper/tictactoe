import { describe, expect, it } from 'vitest';
import { createInitialStats, evaluateBadges } from '../badges';

describe('badges', () => {
  it('unlocks personality, Giant Slayer, and Clean Sweep badges appropriately', () => {
    const stats = createInitialStats();
    stats.totalGames = 1;
    stats.humanWins = 1;
    stats.bestWinStreak = 1;
    stats.winsByNpc.rookie = 1;

    const unlocked1 = evaluateBadges(stats, 5, [], false);
    const ids1 = unlocked1.map((b) => b.id);
    expect(ids1).toContain('first-steps');
    expect(ids1).toContain('first-blood');
    expect(ids1).toContain('beat-rookie');
    expect(ids1).not.toContain('giant-slayer');
    expect(ids1).not.toContain('clean-sweep');

    stats.winsByNpc.apprentice = 1;
    stats.winsByNpc.tactician = 1;
    stats.winsByNpc.master = 1;
    stats.winsByNpc.grandmaster = 1;

    const unlocked2 = evaluateBadges(stats, 25, unlocked1, true);
    const ids2 = unlocked2.map((b) => b.id);
    expect(ids2).toContain('beat-grandmaster');
    expect(ids2).toContain('clean-sweep');
    expect(ids2).toContain('giant-slayer');
  });
});
