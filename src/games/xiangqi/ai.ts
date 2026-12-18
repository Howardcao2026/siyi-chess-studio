import {
  applyXqMove,
  getXqLegalMoves,
  isXqInCheck,
  XiangqiState,
  XQ_CHAR,
  XqColor,
  XqMove,
  XqPieceType,
} from './engine';

export type XqAiDifficulty = 'novice' | 'standard';

const XQ_VALUES: Record<XqPieceType, number> = {
  k: 20000,
  r: 900,
  c: 450,
  h: 400,
  e: 210,
  a: 200,
  p: 100,
};

function evaluateXqBoard(state: XiangqiState, perspective: XqColor): number {
  let score = 0;
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = state.board[r][c];
      if (!p) continue;
      let val = XQ_VALUES[p.type];
      if (p.type === 'p') {
        const crossed = p.color === 'r' ? r <= 4 : r >= 5;
        if (crossed) val += 110;
        if (c >= 2 && c <= 6 && crossed) val += 25;
      } else if (p.type === 'c' && c === 4) {
        val += 35; // Central cannon bonus
      } else if (p.type === 'h' && c >= 2 && c <= 6) {
        val += 20;
      }
      score += p.color === perspective ? val : -val;
    }
  }
  return score;
}

function orderXqMoves(moves: XqMove[]): XqMove[] {
  return [...moves].sort((a, b) => {
    const sa = a.captured ? XQ_VALUES[a.captured.type] * 10 - XQ_VALUES[a.piece.type] : 0;
    const sb = b.captured ? XQ_VALUES[b.captured.type] * 10 - XQ_VALUES[b.piece.type] : 0;
    return sb - sa;
  });
}

function minimaxXq(
  state: XiangqiState,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  perspective: XqColor
): number {
  const legal = getXqLegalMoves(state);
  if (legal.length === 0) {
    return maximizing ? -100000 - depth : 100000 + depth;
  }
  if (depth === 0) {
    return evaluateXqBoard(state, perspective);
  }

  const ordered = orderXqMoves(legal);
  if (maximizing) {
    let best = -Infinity;
    for (const m of ordered) {
      const val = minimaxXq(applyXqMove(state, m), depth - 1, alpha, beta, false, perspective);
      best = Math.max(best, val);
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of ordered) {
      const val = minimaxXq(applyXqMove(state, m), depth - 1, alpha, beta, true, perspective);
      best = Math.min(best, val);
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function chooseXqAiMove(state: XiangqiState, difficulty: XqAiDifficulty): XqMove | null {
  const legal = getXqLegalMoves(state);
  if (legal.length === 0) return null;

  const perspective = state.turn;
  const ordered = orderXqMoves(legal);

  if (difficulty === 'novice') {
    const scored = ordered.map((m) => ({
      move: m,
      score: evaluateXqBoard(applyXqMove(state, m), perspective) + (Math.random() - 0.5) * 320,
    }));
    scored.sort((a, b) => b.score - a.score);
    const pool = scored.slice(0, Math.min(4, scored.length));
    return pool[Math.floor(Math.random() * pool.length)].move;
  }

  let bestScore = -Infinity;
  let bestMoves: XqMove[] = [];
  for (const m of ordered) {
    const score = minimaxXq(applyXqMove(state, m), 2, -Infinity, Infinity, false, perspective);
    if (score > bestScore + 6) {
      bestScore = score;
      bestMoves = [m];
    } else if (Math.abs(score - bestScore) <= 6) {
      bestMoves.push(m);
    }
  }
  return bestMoves[Math.floor(Math.random() * bestMoves.length)] ?? ordered[0];
}

export interface XqCoachHint {
  move: XqMove;
  reason: string;
}

export function getXqCoachHint(state: XiangqiState): XqCoachHint | null {
  const move = chooseXqAiMove(state, 'standard');
  if (!move) return null;

  const next = applyXqMove(state, move);
  const enemyMoves = getXqLegalMoves(next);
  if (enemyMoves.length === 0) {
    return { move, reason: '妙手绝杀！走这一步就能直接赢得棋局！' };
  }
  if (move.captured) {
    return {
      move,
      reason: `好机会！用「${XQ_CHAR[move.piece.color][move.piece.type]}」吃掉对方的「${XQ_CHAR[move.captured.color][move.captured.type]}」。`,
    };
  }
  if (isXqInCheck(next.board, next.turn)) {
    return { move, reason: '主动将军，迫使对手慌忙防守！' };
  }
  if (move.piece.type === 'c' && move.to.col === 4) {
    return { move, reason: '架起「当头炮」瞄准中路，是中国象棋最经典的进攻招式。' };
  }
  if (move.piece.type === 'r') {
    return { move, reason: '把主力「車」开到通畅的大道上，掌控全局。' };
  }
  return { move, reason: '出动子力、稳固阵型，为下一步进攻做好准备。' };
}
