import {
  applyMove,
  canonicalizeBoard,
  canonicalizeMoves,
  checkWinner,
  createEmptyBoard,
  getAvailableMoves,
  getInverseSymmetries,
  getWinningLines,
} from './gameLogic';
import type {
  Board,
  DagEdgeStats,
  DagNode,
  GameMode,
  GridSize,
  LearningPoint,
  Player,
  RuleVariant,
  SerializedDagBrain,
  TerminalOutcome,
  UniqueGameRecord,
} from './types';

export interface ChooseMoveOptions {
  exploreRate?: number;
  skillPercent?: number;
  lookaheadDepth?: number;
  variant?: RuleVariant;
}

export class DagBrain {
  public readonly gridSize: GridSize;
  public nodes: Map<string, DagNode> = new Map();
  public uniqueGames: Map<string, UniqueGameRecord> = new Map();
  public learningHistory: LearningPoint[] = [];
  public totalGames = 0;
  public xWins = 0;
  public oWins = 0;
  public draws = 0;

  constructor(gridSize: GridSize = 3) {
    this.gridSize = gridSize;
  }

  public reset(): void {
    this.nodes.clear();
    this.uniqueGames.clear();
    this.learningHistory = [];
    this.totalGames = 0;
    this.xWins = 0;
    this.oWins = 0;
    this.draws = 0;
  }

  public getEdgeCount(): number {
    let count = 0;
    for (const node of this.nodes.values()) {
      count += Object.keys(node.edges).length;
    }
    return count;
  }

  public getOrCreateNode(stateKey: string, turn: Player): DagNode {
    let node = this.nodes.get(stateKey);
    if (!node) {
      node = { stateKey, turn, edges: {} };
      this.nodes.set(stateKey, node);
    }
    return node;
  }

  /**
   * Records a completed game by canonical move order (deduplicating mirrored/rotated
   * games) and backpropagates rewards through the symmetry-canonicalized board-state DAG.
   */
  public recordGame(
    moves: number[],
    outcome: TerminalOutcome,
    mode: GameMode,
  ): { isNewUniqueGame: boolean } {
    if (moves.length === 0) return { isNewUniqueGame: false };

    const now = Date.now();
    const canonical = canonicalizeMoves(moves, this.gridSize);
    const existing = this.uniqueGames.get(canonical.id);
    const isNewUniqueGame = !existing;
    if (existing) {
      existing.playCount += 1;
      existing.lastPlayedAt = now;
    } else {
      this.uniqueGames.set(canonical.id, {
        id: canonical.id,
        gridSize: this.gridSize,
        moves: canonical.moves,
        outcome,
        mode,
        playCount: 1,
        firstPlayedAt: now,
        lastPlayedAt: now,
      });
    }

    this.totalGames += 1;
    if (outcome === 'X') this.xWins += 1;
    else if (outcome === 'O') this.oWins += 1;
    else this.draws += 1;

    // Forward pass: materialize symmetry-canonical visited states and edges in the DAG
    const steps: Array<{
      node: DagNode;
      edge: DagEdgeStats;
      mover: Player;
      nextStateKey: string;
    }> = [];

    const invSyms = getInverseSymmetries(this.gridSize);
    let board = createEmptyBoard(this.gridSize);
    for (let i = 0; i < moves.length; i++) {
      const mover: Player = i % 2 === 0 ? 'X' : 'O';
      const cell = moves[i];
      const { canonicalKey, symmetryIndex } = canonicalizeBoard(
        board,
        this.gridSize,
      );
      const canonCell = invSyms[symmetryIndex][cell];
      const node = this.getOrCreateNode(canonicalKey, mover);

      const nextBoard = applyMove(board, cell, mover);
      const { canonicalKey: nextCanonicalKey } = canonicalizeBoard(
        nextBoard,
        this.gridSize,
      );

      if (!node.edges[canonCell]) {
        node.edges[canonCell] = {
          cell: canonCell,
          targetState: nextCanonicalKey,
          visits: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          qValue: 0,
        };
      }

      steps.push({
        node,
        edge: node.edges[canonCell],
        mover,
        nextStateKey: nextCanonicalKey,
      });

      board = nextBoard;
    }

    // Backward pass: backpropagate terminal outcome + best opponent reply value
    for (let i = steps.length - 1; i >= 0; i--) {
      const { edge, mover, nextStateKey } = steps[i];
      const directReward =
        outcome === mover ? 1.0 : outcome === 'draw' ? 0.25 : -1.0;

      let targetValue = directReward;
      if (i < steps.length - 1) {
        const nextNode = this.nodes.get(nextStateKey);
        if (nextNode) {
          const nextEdges = Object.values(nextNode.edges).filter((e) => e.visits > 0);
          if (nextEdges.length > 0) {
            const oppBest = Math.max(...nextEdges.map((e) => e.qValue));
            targetValue = 0.35 * directReward + 0.65 * -oppBest;
          }
        }
      }

      edge.visits += 1;
      if (outcome === mover) edge.wins += 1;
      else if (outcome === 'draw') edge.draws += 1;
      else edge.losses += 1;

      const alpha = Math.max(0.25, 1 / edge.visits);
      edge.qValue = edge.qValue + alpha * (targetValue - edge.qValue);
    }

    // Record learning curve snapshot (keep history bounded for UI performance)
    if (this.totalGames <= 50 || this.totalGames % 5 === 0) {
      this.learningHistory.push({
        gameNumber: this.totalGames,
        xWins: this.xWins,
        oWins: this.oWins,
        draws: this.draws,
        knownStates: this.nodes.size,
      });
      if (this.learningHistory.length > 250) {
        this.learningHistory = this.learningHistory.filter(
          (_, idx) => idx % 2 === 0 || idx === this.learningHistory.length - 1,
        );
      }
    }

    return { isNewUniqueGame };
  }

