import { describe, expect, it } from 'vitest';
import {
  checkBlackForbidden,
  createGomokuStateFromStones,
  playGomokuMove,
} from './engine';
import {
  ALL_GOMOKU_STEPS,
  createStateForGomokuStep,
  evaluateGomokuStepMove,
} from './lessons';

describe('Gomoku Engine & Curriculum', () => {
  it('detects 5-in-a-row win and enforces black overline forbidden move when enabled', () => {
    const state = createGomokuStateFromStones(
      [
        { row: 7, col: 4, color: 'b' },
        { row: 7, col: 5, color: 'b' },
        { row: 7, col: 6, color: 'b' },
        { row: 7, col: 7, color: 'b' },
        { row: 7, col: 9, color: 'b' },
      ],
      'b',
      true
    );

    expect(checkBlackForbidden(state.board, { row: 7, col: 8 })).toBe('overline');
    const blocked = playGomokuMove(state, { row: 7, col: 8 });
    expect(blocked.ok).toBe(false);

    const exactFive = playGomokuMove(state, { row: 7, col: 3 });
    expect(exactFive.ok).toBe(true);
    if (exactFive.ok) {
      expect(exactFive.next.winner).toBe('b');
      expect(exactFive.next.winningLine).toHaveLength(5);
    }
  });

  it('verifies every Gomoku lesson step passes cleanly with its intended solution', () => {
    const solutions: Record<string, { row: number; col: number }> = {
      'gm1-horizontal': { row: 7, col: 9 },
      'gm1-diagonal': { row: 7, col: 7 },
      'gm2-live-three': { row: 7, col: 5 },
      'gm2-live-four': { row: 7, col: 5 },
      'gm3-double-three': { row: 7, col: 7 },
      'gm3-four-three': { row: 7, col: 7 },
      'gm4-block-four': { row: 4, col: 5 },
      'gm4-counter-block': { row: 7, col: 5 },
      'gm5-overline': { row: 7, col: 3 },
    };

    expect(ALL_GOMOKU_STEPS).toHaveLength(Object.keys(solutions).length);

    for (const step of ALL_GOMOKU_STEPS) {
      const state = createStateForGomokuStep(step);
      const res = evaluateGomokuStepMove(step, state, solutions[step.id]);
      expect(res.status, `Step ${step.id} failed: ${res.feedback}`).toBe('complete');
    }
  });
});
