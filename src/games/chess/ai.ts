import {
  applyMove,
  ChessMove,
  ChessState,
  Color,
  getLegalMoves,
  isInCheck,
  PIECE_CN_NAME,
  PieceType,
} from './engine';

export type AiDifficulty = 'novice' | 'standard';

const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Simple center-favoring positional bonus for white (flipped for black)
const CENTER_BONUS = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [5, 10, 10, 10, 10, 10, 10, 5],
  [5, 10, 18, 22, 22, 18, 10, 5],
  [0, 10, 22, 32, 32, 22, 10, 0],
  [0, 10, 22, 32, 32, 22, 10, 0],
  [5, 10, 18, 22, 22, 18, 10, 5],
  [5, 10, 10, 10, 10, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

function evaluateBoard(state: ChessState, perspective: Color): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) continue;
      const base = PIECE_VALUES[p.type];
      let posBonus = 0;
      if (p.type === 'p' || p.type === 'n' || p.type === 'b') {
        posBonus = CENTER_BONUS[r][c];
        if (p.type === 'p') {
          const advance = p.color === 'w' ? 6 - r : r - 1;
          posBonus += advance * 8;
        } else {
          // Reward developing knights and bishops off back rank in opening
          const homeRank = p.color === 'w' ? 7 : 0;
          if (r !== homeRank) posBonus += 24;
        }
      } else if (p.type === 'q') {
        // Discourage bringing the queen out prematurely in the first 5 moves
        const homeRank = p.color === 'w' ? 7 : 0;
        if (state.fullmoveNumber <= 5 && r !== homeRank) {
          posBonus -= 48;
        }
      } else if (p.type === 'k') {
        // Encourage castled safety on edges in opening/middlegame
        if (c === 6 || c === 2) posBonus = 28;
      }
      const total = base + posBonus;
      score += p.color === perspective ? total : -total;
    }
  }
  return score;
}

function orderMoves(moves: ChessMove[]): ChessMove[] {
  return [...moves].sort((a, b) => {
    const scoreA =
      (a.captured ? PIECE_VALUES[a.captured.type] * 10 - PIECE_VALUES[a.piece.type] : 0) +
      (a.promotion ? 800 : 0) +
      (a.isCastle ? 120 : 0);
    const scoreB =
      (b.captured ? PIECE_VALUES[b.captured.type] * 10 - PIECE_VALUES[b.piece.type] : 0) +
      (b.promotion ? 800 : 0) +
      (b.isCastle ? 120 : 0);
    return scoreB - scoreA;
  });
}

function minimax(
  state: ChessState,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  perspective: Color
): number {
  const legal = getLegalMoves(state);
  if (legal.length === 0) {
    if (isInCheck(state.board, state.turn)) {
      return maximizing ? -100000 - depth : 100000 + depth;
    }
    return 0; // Stalemate
  }
  if (depth === 0) {
    return evaluateBoard(state, perspective);
  }

  const ordered = orderMoves(legal);

  if (maximizing) {
    let best = -Infinity;
    for (const move of ordered) {
      const val = minimax(
        applyMove(state, move),
        depth - 1,
        alpha,
        beta,
        false,
        perspective
      );
      best = Math.max(best, val);
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const move of ordered) {
      const val = minimax(
        applyMove(state, move),
        depth - 1,
        alpha,
        beta,
        true,
        perspective
      );
      best = Math.min(best, val);
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function chooseChessAiMove(
  state: ChessState,
  difficulty: AiDifficulty
): ChessMove | null {
  const legal = getLegalMoves(state);
  if (legal.length === 0) return null;

  const perspective = state.turn;
  const ordered = orderMoves(legal);

  if (difficulty === 'novice') {
    // 1-ply friendly evaluation with gentle randomness so a 10-year-old can outplay it
    const scored = ordered.map((move) => {
      const next = applyMove(state, move);
      let score = evaluateBoard(next, perspective);
      // Add playful noise (+/- 140) so novice plays naturally yet leaves openings
      score += (Math.random() - 0.5) * 280;
      return { move, score };
    });
    scored.sort((a, b) => b.score - a.score);
    const pool = scored.slice(0, Math.min(3, scored.length));
    return pool[Math.floor(Math.random() * pool.length)].move;
  }

  // Standard: 3-ply alpha-beta search (fast < 150ms in browser)
  let bestScore = -Infinity;
  let bestMoves: ChessMove[] = [];

  for (const move of ordered) {
    const next = applyMove(state, move);
    const score = minimax(next, 2, -Infinity, Infinity, false, perspective);
    if (score > bestScore + 5) {
      bestScore = score;
      bestMoves = [move];
    } else if (Math.abs(score - bestScore) <= 5) {
      bestMoves.push(move);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)] ?? ordered[0];
}

export interface CoachHint {
  move: ChessMove;
  reason: string;
}

export function getChessCoachHint(state: ChessState): CoachHint | null {
  const move = chooseChessAiMove(state, 'standard');
  if (!move) return null;

  const next = applyMove(state, move);
  const givesCheck = isInCheck(next.board, next.turn);
  const opponentMoves = getLegalMoves(next);

  if (givesCheck && opponentMoves.length === 0) {
    return { move, reason: '精彩绝杀！走这一步就能直接将死对手。' };
  }
  if (move.isCastle) {
    return { move, reason: '王车易位既保护了国王，又让战车迅速投入战斗。' };
  }
  if (move.promotion) {
    return { move, reason: '小兵冲到底线啦！赶紧升变成强大的皇后。' };
  }
  if (move.captured) {
    return {
      move,
      reason: `好机会！用${PIECE_CN_NAME[move.piece.type]}吃掉对方的${PIECE_CN_NAME[move.captured.type]}。`,
    };
  }
  if (givesCheck) {
    return { move, reason: '可以主动将军，打乱对方的防守节奏。' };
  }
  if (move.piece.type === 'n' || move.piece.type === 'b') {
    return { move, reason: '把马或象调到活跃位置，控制棋盘中心。' };
  }
  return { move, reason: '这是一步稳健的好棋，能帮你的棋子占据更有利的位置。' };
}