  private evaluateHeuristic(board: Board, mover: Player): number {
    const lines = getWinningLines(this.gridSize);
    const opponent: Player = mover === 'X' ? 'O' : 'X';
    let score = 0;
    for (const line of lines) {
      let mCount = 0;
      let oCount = 0;
      for (const idx of line) {
        if (board[idx] === mover) mCount++;
        else if (board[idx] === opponent) oCount++;
      }
      if (oCount === 0 && mCount > 0) {
        score += mCount * mCount;
      } else if (mCount === 0 && oCount > 0) {
        score -= oCount * oCount;
      }
    }
    const maxPossible = lines.length * this.gridSize * this.gridSize;
    return Math.max(-0.24, Math.min(0.24, (score / maxPossible) * 0.5));
  }

  /**
   * Forward negamax lookahead up to `depth` plies, using alpha-beta pruning,
   * canonical-state memoization, an iteration budget, and DAG Q-values at the horizon.
   */
  private evaluateBoardNegamax(
    board: Board,
    mover: Player,
    depth: number,
    alpha: number,
    beta: number,
    memo: Map<string, number>,
    budget: { remaining: number },
    variant: RuleVariant,
  ): number {
    const { winner } = checkWinner(board, this.gridSize, variant);
    if (winner === mover) return 1.0;
    if (winner === 'draw') return 0.0;
    if (winner !== null) return -1.0;

    const { canonicalKey } = canonicalizeBoard(board, this.gridSize);
    const memoKey = `${canonicalKey}:${mover}:${depth}`;
    const cached = memo.get(memoKey);
    if (cached !== undefined) return cached;

    if (depth <= 0 || budget.remaining <= 0) {
      if (variant === 'standard') {
        const node = this.nodes.get(canonicalKey);
        if (node) {
          const edges = Object.values(node.edges).filter((e) => e.visits > 0);
          if (edges.length > 0) {
            const bestQ = Math.max(...edges.map((e) => e.qValue));
            memo.set(memoKey, bestQ);
            return bestQ;
          }
        }
      }
      const h =
        this.gridSize > 3
          ? (variant === 'misere' ? -1 : 1) * this.evaluateHeuristic(board, mover)
          : 0;
      memo.set(memoKey, h);
      return h;
    }

    budget.remaining -= 1;
    const available = getAvailableMoves(board);
    const opponent: Player = mover === 'X' ? 'O' : 'X';
    let best = -Infinity;

    for (const cell of available) {
      const nextBoard = applyMove(board, cell, mover);
      const score = -this.evaluateBoardNegamax(
        nextBoard,
        opponent,
        depth - 1,
        -beta,
        -alpha,
        memo,
        budget,
        variant,
      );
      if (score > best) best = score;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }

    memo.set(memoKey, best);
    return best;
  }

