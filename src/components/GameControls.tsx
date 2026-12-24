import { Pause, Play, RotateCcw } from 'lucide-react';
import { MARK_STYLES } from '../engine/cosmetics';
import { getNpcPersonality, NPC_PERSONALITIES } from '../engine/personalities';
import type {
  BlitzSeconds,
  EveSpeed,
  GameMode,
  GridSize,
  MarkStyleId,
  NpcPersonalityId,
  Player,
  RuleVariant,
} from '../engine/types';

interface GameControlsProps {
  mode: GameMode;
  gridSize: GridSize;
  variant: RuleVariant;
  blitzSeconds: BlitzSeconds;
  markStyle: MarkStyleId;
  playerLevel: number;
  humanSide: Player;
  pveNpcId: NpcPersonalityId;
  eveNpcXId: NpcPersonalityId;
  eveNpcOId: NpcPersonalityId;
  eveTargetGames: number;
  eveGamesCompletedInBatch: number;
  eveRunning: boolean;
  eveAwaitingContinue: boolean;
  eveSpeed: EveSpeed;
  onModeChange: (mode: GameMode) => void;
  onGridSizeChange: (size: GridSize) => void;
  onVariantChange: (variant: RuleVariant) => void;
  onBlitzChange: (seconds: BlitzSeconds) => void;
  onMarkStyleChange: (style: MarkStyleId) => void;
  onHumanSideChange: (side: Player) => void;
  onPveNpcChange: (id: NpcPersonalityId) => void;
  onEveNpcXChange: (id: NpcPersonalityId) => void;
  onEveNpcOChange: (id: NpcPersonalityId) => void;
  onEveTargetGamesChange: (count: number) => void;
  onEveSpeedChange: (speed: EveSpeed) => void;
  onEveStartOrResume: () => void;
  onEvePause: () => void;
  onEveContinuePromptAnswer: (shouldContinue: boolean) => void;
  onNewGame: () => void;
}

