import { describe, expect, it } from 'vitest';
import { fromAlgebraic, getLegalMovesFrom, parseFen, sameSquare } from './engine';
import { ALL_CHESS_STEPS, evaluateStepMove, getInitialTargetsForStep } from './lessons';

function playSolution(
  stepId: string,
  moves: { from: string; to: string; promo?: 'q' | 'r' | 'b' | 'n' }[]
) {
  const step = ALL_CHESS_STEPS.find((s) => s.id === stepId);
  expect(step, `Missing step ${stepId}`).toBeDefined();

  let state = parseFen(step!.fen);
  let targets = getInitialTargetsForStep(step!);
  let lastStatus = 'idle';

  for (const m of moves) {
    const fromSq = fromAlgebraic(m.from);
    const toSq = fromAlgebraic(m.to);
    const legal = getLegalMovesFrom(state, fromSq);
    const chosen = legal.find(
      (candidate) =>
        sameSquare(candidate.to, toSq) &&
        (m.promo ? candidate.promotion === m.promo : true)
    );
    expect(chosen, `Illegal move ${m.from}->${m.to} in ${stepId}`).toBeDefined();

    const res = evaluateStepMove(step!, state, chosen!, targets);
    lastStatus = res.status;
    state = res.nextState;
    targets = res.nextTargets;
  }

  expect(lastStatus).toBe('complete');
}

describe('Chess 30-Min Curriculum (15 Steps Solvability)', () => {
  it('has 15 structured interactive steps across 5 modules', () => {
    expect(ALL_CHESS_STEPS).toHaveLength(15);
  });

  it('verifies every single lesson step passes cleanly with its intended move(s)', () => {
    playSolution('c1-rook', [
      { from: 'a1', to: 'a6' },
      { from: 'a6', to: 'f6' },
    ]);
    playSolution('c1-bishop', [{ from: 'c3', to: 'g7' }]);
    playSolution('c1-queen', [
      { from: 'd2', to: 'g5' },
      { from: 'g5', to: 'b5' },
    ]);
    playSolution('c2-knight', [{ from: 'e3', to: 'd5' }]);
    playSolution('c2-king', [{ from: 'd2', to: 'c3' }]);
    playSolution('c2-pawn-move', [{ from: 'e2', to: 'e4' }]);
    playSolution('c2-pawn-capture', [{ from: 'e4', to: 'd5' }]);
    playSolution('c3-castle', [{ from: 'e1', to: 'g1' }]);
    playSolution('c3-promotion', [{ from: 'd7', to: 'd8', promo: 'q' }]);
    playSolution('c3-enpassant', [{ from: 'e5', to: 'd6' }]);
    playSolution('c4-escape-check', [{ from: 'c2', to: 'e4' }]);
    playSolution('c4-checkmate', [{ from: 'd1', to: 'd8' }]);
    playSolution('c4-stalemate', [{ from: 'g2', to: 'g7' }]);
    playSolution('c5-opening', [{ from: 'g1', to: 'f3' }]);
    playSolution('c5-mate-in-1', [{ from: 'f3', to: 'f7' }]);
  });

  it('catches the stalemate trap in c4-stalemate with helpful feedback', () => {
    const step = ALL_CHESS_STEPS.find((s) => s.id === 'c4-stalemate')!;
    const state = parseFen(step.fen);
    const trapMove = getLegalMovesFrom(state, fromAlgebraic('g2')).find((m) =>
      sameSquare(m.to, fromAlgebraic('g6'))
    )!;
    const res = evaluateStepMove(step, state, trapMove, []);
    expect(res.status).toBe('retry');
    expect(res.feedback).toContain('逼和');
  });
});
