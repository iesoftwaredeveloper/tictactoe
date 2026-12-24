import { describe, expect, it } from 'vitest';
import type { Board } from '../types';
import {
  applyMove,
  boardToKey,
  checkWinner,
  createBlockedBoard,
  createEmptyBoard,
  getAvailableMoves,
  getTurnFromBoard,
} from '../gameLogic';

describe('gameLogic', () => {
  it('starts with an empty board and X turn', () => {
    const board = createEmptyBoard();
    expect(boardToKey(board)).toBe('.........');
    expect(getTurnFromBoard(board)).toBe('X');
    expect(getAvailableMoves(board)).toHaveLength(9);
  });

  it('detects row, column, and diagonal wins', () => {
    expect(
      checkWinner(['X', 'X', 'X', 'O', 'O', null, null, null, null]),
    ).toEqual({ winner: 'X', line: [0, 1, 2] });

    expect(
      checkWinner(['X', 'O', null, 'X', 'O', null, null, 'O', 'X']),
    ).toEqual({ winner: 'O', line: [1, 4, 7] });

    expect(
      checkWinner(['X', 'O', null, null, 'X', 'O', null, null, 'X']),
    ).toEqual({ winner: 'X', line: [0, 4, 8] });
  });

  it('detects draw when board is full with no winner', () => {
    expect(
      checkWinner(['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X']),
    ).toEqual({ winner: 'draw', line: null });
  });

  it('applies moves immutably and rejects occupied cells', () => {
    const board = createEmptyBoard();
    const next = applyMove(board, 4, 'X');
    expect(board[4]).toBeNull();
    expect(next[4]).toBe('X');
    expect(() => applyMove(next, 4, 'O')).toThrow();
  });

  it('supports configurable grid sizes up to 6x6', () => {
    const b4 = createEmptyBoard(4);
    expect(b4).toHaveLength(16);
    const win4: Board = [
      'X', 'X', 'X', 'X',
      'O', 'O', 'O', null,
      null, null, null, null,
      null, null, null, null,
    ];
    expect(checkWinner(win4, 4)).toEqual({ winner: 'X', line: [0, 1, 2, 3] });

    const b6 = createEmptyBoard(6);
    expect(b6).toHaveLength(36);
    // Anti-diagonal on 6x6: 5, 10, 15, 20, 25, 30
    const win6 = [...b6];
    for (const idx of [5, 10, 15, 20, 25, 30]) {
      win6[idx] = 'O';
    }
    expect(checkWinner(win6, 6)).toEqual({
      winner: 'O',
      line: [5, 10, 15, 20, 25, 30],
    });
  });

  it('supports Misere and Blocked Squares variants', () => {
    // In Misere, making 3-in-a-row of X means O wins
    const misereBoard: Board = ['X', 'X', 'X', 'O', 'O', null, null, null, null];
    expect(checkWinner(misereBoard, 3, 'misere')).toEqual({
      winner: 'O',
      line: [0, 1, 2],
    });

    const blocked3 = createBlockedBoard(3);
    expect(blocked3.filter((c) => c === 'BLOCKED')).toHaveLength(1);
    expect(getAvailableMoves(blocked3)).toHaveLength(8);

    const blocked5 = createBlockedBoard(5);
    expect(blocked5.filter((c) => c === 'BLOCKED')).toHaveLength(2);
    expect(getAvailableMoves(blocked5)).toHaveLength(23);
  });
});
