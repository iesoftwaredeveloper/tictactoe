import { Award, ChevronLeft, ChevronRight, History, Play, X } from 'lucide-react';
import { useState } from 'react';
import { BADGE_DEFINITIONS } from '../engine/badges';
import { applyMove, createEmptyBoard } from '../engine/gameLogic';
import type {
  Player,
  PlayerStats,
  UniqueGameRecord,
  UnlockedBadge,
} from '../engine/types';

interface StatsAndBadgesProps {
  stats: PlayerStats;
  unlockedBadges: UnlockedBadge[];
  uniqueGames: UniqueGameRecord[];
}

export function StatsAndBadges({
  stats,
  unlockedBadges,
  uniqueGames,
}: StatsAndBadgesProps) {
  const [tab, setTab] = useState<'badges' | 'history'>('badges');
  const [replayGame, setReplayGame] = useState<UniqueGameRecord | null>(null);
  const [replayStep, setReplayStep] = useState(0);

  const unlockedSet = new Set(unlockedBadges.map((b) => b.id));
  const unlockedCount = BADGE_DEFINITIONS.filter((b) =>
    unlockedSet.has(b.id),
  ).length;
  const sortedGames = [...uniqueGames].sort(
    (a, b) => b.lastPlayedAt - a.lastPlayedAt,
  );
  const uniqueXWins = uniqueGames.filter((g) => g.outcome === 'X').length;
  const uniqueOWins = uniqueGames.filter((g) => g.outcome === 'O').length;
  const uniqueDraws = uniqueGames.filter((g) => g.outcome === 'draw').length;

  const renderReplayModal = () => {
    if (!replayGame) return null;
    const replayGridSize = replayGame.gridSize ?? 3;
    let board = createEmptyBoard(replayGridSize);
    for (let i = 0; i < replayStep; i++) {
      const mover: Player = i % 2 === 0 ? 'X' : 'O';
      board = applyMove(board, replayGame.moves[i], mover);
    }

    return (
      <div className="modal-backdrop" onClick={() => setReplayGame(null)}>
        <div className="modal-card" onClick={(e) => e.stopPropagation()}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '12px',
            }}
          >
            <strong>Game Replay ({replayGame.outcome.toUpperCase()})</strong>
            <button
              type="button"
              className="btn"
              style={{ padding: '4px 8px' }}
              onClick={() => setReplayGame(null)}
            >
              <X size={14} />
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${replayGridSize}, minmax(0, 1fr))`,
              gap: '6px',
              marginBottom: '12px',
            }}
          >
            {board.map((cell, idx) => (
              <div
                key={idx}
                style={{
                  aspectRatio: '1 / 1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                  fontSize: '1.4rem',
                  fontWeight: 800,
                  color:
                    cell === 'X'
                      ? 'var(--x-color)'
                      : cell === 'O'
                        ? 'var(--o-color)'
                        : 'var(--text-muted)',
                }}
              >
                {cell ?? ''}
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <button
              type="button"
              className="btn"
              disabled={replayStep === 0}
              onClick={() => setReplayStep((s) => Math.max(0, s - 1))}
            >
              <ChevronLeft size={15} /> Prev
            </button>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Move {replayStep} / {replayGame.moves.length}
            </span>
            <button
              type="button"
              className="btn"
              disabled={replayStep >= replayGame.moves.length}
              onClick={() =>
                setReplayStep((s) => Math.min(replayGame.moves.length, s + 1))
              }
            >
              Next <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section className="panel" aria-label="Stats and Badges">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '12px',
          gap: '8px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            className={`btn ${tab === 'badges' ? 'btn-active' : ''}`}
            onClick={() => setTab('badges')}
          >
            <Award size={15} /> Badges ({unlockedCount}/
            {BADGE_DEFINITIONS.length})
          </button>
          <button
            type="button"
            className={`btn ${tab === 'history' ? 'btn-active' : ''}`}
            onClick={() => setTab('history')}
          >
            <History size={15} /> Stats & Unique Games ({uniqueGames.length})
          </button>
        </div>
      </div>

      {tab === 'badges' ? (
        <div className="badges-grid">
          {BADGE_DEFINITIONS.map((badge) => {
            const isUnlocked = unlockedSet.has(badge.id);
            return (
              <div
                key={badge.id}
                className={`badge-card ${isUnlocked ? 'unlocked' : ''}`}
              >
                <span className="badge-icon">{badge.icon}</span>
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>
                    {badge.name}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {badge.description}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div>
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-val">{stats.totalGames}</div>
              <div className="metric-lbl">Total Played</div>
            </div>
            <div className="metric-card">
              <div className="metric-val">
                {stats.humanWins}-{stats.humanDraws}-{stats.humanLosses}
              </div>
              <div className="metric-lbl">vs NPC (W-D-L)</div>
            </div>
            <div className="metric-card">
              <div className="metric-val">{stats.currentWinStreak}</div>
              <div className="metric-lbl">Current Streak</div>
            </div>
            <div className="metric-card">
              <div className="metric-val">{stats.bestWinStreak}</div>
              <div className="metric-lbl">Best Streak</div>
            </div>
          </div>

          <span className="control-label">Unique Games Breakdown</span>
          <div
            className="metrics-grid"
            style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}
          >
            <div className="metric-card">
              <div className="metric-val" style={{ color: 'var(--x-color)' }}>
                {uniqueXWins}
              </div>
              <div className="metric-lbl">X Wins (Unique)</div>
            </div>
            <div className="metric-card">
              <div className="metric-val" style={{ color: 'var(--o-color)' }}>
                {uniqueOWins}
              </div>
              <div className="metric-lbl">O Wins (Unique)</div>
            </div>
            <div className="metric-card">
              <div className="metric-val">{uniqueDraws}</div>
              <div className="metric-lbl">Draws (Unique)</div>
            </div>
          </div>

          <span className="control-label">Saved Unique Games (by Move Order)</span>
          {sortedGames.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              No games recorded yet.
            </div>
          ) : (
            <div className="history-list">
              {sortedGames.slice(0, 50).map((game) => (
                <div key={game.id} className="history-item">
                  <div>
                    <div style={{ fontWeight: 600 }}>
                      {game.moves.map((m) => m + 1).join(' → ')}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      Outcome: {game.outcome.toUpperCase()} · Played {game.playCount}× ·{' '}
                      {game.mode.toUpperCase()}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn"
                    style={{ padding: '4px 8px', fontSize: '0.76rem' }}
                    onClick={() => {
                      setReplayGame(game);
                      setReplayStep(0);
                    }}
                  >
                    <Play size={12} /> Replay
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {renderReplayModal()}
    </section>
  );
}
