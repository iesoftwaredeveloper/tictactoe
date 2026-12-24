import type {
  Board,
  GameOutcome,
  GridSize,
  Player,
  RuleVariant,
} from './types';

const winningLinesCache = new Map<number, number[][]>();
const symmetriesCache = new Map<number, number[][]>();
const inverseSymmetriesCache = new Map<number, number[][]>();

export function inferGridSize(board: Board): GridSize {
  const n = Math.round(Math.sqrt(board.length));
  if (n === 3 || n === 4 || n === 5 || n === 6) return n;
  return 3;
}

export function getWinningLines(gridSize: GridSize = 3): ReadonlyArray<number[]> {
  const cached = winningLinesCache.get(gridSize);
  if (cached) return cached;

  const lines: number[][] = [];

  // Rows
  for (let r = 0; r < gridSize; r++) {
    const row: number[] = [];
    for (let c = 0; c < gridSize; c++) {
      row.push(r * gridSize + c);
    }
    lines.push(row);
  }

  // Columns
  for (let c = 0; c < gridSize; c++) {
    const col: number[] = [];
    for (let r = 0; r < gridSize; r++) {
      col.push(r * gridSize + c);
    }
    lines.push(col);
  }

  // Main diagonal (top-left to bottom-right)
  const diag1: number[] = [];
  for (let i = 0; i < gridSize; i++) {
    diag1.push(i * gridSize + i);
  }
  lines.push(diag1);

  // Anti-diagonal (top-right to bottom-left)
  const diag2: number[] = [];
  for (let i = 0; i < gridSize; i++) {
    diag2.push(i * gridSize + (gridSize - 1 - i));
  }
  lines.push(diag2);

  winningLinesCache.set(gridSize, lines);
  return lines;
}

export const WINNING_LINES = getWinningLines(3);

/**
 * Computes the 8 dihedral (D4) symmetries of an N x N board.
 * transformed[i] = original[perm[i]]
 */
export function getBoardSymmetries(
  gridSize: GridSize = 3,
): ReadonlyArray<ReadonlyArray<number>> {
  const cached = symmetriesCache.get(gridSize);
  if (cached) return cached;

  const n = gridSize;
  const perms: number[][] = Array.from({ length: 8 }, () => new Array(n * n));

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const dst = r * n + c;
      // 0: identity
      perms[0][dst] = r * n + c;
      // 1: rotate 90 CW (src row = n-1-c, src col = r)
      perms[1][dst] = (n - 1 - c) * n + r;
      // 2: rotate 180
      perms[2][dst] = (n - 1 - r) * n + (n - 1 - c);
      // 3: rotate 270 CW
      perms[3][dst] = c * n + (n - 1 - r);
      // 4: flip horizontal
      perms[4][dst] = r * n + (n - 1 - c);
      // 5: flip H + rot 90 CW
      perms[5][dst] = (n - 1 - c) * n + (n - 1 - r);
      // 6: flip vertical
      perms[6][dst] = (n - 1 - r) * n + c;
      // 7: transpose
      perms[7][dst] = c * n + r;
    }
  }

  symmetriesCache.set(gridSize, perms);
  return perms;
}

export function getInverseSymmetries(
  gridSize: GridSize = 3,
): ReadonlyArray<ReadonlyArray<number>> {
  const cached = inverseSymmetriesCache.get(gridSize);
  if (cached) return cached;

  const perms = getBoardSymmetries(gridSize);
  const invs = perms.map((perm) => {
    const inv = new Array<number>(perm.length);
    for (let i = 0; i < perm.length; i++) {
      inv[perm[i]] = i;
    }
    return inv;
  });

  inverseSymmetriesCache.set(gridSize, invs);
  return invs;
}

export const BOARD_SYMMETRIES = getBoardSymmetries(3);
export const INVERSE_SYMMETRIES = getInverseSymmetries(3);

export function createEmptyBoard(gridSize: GridSize = 3): Board {
  return new Array(gridSize * gridSize).fill(null);
}

