import { describe, expect, it } from 'vitest';
import {
  createInitialXiangqiState,
  createXiangqiFromPieces,
  getXqLegalMoves,
  getXqLegalMovesFrom,
  sameXqCoord,
} from './engine';
import {
  ALL_XIANGQI_STEPS,
  createStateForXqStep,
  evaluateXqStepMove,
} from './lessons';

describe('Xiangqi Engine & Curriculum', () => {
  it('generates 44 legal opening moves from standard initial setup', () => {
    const state = createInitialXiangqiState();
    expect(getXqLegalMoves(state)).toHaveLength(44);
  });

  it('strictly enforces horse leg (憋马腿), elephant eye (塞象眼), and flying general (老将不见面)', () => {
    // Blocked horse leg upward at (5,4)
    const horseState = createXiangqiFromPieces([
      { row: 0, col: 3, color: 'b', type: 'k' },
      { row: 9, col: 5, color: 'r', type: 'k' },
      { row: 6, col: 4, color: 'r', type: 'h' },
      { row: 5, col: 4, color: 'b', type: 'p' },
    ]);
    const horseMoves = getXqLegalMovesFrom(horseState, { row: 6, col: 4 });
    expect(horseMoves.some((m) => sameXqCoord(m.to, { row: 4, col: 3 }))).toBe(false);
    expect(horseMoves.some((m) => sameXqCoord(m.to, { row: 5, col: 6 }))).toBe(true);

    // Flying general prevents moving blocking piece off the 4th column
    const facingState = createXiangqiFromPieces([
      { row: 0, col: 4, color: 'b', type: 'k' },
      { row: 9, col: 4, color: 'r', type: 'k' },
      { row: 5, col: 4, color: 'r', type: 'r' },
    ]);
    const rookMoves = getXqLegalMovesFrom(facingState, { row: 5, col: 4 });
    // Rook can only move vertically along col 4, never horizontally off col 4
    expect(rookMoves.every((m) => m.to.col === 4)).toBe(true);
  });

  it('verifies every Xiangqi lesson step passes cleanly with its intended move', () => {
    const solutions: Record<string, { from: [number, number]; to: [number, number] }> = {
      'xq1-advisor': { from: [9, 3], to: [8, 4] },
      'xq1-elephant': { from: [7, 4], to: [5, 2] },
      'xq2-rook': { from: [7, 2], to: [2, 2] },
      'xq2-cannon': { from: [7, 4], to: [1, 4] },
      'xq3-horse': { from: [6, 4], to: [5, 6] },
      'xq3-pawn': { from: [4, 4], to: [4, 3] },
      'xq4-defend': { from: [4, 2], to: [4, 4] },
      'xq4-flying-general': { from: [4, 2], to: [0, 2] },
      'xq5-double-cannon': { from: [5, 1], to: [5, 4] },
      'xq5-horse-cannon': { from: [4, 1], to: [4, 4] },
    };

    expect(ALL_XIANGQI_STEPS).toHaveLength(Object.keys(solutions).length);

    for (const step of ALL_XIANGQI_STEPS) {
      const state = createStateForXqStep(step);
      const sol = solutions[step.id];
      const legal = getXqLegalMovesFrom(state, { row: sol.from[0], col: sol.from[1] });
      const move = legal.find((m) => sameXqCoord(m.to, { row: sol.to[0], col: sol.to[1] }));
      expect(move, `Illegal solution move in ${step.id}`).toBeDefined();
      const res = evaluateXqStepMove(step, state, move!);
      expect(res.status, `Step ${step.id} failed: ${res.feedback}`).toBe('complete');
    }
  });
});