  /**
   * Selects a move for `player` from `board` scaled by `skillPercent` (5..100)
   * and `lookaheadDepth` (0..9):
   * - 5% (Rookie, depth 0): ignores known games; 5% chance of immediate tactical awareness.
   * - 25%..75% (Apprentice..Master): uses forward lookahead + DAG `skillPercent`% of the time.
   * - 100% (Grandmaster, depth 9): looks all the way to the end of the game; takes winning
   *   paths, and prefers unseen paths over paths with a higher probability of a draw.
   */
  public chooseMove(
    board: Board,
    player: Player,
    options: ChooseMoveOptions = {},
  ): number {
    const available = getAvailableMoves(board);
    if (available.length === 0) return -1;

    const pickRandom = (cells: number[]): number =>
      cells[Math.floor(Math.random() * cells.length)];

    const skillPercent = options.skillPercent ?? 100;
    const variant: RuleVariant = options.variant ?? 'standard';
    const rawDepth = options.lookaheadDepth ?? 9;
    const effectiveDepth =
      available.length <= 9
        ? rawDepth
        : available.length <= 16
          ? Math.min(rawDepth, 4)
          : Math.min(rawDepth, 3);

    // 5% Rookie: does not use known games at all, 0 forward vision
    if (skillPercent <= 5) {
      if (Math.random() < 0.05) {
        for (const cell of available) {
          if (
            checkWinner(applyMove(board, cell, player), this.gridSize, variant)
              .winner === player
          ) {
            return cell;
          }
        }
      }
      return pickRandom(available);
    }

    // Intermediate personalities (25%, 50%, 75%): fall back to random move (100 - skillPercent)% of the time
    if (skillPercent < 100 && Math.random() >= skillPercent / 100) {
      return pickRandom(available);
    }

    // 1a. Always take an immediate 1-move win if one exists
    for (const cell of available) {
      if (
        checkWinner(applyMove(board, cell, player), this.gridSize, variant)
          .winner === player
      ) {
        return cell;
      }
    }

    const { canonicalKey, symmetryIndex } = canonicalizeBoard(
      board,
      this.gridSize,
    );
    const invPerm = getInverseSymmetries(this.gridSize)[symmetryIndex];
    const node = variant === 'standard' ? this.nodes.get(canonicalKey) : undefined;

    const opponent: Player = player === 'X' ? 'O' : 'X';
    const blockingMoves = available.filter(
      (cell) =>
        checkWinner(applyMove(board, cell, opponent), this.gridSize, variant)
          .winner === opponent,
    );

    const memo = new Map<string, number>();
    const budget = { remaining: 3500 };
    const evaluated = available.map((origCell) => {
      const canonCell = invPerm[origCell];
      const edge = node?.edges[canonCell] ?? null;
      const isVisited = edge !== null && edge.visits > 0;
      const nextBoard = applyMove(board, origCell, player);
      const lookaheadScore =
        effectiveDepth > 0
          ? -this.evaluateBoardNegamax(
              nextBoard,
              opponent,
              effectiveDepth - 1,
              -Infinity,
              Infinity,
              memo,
              budget,
              variant,
            )
          : (edge?.qValue ?? 0);

      const drawHeavy =
        edge !== null && edge.visits > 0 && edge.draws >= edge.wins;

      return {
        cell: origCell,
        edge,
        isVisited,
        lookaheadScore,
        drawHeavy,
      };
    });

    const unvisited = evaluated.filter((e) => !e.isVisited);
    const visited = evaluated.filter((e) => e.isVisited);

    // 1b. Proven winning moves (forward lookahead confirms win, not draw-heavy)
    const winningMoves = visited.filter(
      (e) =>
        e.lookaheadScore > 0.25 &&
        !e.drawHeavy &&
        (e.edge!.qValue > 0 || e.lookaheadScore >= 0.99),
    );
    if (winningMoves.length > 0) {
      const maxScore = Math.max(...winningMoves.map((e) => e.lookaheadScore));
      const best = winningMoves.filter(
        (e) => Math.abs(e.lookaheadScore - maxScore) <= 1e-4,
      );
      return pickRandom(best.map((e) => e.cell));
    }

    // 2. If unvisited paths exist and known paths are draw-heavy or non-winning (<= 0.1),
    // explore an unseen path (preferring blocking moves) instead of repeating a draw.
    if (unvisited.length > 0) {
      const bestVisitedScore =
        visited.length > 0
          ? Math.max(...visited.map((e) => e.lookaheadScore))
          : -Infinity;
      const allVisitedDrawHeavy =
        visited.length > 0 && visited.every((e) => e.drawHeavy);

      if (
        visited.length === 0 ||
        bestVisitedScore <= 0.1 ||
        allVisitedDrawHeavy
      ) {
        const unvisitedBlocks = unvisited.filter((e) =>
          blockingMoves.includes(e.cell),
        );
        if (unvisitedBlocks.length > 0) {
          return pickRandom(unvisitedBlocks.map((e) => e.cell));
        }
        // Among unvisited moves, pick those with the highest forward lookahead score
        const maxUnvisited = Math.max(...unvisited.map((e) => e.lookaheadScore));
        const bestUnvisited = unvisited.filter(
          (e) => Math.abs(e.lookaheadScore - maxUnvisited) <= 1e-4,
        );
        return pickRandom(bestUnvisited.map((e) => e.cell));
      }
    }

    // 3. Otherwise pick the highest lookahead-evaluated move
    const exploreRate = options.exploreRate ?? 0.08;
    const maxScore = Math.max(...evaluated.map((e) => e.lookaheadScore));
    const topMoves = evaluated.filter(
      (e) => Math.abs(e.lookaheadScore - maxScore) <= 1e-4,
    );

    // In 2-NPC mode on tied non-winning lines (e.g. all draws), pick least-visited
    // moves so all optimal openings (center, corner, edge) and branches are explored.
    if (exploreRate > 0.15 && maxScore <= 0.1) {
      const minVisits = Math.min(...topMoves.map((e) => e.edge?.visits ?? 0));
      const leastVisited = topMoves.filter(
        (e) => (e.edge?.visits ?? 0) === minVisits,
      );
      return pickRandom(leastVisited.map((e) => e.cell));
    }

    const maxQ = Math.max(...topMoves.map((e) => e.edge?.qValue ?? 0));
    const bestMoves = topMoves.filter(
      (e) => Math.abs((e.edge?.qValue ?? 0) - maxQ) <= 1e-4,
    );
    return pickRandom(bestMoves.map((e) => e.cell));
  }

