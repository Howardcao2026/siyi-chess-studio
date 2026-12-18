import {
  getGroupAndLiberties,
  GoColor,
  goInBounds,
  goOpposite,
  GoPoint,
  GoState,
  playGoMove,
} from './engine';

export type GoAiDifficulty = 'novice' | 'standard';

const ORTHO: [number, number][] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

function isOwnSimpleEye(board: (GoColor | null)[][], pt: GoPoint, color: GoColor): boolean {
  const size = board.length;
  for (const [dr, dc] of ORTHO) {
    const nr = pt.row + dr;
    const nc = pt.col + dc;
    if (!goInBounds(nr, nc, size)) continue;
    if (board[nr][nc] !== color) return false;
  }
  // Check diagonal corners
  let enemyDiags = 0;
  let totalDiags = 0;
  for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const nr = pt.row + dr;
    const nc = pt.col + dc;
    if (!goInBounds(nr, nc, size)) continue;
    totalDiags++;
    if (board[nr][nc] === goOpposite(color)) enemyDiags++;
  }
  if (totalDiags === 4) return enemyDiags <= 1;
  return enemyDiags === 0;
}

function scoreCandidateMove(state: GoState, pt: GoPoint): number {
  const me = state.turn;
  const foe = goOpposite(me);
  const { size, board } = state;

  // Never fill own true eye unless it captures
  const played = playGoMove(state, pt);
  if (!played.ok) return -Infinity;

  const { next, capturedCount } = played;
  if (capturedCount === 0 && isOwnSimpleEye(board, pt, me)) {
    return -5000;
  }

  let score = 0;

  // Huge bonus for capturing stones
  if (capturedCount > 0) {
    score += 420 + capturedCount * 160;
  }

  // Check my group liberties after move
  const myGroup = getGroupAndLiberties(next.board, pt);
  if (myGroup.liberties.length === 1 && capturedCount === 0) {
    // Self-atari is bad
    score -= 220;
  } else {
    score += Math.min(4, myGroup.liberties.length) * 18;
  }

  // Check if this move saves an adjacent own group that was in atari
  for (const [dr, dc] of ORTHO) {
    const nr = pt.row + dr;
    const nc = pt.col + dc;
    if (!goInBounds(nr, nc, size)) continue;
    if (board[nr][nc] === me) {
      const before = getGroupAndLiberties(board, { row: nr, col: nc });
      if (before.liberties.length === 1 && myGroup.liberties.length >= 2) {
        score += 310 + before.stones.length * 70;
      }
    }
    if (board[nr][nc] === foe) {
      const afterFoe = getGroupAndLiberties(next.board, { row: nr, col: nc });
      if (afterFoe.liberties.length === 1) {
        // Putting enemy into atari!
        score += 170 + afterFoe.stones.length * 40;
      } else if (afterFoe.liberties.length === 2) {
        score += 45;
      }
    }
  }

  // Positional value: 3rd & 4th lines are golden for territory
  const edgeDist = Math.min(pt.row, size - 1 - pt.row, pt.col, size - 1 - pt.col);
  if (edgeDist === 2) score += 42;
  else if (edgeDist === 3) score += 34;
  else if (edgeDist === 1) score += 12;
  else if (edgeDist === 0) score -= 18;

  // Star points in early opening
  if (state.moveCount < 10) {
    const stars = size === 9 ? [2, 4, 6] : [3, 6, 9];
    if (stars.includes(pt.row) && stars.includes(pt.col)) {
      score += 55;
    }
  }

  // Mild contact/local play preference
  let nearbyStones = 0;
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const nr = pt.row + dr;
      const nc = pt.col + dc;
      if (goInBounds(nr, nc, size) && board[nr][nc] !== null) {
        nearbyStones++;
      }
    }
  }
  if (nearbyStones > 0 && nearbyStones <= 5) score += 26;

  return score;
}

/**
 * Returns a move point, or null if the AI decides to Pass (endgame complete).
 */
export function chooseGoAiMove(state: GoState, difficulty: GoAiDifficulty): GoPoint | null {
  if (state.finished) return null;

  const { size, board } = state;
  const scored: { pt: GoPoint; score: number }[] = [];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] !== null) continue;
      const pt = { row: r, col: c };
      const base = scoreCandidateMove(state, pt);
      if (base > -1000) {
        const noise = difficulty === 'novice' ? (Math.random() - 0.5) * 160 : Math.random() * 16;
        scored.push({ pt, score: base + noise });
      }
    }
  }

  if (scored.length === 0) return null;
  scored.sort((a, b) => b.score - a.score);

  // If opponent just passed and best move has low value, pass gracefully to conclude game
  const passThreshold = state.lastMoveWasPass ? 45 : -25;
  if (scored[0].score < passThreshold) {
    return null;
  }

  if (difficulty === 'novice') {
    const pool = scored.slice(0, Math.min(4, scored.length));
    return pool[Math.floor(Math.random() * pool.length)].pt;
  }
  return scored[0].pt;
}

export interface GoCoachHint {
  point: GoPoint | null;
  reason: string;
}

export function getGoCoachHint(state: GoState): GoCoachHint {
  const pt = chooseGoAiMove(state, 'standard');
  if (!pt) {
    return {
      point: null,
      reason: '棋盘上的大场和边界已经基本定型，可以点击「停一手」准备终局数子啦！',
    };
  }

  const played = playGoMove(state, pt);
  if (played.ok && played.capturedCount > 0) {
    return {
      point: pt,
      reason: `好机会！落在这里可以直接提吃对手 ${played.capturedCount} 颗棋子！`,
    };
  }

  // Check if saving own atari
  const me = state.turn;
  const foe = goOpposite(me);
  for (const [dr, dc] of ORTHO) {
    const nr = pt.row + dr;
    const nc = pt.col + dc;
    if (!goInBounds(nr, nc, state.size)) continue;
    if (state.board[nr][nc] === me) {
      const grp = getGroupAndLiberties(state.board, { row: nr, col: nc });
      if (grp.liberties.length === 1) {
        return { point: pt, reason: '快救救这颗只剩 1 气的棋子，长出新气逃离包围！' };
      }
    }
    if (played.ok && state.board[nr][nc] === foe) {
      const afterFoe = getGroupAndLiberties(played.next.board, { row: nr, col: nc });
      if (afterFoe.liberties.length === 1) {
        return { point: pt, reason: '主动「打吃」对手，把对方逼到只剩最后一口气！' };
      }
    }
  }

  if (state.moveCount < 8) {
    return { point: pt, reason: '金角银边草肚皮！先抢占角落和三线星位，围地效率最高。' };
  }
  return { point: pt, reason: '这一手既能扩大自己的地盘，又能稳固棋形。' };
}
