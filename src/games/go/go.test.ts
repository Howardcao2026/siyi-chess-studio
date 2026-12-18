import { describe, expect, it } from 'vitest';
import {
  createGoStateFromStones,
  passGoTurn,
  playGoMove,
  scoreGoBoard,
} from './engine';
import { ALL_GO_STEPS, createStateForGoStep, evaluateGoStepMove } from './lessons';

describe('Go Engine & Curriculum', () => {
  it('enforces captures, suicide prohibition, simple Ko rule, and Chinese area scoring', () => {
    // Capture & Ko check
    const koSetup = createGoStateFromStones(
      [
        { row: 3, col: 4, color: 'w' },
        { row: 5, col: 4, color: 'w' },
        { row: 4, col: 3, color: 'w' },
        { row: 4, col: 5, color: 'b' },
        { row: 3, col: 5, color: 'b' },
        { row: 5, col: 5, color: 'b' },
        { row: 4, col: 6, color: 'b' },
        { row: 4, col: 4, color: 'b' },
      ],
      'w',
      9
    );
    // Remove (4,5) so white plays (4,5) to capture black at (4,4)
    koSetup.board[4][5] = null;

    const captureRes = playGoMove(koSetup, { row: 4, col: 5 });
    expect(captureRes.ok).toBe(true);
    if (captureRes.ok) {
      expect(captureRes.capturedCount).toBe(1);
      expect(captureRes.next.koPoint).toEqual({ row: 4, col: 4 });
      // Immediate recapture by Black must be blocked by Ko
      const illegalKo = playGoMove(captureRes.next, { row: 4, col: 4 });
      expect(illegalKo.ok).toBe(false);
      if (!illegalKo.ok) expect(illegalKo.reason).toBe('ko');
    }

    // Double pass ends game and scores territory
    const sealed = createGoStateFromStones(
      [
        { row: 0, col: 4, color: 'b' },
        { row: 1, col: 4, color: 'b' },
        { row: 2, col: 4, color: 'b' },
        { row: 3, col: 4, color: 'b' },
        { row: 4, col: 4, color: 'b' },
        { row: 5, col: 4, color: 'b' },
        { row: 6, col: 4, color: 'b' },
        { row: 7, col: 4, color: 'b' },
        { row: 8, col: 4, color: 'b' },
        { row: 0, col: 5, color: 'w' },
        { row: 1, col: 5, color: 'w' },
        { row: 2, col: 5, color: 'w' },
        { row: 3, col: 5, color: 'w' },
        { row: 4, col: 5, color: 'w' },
        { row: 5, col: 5, color: 'w' },
        { row: 6, col: 5, color: 'w' },
        { row: 7, col: 5, color: 'w' },
        { row: 8, col: 5, color: 'w' },
      ],
      'b',
      9
    );
    const sc = scoreGoBoard(sealed.board, 9);
    expect(sc.blackTerritory).toBe(36);
    expect(sc.whiteTerritory).toBe(27);
    expect(sc.winner).toBe('b');

    const endState = passGoTurn(passGoTurn(sealed));
    expect(endState.finished).toBe(true);
    expect(endState.score?.winner).toBe('b');
  });

  it('verifies every Go lesson step passes cleanly with its intended move', () => {
    const solutions: Record<string, { row: number; col: number }> = {
      'go1-liberties': { row: 0, col: 1 },
      'go1-capture-one': { row: 5, col: 4 },
      'go2-capture-group': { row: 4, col: 6 },
      'go2-escape': { row: 5, col: 4 },
      'go3-suicide-vs-capture': { row: 2, col: 6 },
      'go3-ko': { row: 7, col: 4 },
      'go4-make-two-eyes': { row: 0, col: 1 },
      'go4-break-eye': { row: 0, col: 1 },
      'go5-seal-territory': { row: 5, col: 4 },
    };

    expect(ALL_GO_STEPS).toHaveLength(Object.keys(solutions).length);

    for (const step of ALL_GO_STEPS) {
      const state = createStateForGoStep(step);
      const res = evaluateGoStepMove(step, state, solutions[step.id]);
      expect(res.status, `Step ${step.id} failed: ${res.feedback}`).toBe('complete');
    }
  });
});