export function GameControls({
  mode,
  gridSize,
  variant,
  blitzSeconds,
  markStyle,
  playerLevel,
  humanSide,
  pveNpcId,
  eveNpcXId,
  eveNpcOId,
  eveTargetGames,
  eveGamesCompletedInBatch,
  eveRunning,
  eveAwaitingContinue,
  eveSpeed,
  onModeChange,
  onGridSizeChange,
  onVariantChange,
  onBlitzChange,
  onMarkStyleChange,
  onHumanSideChange,
  onPveNpcChange,
  onEveNpcXChange,
  onEveNpcOChange,
  onEveTargetGamesChange,
  onEveSpeedChange,
  onEveStartOrResume,
  onEvePause,
  onEveContinuePromptAnswer,
  onNewGame,
}: GameControlsProps) {
  const selectedPveNpc = getNpcPersonality(pveNpcId);

  return (
    <div className="controls-stack">
      <div>
        <span className="control-label">Game Mode</span>
        <div className="segmented">
          <button
            type="button"
            className={`btn ${mode === 'pvp' ? 'btn-active' : ''}`}
            onClick={() => onModeChange('pvp')}
          >
            2 Humans
          </button>
          <button
            type="button"
            className={`btn ${mode === 'pve' ? 'btn-active' : ''}`}
            onClick={() => onModeChange('pve')}
          >
            Human vs NPC
          </button>
          <button
            type="button"
            className={`btn ${mode === 'eve' ? 'btn-active' : ''}`}
            onClick={() => onModeChange('eve')}
          >
            2 NPCs
          </button>
        </div>
      </div>

      <div>
        <span className="control-label">
          Grid Size ({gridSize} in a row {variant === 'misere' ? 'loses' : 'to win'})
        </span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
          {([3, 4, 5, 6] as GridSize[]).map((size) => (
            <button
              key={size}
              type="button"
              className={`btn ${gridSize === size ? 'btn-active' : ''}`}
              disabled={eveRunning}
              onClick={() => onGridSizeChange(size)}
            >
              {size}×{size}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="control-label">Rule Variant</span>
        <div className="segmented">
          {(
            [
              {
                id: 'standard',
                label: 'Standard',
                desc: `Classic rules: get ${gridSize} in a row (row, column, or diagonal) to win.`,
              },
              {
                id: 'misere',
                label: 'Misère',
                desc: `Reverse rules: avoid getting ${gridSize} in a row — completing ${gridSize} in a row makes you lose!`,
              },
              {
                id: 'blocked',
                label: 'Blocked',
                desc: `${gridSize === 3 ? '1 square starts' : '2 squares start'} blocked and cannot be used. Get ${gridSize} in a row to win.`,
              },
            ] as const
          ).map((v) => (
            <button
              key={v.id}
              type="button"
              title={v.desc}
              className={`btn ${variant === v.id ? 'btn-active' : ''}`}
              disabled={eveRunning}
              onClick={() => onVariantChange(v.id)}
            >
              {v.label}
            </button>
          ))}
        </div>
        <div
          style={{
            fontSize: '0.76rem',
            color: 'var(--text-muted)',
            marginTop: '6px',
          }}
        >
          {variant === 'standard'
            ? `Classic rules: get ${gridSize} in a row (row, column, or diagonal) to win.`
            : variant === 'misere'
              ? `Reverse rules: avoid getting ${gridSize} in a row — completing ${gridSize} in a row makes you lose!`
              : `${gridSize === 3 ? '1 square starts' : '2 squares start'} blocked and cannot be used. Get ${gridSize} in a row to win.`}
        </div>
      </div>

      {mode !== 'eve' && (
        <div>
          <span className="control-label">Blitz Shot Clock</span>
          <div className="segmented">
            {([0, 5, 10] as BlitzSeconds[]).map((sec) => (
              <button
                key={sec}
                type="button"
                className={`btn ${blitzSeconds === sec ? 'btn-active' : ''}`}
                onClick={() => onBlitzChange(sec)}
              >
                {sec === 0 ? 'Off' : `${sec}s / move`}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <span className="control-label">Mark Style (Unlock with Level)</span>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {MARK_STYLES.map((s) => {
            const locked = playerLevel < s.requiredLevel;
            return (
              <button
                key={s.id}
                type="button"
                className={`btn ${markStyle === s.id ? 'btn-active' : ''}`}
                style={{ padding: '5px 8px', fontSize: '0.75rem' }}
                disabled={locked}
                title={locked ? `Unlocks at Level ${s.requiredLevel}` : s.name}
                onClick={() => onMarkStyleChange(s.id)}
              >
                {s.xLabel}/{s.oLabel} {s.name}
                {locked ? ` (Lv.${s.requiredLevel})` : ''}
              </button>
            );
          })}
        </div>
      </div>

      {mode === 'pve' && (
        <>
          <div>
            <span className="control-label">Your Side</span>
            <div className="segmented-2">
              <button
                type="button"
                className={`btn ${humanSide === 'X' ? 'btn-active' : ''}`}
                onClick={() => onHumanSideChange('X')}
              >
                Play as X (First)
              </button>
              <button
                type="button"
                className={`btn ${humanSide === 'O' ? 'btn-active' : ''}`}
                onClick={() => onHumanSideChange('O')}
              >
                Play as O (Second)
              </button>
            </div>
          </div>

          <div>
            <span className="control-label">NPC Opponent</span>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {NPC_PERSONALITIES.map((npc) => (
                <button
                  key={npc.id}
                  type="button"
                  className={`btn ${pveNpcId === npc.id ? 'btn-active' : ''}`}
                  style={{ padding: '6px 9px', fontSize: '0.76rem' }}
                  onClick={() => onPveNpcChange(npc.id)}
                >
                  {npc.name}
                </button>
              ))}
            </div>
            <div
              style={{
                fontSize: '0.76rem',
                color: 'var(--text-muted)',
                marginTop: '6px',
              }}
            >
              {selectedPveNpc.description}
            </div>
          </div>
        </>
      )}

      {mode === 'eve' && (
        <div className="eve-box">
          <div className="eve-row">
            <label htmlFor="eve-npc-x" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              NPC X:
            </label>
            <select
              id="eve-npc-x"
              className="number-input"
              style={{ width: 'auto', minWidth: '170px' }}
              value={eveNpcXId}
              disabled={eveRunning}
              onChange={(e) => onEveNpcXChange(e.target.value as NpcPersonalityId)}
            >
              {NPC_PERSONALITIES.map((npc) => (
                <option key={npc.id} value={npc.id}>
                  {npc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="eve-row">
            <label htmlFor="eve-npc-o" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              NPC O:
            </label>
            <select
              id="eve-npc-o"
              className="number-input"
              style={{ width: 'auto', minWidth: '170px' }}
              value={eveNpcOId}
              disabled={eveRunning}
              onChange={(e) => onEveNpcOChange(e.target.value as NpcPersonalityId)}
            >
              {NPC_PERSONALITIES.map((npc) => (
                <option key={npc.id} value={npc.id}>
                  {npc.name}
                </option>
              ))}
            </select>
          </div>
          <div className="eve-row">
            <label htmlFor="eve-count" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
              Games before pause:
            </label>
            <input
              id="eve-count"
              type="number"
              min={1}
              max={500}
              value={eveTargetGames}
              disabled={eveRunning}
              onChange={(e) => {
                const parsed = parseInt(e.target.value, 10);
                onEveTargetGamesChange(
                  Number.isFinite(parsed) && parsed >= 1 ? Math.min(500, parsed) : 1,
                );
              }}
              className="number-input"
            />
          </div>

          <div className="eve-row">
            <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>Watch speed:</span>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {(['slow', 'normal', 'fast', 'lightning', 'light'] as EveSpeed[]).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  className={`btn ${eveSpeed === spd ? 'btn-active' : ''}`}
                  style={{ padding: '5px 9px', fontSize: '0.76rem' }}
                  onClick={() => onEveSpeedChange(spd)}
                >
                  {spd === 'slow'
                    ? 'Slow'
                    : spd === 'normal'
                      ? 'Normal'
                      : spd === 'fast'
                        ? 'Fast'
                        : spd === 'lightning'
                          ? 'Lightning'
                          : 'Speed of Light'}
                </button>
              ))}
            </div>
          </div>

          <div className="eve-row">
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Progress: {eveGamesCompletedInBatch} / {eveTargetGames}
            </span>
            {eveRunning ? (
              <button type="button" className="btn" onClick={onEvePause}>
                <Pause size={15} /> Pause
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                disabled={eveAwaitingContinue}
                onClick={onEveStartOrResume}
              >
                <Play size={15} /> Start 2-NPC Play
              </button>
            )}
          </div>

          {eveAwaitingContinue && (
            <div className="continue-prompt" role="alert">
              <div style={{ fontSize: '0.86rem', fontWeight: 700 }}>
                Completed {eveGamesCompletedInBatch} game
                {eveGamesCompletedInBatch === 1 ? '' : 's'}. Continue playing?
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onEveContinuePromptAnswer(true)}
                >
                  Continue ({eveTargetGames} more)
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => onEveContinuePromptAnswer(false)}
                >
                  Stop
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {mode !== 'eve' && (
        <button type="button" className="btn btn-primary" onClick={onNewGame}>
          <RotateCcw size={15} /> New Game (R)
        </button>
      )}
    </div>
  );
}
