import { getMarkStyle } from '../engine/cosmetics';
import type { Board, GridSize, MarkStyleId } from '../engine/types';

interface BoardProps {
  board: Board;
  gridSize: GridSize;
  markStyle?: MarkStyleId;
  winningLine: number[] | null;
  focusedCell: number | null;
  disabled: boolean;
  onCellClick: (cell: number) => void;
}

function MarkX({ gridSize }: { gridSize: GridSize }) {
  const strokeWidth = gridSize >= 5 ? 6 : 8;
  return (
    <svg className="mark-svg" viewBox="0 0 64 64" aria-hidden="true">
      <line
        x1="14"
        y1="14"
        x2="50"
        y2="50"
        stroke="var(--x-color)"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <line
        x1="50"
        y1="14"
        x2="14"
        y2="50"
        stroke="var(--x-color)"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
}

function MarkO({ gridSize }: { gridSize: GridSize }) {
  const strokeWidth = gridSize >= 5 ? 6 : 8;
  return (
    <svg className="mark-svg" viewBox="0 0 64 64" aria-hidden="true">
      <circle
        cx="32"
        cy="32"
        r="19"
        fill="none"
        stroke="var(--o-color)"
        strokeWidth={strokeWidth}
      />
    </svg>
  );
}

export function BoardGrid({
  board,
  gridSize,
  markStyle = 'classic',
  winningLine,
  focusedCell,
  disabled,
  onCellClick,
}: BoardProps) {
  const maxWidth = gridSize === 3 ? 360 : gridSize === 4 ? 400 : 440;
  const styleDef = getMarkStyle(markStyle);

  return (
    <div>
      <div
        className={`board-grid${gridSize >= 5 ? ' board-grid-dense' : ''}`}
        role="grid"
        aria-label={`Tic-Tac-Toe ${gridSize}x${gridSize} Board`}
        style={{
          gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
          aspectRatio: '1 / 1',
          maxWidth: `${maxWidth}px`,
        }}
      >
        {board.map((cell, idx) => {
          const isWinning = winningLine?.includes(idx) ?? false;
          const isFocused = focusedCell === idx;
          const isBlocked = cell === 'BLOCKED';
          const isOccupied = cell !== null;

          return (
            <button
              key={idx}
              type="button"
              role="gridcell"
              aria-label={`Square ${idx + 1}${
                isBlocked ? ', blocked' : cell ? `, ${cell}` : ', empty'
              }`}
              disabled={disabled || isOccupied}
              className={`board-cell${isWinning ? ' winning' : ''}${
                isFocused ? ' focused' : ''
              }${isBlocked ? ' blocked' : ''}`}
              onClick={() => onCellClick(idx)}
            >
              {!isOccupied && <span className="cell-hint">{idx + 1}</span>}
              {cell === 'X' &&
                (markStyle === 'classic' ? (
                  <MarkX gridSize={gridSize} />
                ) : (
                  <span className="mark-emoji">{styleDef.xLabel}</span>
                ))}
              {cell === 'O' &&
                (markStyle === 'classic' ? (
                  <MarkO gridSize={gridSize} />
                ) : (
                  <span className="mark-emoji">{styleDef.oLabel}</span>
                ))}
            </button>
          );
        })}
      </div>
      <div className="keyboard-legend">
        Mouse/Touch: click square · Keyboard: Arrows/WASD + Enter
        {gridSize === 3 ? ', or keys 1–9' : ''} · R: New Game
      </div>
    </div>
  );
}
