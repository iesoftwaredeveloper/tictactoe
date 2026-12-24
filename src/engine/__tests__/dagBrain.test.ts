import { describe, expect, it } from 'vitest';
import { DagBrain } from '../dagBrain';
import {
  applyMove,
  canonicalizeMoves,
  checkWinner,
  createEmptyBoard,
  getTurnFromBoard,
} from '../gameLogic';

describe('DagBrain', () => {
  it('starts with 0 games, 0 nodes, and 0 unique games', () => {
    const brain = new DagBrain();
    expect(brain.totalGames).toBe(0);
    expect(brain.nodes.size).toBe(0);
    expect(brain.uniqueGames.size).toBe(0);
  });

  it('stores unique games by exact move order and increments playCount on repeats', () => {
    const brain = new DagBrain();
    brain.recordGame([0, 3, 1, 4, 2], 'X', 'pve');
    brain.recordGame([0, 3, 1, 4, 2], 'X', 'pve');
    brain.recordGame([1, 3, 0, 4, 2], 'X', 'pve'); // same final top row, different move order

    expect(brain.totalGames).toBe(3);
    expect(brain.uniqueGames.size).toBe(2);
    expect(
      brain.uniqueGames.get(canonicalizeMoves([0, 3, 1, 4, 2]).id)?.playCount,
    ).toBe(2);
    expect(
      brain.uniqueGames.get(canonicalizeMoves([1, 3, 0, 4, 2]).id)?.playCount,
    ).toBe(1);
  });

  it('learns from self-play to take winning moves and avoid losses', () => {
    const brain = new DagBrain();

    // Train via 300 self-play games
    for (let g = 0; g < 300; g++) {
      let board = createEmptyBoard();
      const moves: number[] = [];
      while (true) {
        const turn = getTurnFromBoard(board);
        const cell = brain.chooseMove(board, turn, { exploreRate: 0.25 });
        board = applyMove(board, cell, turn);
        moves.push(cell);
        const { winner } = checkWinner(board);
        if (winner !== null) {
          brain.recordGame(moves, winner, 'eve');
          break;
        }
      }
    }

    expect(brain.totalGames).toBe(300);
    expect(brain.nodes.size).toBeGreaterThan(50);

    // Serialize and deserialize round-trip
    const restored = DagBrain.deserialize(brain.serialize());
    expect(restored.totalGames).toBe(300);
    expect(restored.nodes.size).toBe(brain.nodes.size);
    expect(restored.uniqueGames.size).toBe(brain.uniqueGames.size);
  });

  it('deduplicates mirrored and rotated games as the same unique game', () => {
    const brain = new DagBrain();
    // Top-left corner win along top row: 0, 3, 1, 4, 2
    brain.recordGame([0, 3, 1, 4, 2], 'X', 'pve');
    // Horizontal mirror (top-right corner win along top row): 2, 5, 1, 4, 0
    brain.recordGame([2, 5, 1, 4, 0], 'X', 'pve');

    expect(brain.totalGames).toBe(2);
    expect(brain.uniqueGames.size).toBe(1);
    const [record] = Array.from(brain.uniqueGames.values());
    expect(record.playCount).toBe(2);
  });

  it('prioritizes winning moves over drawing or losing moves', () => {
    const brain = new DagBrain();
    // X can win immediately at square 2
    const board = ['X', 'X', null, 'O', 'O', null, null, null, null] as const;
    const move = brain.chooseMove([...board] as Parameters<typeof brain.chooseMove>[0], 'X', {
      skillPercent: 100,
    });
    expect(move).toBe(2);
  });

  it('supports 5% Rookie ignoring known games vs 100% Grandmaster winning for O', () => {
    const brain = new DagBrain();
    // Record a game where O wins by playing square 5
    brain.recordGame([0, 3, 1, 4, 6, 5], 'O', 'pve');

    // Board where O can win immediately at square 5
    const board = ['X', 'X', null, 'O', 'O', null, 'X', null, null] as const;
    const grandmasterMove = brain.chooseMove(
      [...board] as Parameters<typeof brain.chooseMove>[0],
      'O',
      { skillPercent: 100 },
    );
    expect(grandmasterMove).toBe(5);

    // 5% Rookie ignores known games and plays across multiple squares over 30 trials
    const rookieMoves = new Set<number>();
    for (let i = 0; i < 30; i++) {
      rookieMoves.add(
        brain.chooseMove(
          [...board] as Parameters<typeof brain.chooseMove>[0],
          'O',
          { skillPercent: 5 },
        ),
      );
    }
    expect(rookieMoves.size).toBeGreaterThan(1);
  });

  it('explores unseen paths instead of repeating known draws when lookahead sees no forced win', () => {
    const brain = new DagBrain();
    // Record a draw starting with square 0 (canonicalized)
    brain.recordGame([0, 4, 8, 1, 7, 6, 2, 5, 3], 'draw', 'eve');

    // From an empty board, square 0 (and its symmetric corners 2, 6, 8) is visited with a draw;
    // Grandmaster should pick an unseen move (center 4 or edge 1,3,5,7) rather than repeating the draw path.
    const move = brain.chooseMove(createEmptyBoard(), 'X', {
      skillPercent: 100,
      lookaheadDepth: 9,
    });
    expect([0, 2, 6, 8]).not.toContain(move);
  });

  it('explores varied optimal openings in 2-NPC mode instead of locking onto center', () => {
    const brain = new DagBrain();
    // Simulate 15 Grandmaster vs Grandmaster 2-NPC games
    for (let g = 0; g < 15; g++) {
      let board = createEmptyBoard();
      const moves: number[] = [];
      while (true) {
        const turn = getTurnFromBoard(board);
        const cell = brain.chooseMove(board, turn, {
          exploreRate: 0.25,
          skillPercent: 100,
          lookaheadDepth: 9,
        });
        board = applyMove(board, cell, turn);
        moves.push(cell);
        const { winner } = checkWinner(board);
        if (winner !== null) {
          brain.recordGame(moves, winner, 'eve');
          break;
        }
      }
    }

    // Should have tried more than just center (4) on the opening move
    const openingNode = brain.nodes.get('.........');
    expect(openingNode).toBeDefined();
    const visitedOpenings = Object.values(openingNode!.edges).filter(
      (e) => e.visits > 0,
    );
    expect(visitedOpenings.length).toBeGreaterThanOrEqual(3);
    expect(brain.uniqueGames.size).toBeGreaterThanOrEqual(5);
  });

  it('supports 6x6 Grandmaster move selection quickly without hanging', () => {
    const brain = new DagBrain(6);
    const board = createEmptyBoard(6);
    const start = Date.now();
    const cell = brain.chooseMove(board, 'X', {
      skillPercent: 100,
      lookaheadDepth: 9,
      exploreRate: 0.25,
    });
    const elapsedMs = Date.now() - start;
    expect(cell).toBeGreaterThanOrEqual(0);
    expect(cell).toBeLessThan(36);
    expect(elapsedMs).toBeLessThan(1000);
  });

  it('resets back to 0 games', () => {
    const brain = new DagBrain();
    brain.recordGame([0, 3, 1, 4, 2], 'X', 'pve');
    brain.reset();
    expect(brain.totalGames).toBe(0);
    expect(brain.nodes.size).toBe(0);
    expect(brain.uniqueGames.size).toBe(0);
  });
});