  public getEdgeStatsForBoard(
    board: Board,
  ): Array<{ cell: number; stats: DagEdgeStats | null }> {
    const available = getAvailableMoves(board);
    const { canonicalKey, symmetryIndex } = canonicalizeBoard(
      board,
      this.gridSize,
    );
    const invPerm = getInverseSymmetries(this.gridSize)[symmetryIndex];
    const node = this.nodes.get(canonicalKey);
    return available.map((origCell) => {
      const canonCell = invPerm[origCell];
      return {
        cell: origCell,
        stats: node?.edges[canonCell] ?? null,
      };
    });
  }

  public serialize(): SerializedDagBrain {
    return {
      version: 1,
      gridSize: this.gridSize,
      totalGames: this.totalGames,
      xWins: this.xWins,
      oWins: this.oWins,
      draws: this.draws,
      nodes: Array.from(this.nodes.entries()),
      uniqueGames: Array.from(this.uniqueGames.values()),
      learningHistory: [...this.learningHistory],
    };
  }

  public static deserialize(
    data: SerializedDagBrain,
    fallbackGridSize: GridSize = 3,
  ): DagBrain {
    const gridSize = data?.gridSize ?? fallbackGridSize;
    const brain = new DagBrain(gridSize);
    if (!data || data.version !== 1) return brain;

    brain.totalGames = data.totalGames ?? 0;
    brain.xWins = data.xWins ?? 0;
    brain.oWins = data.oWins ?? 0;
    brain.draws = data.draws ?? 0;
    brain.nodes = new Map(data.nodes ?? []);
    brain.uniqueGames = new Map((data.uniqueGames ?? []).map((g) => [g.id, g]));
    brain.learningHistory = data.learningHistory ?? [];
    return brain;
  }
}