export function createBlockedBoard(gridSize: GridSize = 3): Board {
  const board = createEmptyBoard(gridSize);
  const blockCount = gridSize === 3 ? 1 : 2;
  const indices = Array.from({ length: board.length }, (_, i) => i);
  for (let b = 0; b < blockCount; b++) {
    const pickIdx = Math.floor(Math.random() * indices.length);
    const cell = indices.splice(pickIdx, 1)[0];
    board[cell] = 'BLOCKED';
  }
  return board;
}

export function boardToKey(board: Board): string {
  return board
    .map((cell) => (cell === null ? '.' : cell === 'BLOCKED' ? '#' : cell))
    .join('');
}

export function keyToBoard(key: string): Board {
  const n = Math.round(Math.sqrt(key.length));
  if (n * n !== key.length || n < 3 || n > 6) {
    throw new Error(`Invalid board key length: ${key.length}`);
  }
  return key
    .split('')
    .map((ch) =>
      ch === '.' ? null : ch === '#' ? 'BLOCKED' : (ch as Player),
    );
}

export function canonicalizeBoard(
  board: Board,
  gridSize: GridSize = inferGridSize(board),
): {
  canonicalKey: string;
  canonicalBoard: Board;
  symmetryIndex: number;
} {
  const perms = getBoardSymmetries(gridSize);
  let bestKey = '';
  let bestSym = 0;
  let bestBoard: Board = board;

  for (let s = 0; s < perms.length; s++) {
    const perm = perms[s];
    const transformed = perm.map((idx) => board[idx]);
    const key = boardToKey(transformed);
    if (bestKey === '' || key < bestKey) {
      bestKey = key;
      bestSym = s;
      bestBoard = transformed;
    }
  }

  return {
    canonicalKey: bestKey,
    canonicalBoard: bestBoard,
    symmetryIndex: bestSym,
  };
}

export function canonicalizeMoves(
  moves: number[],
  gridSize: GridSize = 3,
): {
  id: string;
  moves: number[];
} {
  const invs = getInverseSymmetries(gridSize);
  let bestId = '';
  let bestMoves: number[] = moves;

  for (let s = 0; s < invs.length; s++) {
    const inv = invs[s];
    const transformed = moves.map((c) => inv[c]);
    const id = transformed.join('-');
    if (bestId === '' || id < bestId) {
      bestId = id;
      bestMoves = transformed;
    }
  }

  return { id: bestId, moves: bestMoves };
}

export function getTurnFromBoard(board: Board): Player {
  let xCount = 0;
  let oCount = 0;
  for (const cell of board) {
    if (cell === 'X') xCount++;
    else if (cell === 'O') oCount++;
  }
  return xCount <= oCount ? 'X' : 'O';
}

export function getAvailableMoves(board: Board): number[] {
  const moves: number[] = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] === null) moves.push(i);
  }
  return moves;
}

export function applyMove(board: Board, cell: number, player: Player): Board {
  if (cell < 0 || cell >= board.length) {
    throw new Error(`Cell index out of bounds: ${cell}`);
  }
  if (board[cell] !== null) {
    throw new Error(`Cell ${cell} is already occupied`);
  }
  const next = [...board];
  next[cell] = player;
  return next;
}

export function checkWinner(
  board: Board,
  gridSize: GridSize = inferGridSize(board),
  variant: RuleVariant = 'standard',
): {
  winner: GameOutcome;
  line: number[] | null;
} {
  const lines = getWinningLines(gridSize);
  for (const line of lines) {
    const first = board[line[0]];
    if (first === null || first === 'BLOCKED') continue;
    let allMatch = true;
    for (let i = 1; i < line.length; i++) {
      if (board[line[i]] !== first) {
        allMatch = false;
        break;
      }
    }
    if (allMatch) {
      const winner: Player =
        variant === 'misere' ? (first === 'X' ? 'O' : 'X') : first;
      return { winner, line: [...line] };
    }
  }
  if (board.every((cell) => cell !== null)) {
    return { winner: 'draw', line: null };
  }
  return { winner: null, line: null };
}
