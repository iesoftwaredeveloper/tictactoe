import { Brain, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import type { DagBrain } from '../engine/dagBrain';
import type { Board } from '../engine/types';

interface BrainInspectorProps {
  brain: DagBrain;
  board: Board;
  brainVersion: number;
  onResetBrain: () => void;
}

export function BrainInspector({
  brain,
  board,
  brainVersion: _brainVersion,
  onResetBrain,
}: BrainInspectorProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const edgeStats = brain.getEdgeStatsForBoard(board);
  const history = brain.learningHistory;

  const renderChart = () => {
    if (history.length < 2) {
      return (
        <div
          style={{
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
            padding: '12px 0',
          }}
        >
          Play at least 2 games to plot the NPC learning curve.
        </div>
      );
    }

    const width = 340;
    const height = 100;
    const maxGames = Math.max(1, history[history.length - 1].gameNumber);
    const maxStates = Math.max(1, ...history.map((p) => p.knownStates));

    const statePoints = history
      .map((p) => {
        const x = (p.gameNumber / maxGames) * (width - 16) + 8;
        const y = height - 10 - (p.knownStates / maxStates) * (height - 20);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

    const drawPoints = history
      .map((p) => {
        const ratio = p.gameNumber > 0 ? p.draws / p.gameNumber : 0;
        const x = (p.gameNumber / maxGames) * (width - 16) + 8;
        const y = height - 10 - ratio * (height - 20);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

    return (
      <div style={{ marginBottom: '12px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
            marginBottom: '4px',
          }}
        >
          <span>Learning Curve (Known States vs Draw Rate)</span>
          <span>
            <span style={{ color: 'var(--accent)' }}>● States</span> ·{' '}
            <span style={{ color: 'var(--success)' }}>● Draw %</span>
          </span>
        </div>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{
            width: '100%',
            height: '100px',
            background: 'var(--bg-card)',
            borderRadius: '8px',
            border: '1px solid var(--border)',
          }}
        >
          <polyline
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.5"
            points={statePoints}
          />
          <polyline
            fill="none"
            stroke="var(--success)"
            strokeWidth="2"
            strokeDasharray="4 3"
            points={drawPoints}
          />
        </svg>
      </div>
    );
  };

  return (
    <section className="panel" aria-label="NPC Brain Inspector">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '12px',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Brain size={18} color="var(--accent)" />
          <h2 style={{ margin: 0, fontSize: '1rem' }}>NPC Brain Inspector (DAG)</h2>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            className="btn btn-danger"
            style={{ padding: '5px 9px', fontSize: '0.76rem' }}
            onClick={() => setConfirmReset(true)}
            disabled={brain.totalGames === 0}
          >
            <RotateCcw size={13} /> Reset Brain
          </button>
        ) : (
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className="btn btn-danger"
              style={{ padding: '5px 9px', fontSize: '0.76rem' }}
              onClick={() => {
                onResetBrain();
                setConfirmReset(false);
              }}
            >
              Confirm Reset
            </button>
            <button
              type="button"
              className="btn"
              style={{ padding: '5px 9px', fontSize: '0.76rem' }}
              onClick={() => setConfirmReset(false)}
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-val">{brain.totalGames}</div>
          <div className="metric-lbl">Games Learned</div>
        </div>
        <div className="metric-card">
          <div className="metric-val">{brain.uniqueGames.size}</div>
          <div className="metric-lbl">Unique Games</div>
        </div>
        <div className="metric-card">
          <div className="metric-val">{brain.nodes.size}</div>
          <div className="metric-lbl">DAG States</div>
        </div>
        <div className="metric-card">
          <div className="metric-val">{brain.getEdgeCount()}</div>
          <div className="metric-lbl">DAG Edges</div>
        </div>
      </div>

      {renderChart()}

      <div>
        <span className="control-label">Current Board Move Evaluations</span>
        <div className="edge-table-container">
          {edgeStats.length === 0 ? (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Board is full.
            </div>
          ) : (
            <table className="edge-table">
              <thead>
                <tr>
                  <th>Square</th>
                  <th>Q-Value</th>
                  <th>Visits</th>
                  <th>W / D / L</th>
                </tr>
              </thead>
              <tbody>
                {edgeStats.map(({ cell, stats }) => (
                  <tr key={cell}>
                    <td>#{cell + 1}</td>
                    <td
                      style={{
                        fontWeight: 700,
                        color: !stats
                          ? 'var(--text-muted)'
                          : stats.qValue > 0.15
                            ? 'var(--success)'
                            : stats.qValue < -0.15
                              ? 'var(--danger)'
                              : 'var(--text)',
                      }}
                    >
                      {stats ? stats.qValue.toFixed(2) : 'Unseen'}
                    </td>
                    <td>{stats ? stats.visits : 0}</td>
                    <td>
                      {stats
                        ? `${stats.wins} / ${stats.draws} / ${stats.losses}`
                        : '0 / 0 / 0'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}
