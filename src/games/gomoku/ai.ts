import {
  checkBlackForbidden,
  evaluatePointPatterns,
  GomokuState,
  GridPoint,
  inGrid,
  StoneColor,
} from './engine';

export type GomokuAiDifficulty = 'novice' | 'standard';

function getCandidatePoints(state: GomokuState): GridPoint[] {
  const { size, board } = state;
  let hasStone = false;
  const set = new Set<string>();
  const points: GridPoint[] = [];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] !== null) {
        hasStone = true;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (inGrid(nr, nc, size) && board[nr][nc] === null) {
              const key = `${nr},${nc}`;
              if (!set.has(key)) {
                set.add(key);
                points.push({ row: nr, col: nc });
              }
            }
          }
        }
      }
    }
  }

  if (!hasStone) {
    const mid = Math.floor(size / 2);
    return [{ row: mid, col: mid }];
  }

  return points.filter((p) => {
    if (state.renjuForbidden && state.turn === 'b') {
      return checkBlackForbidden(board, p) === null;
    }
    return true;
  });
}

export function chooseGomokuAiMove(
  state: GomokuState,
  difficulty: GomokuAiDifficulty
): GridPoint | null {
  if (state.winner) return null;
  const candidates = getCandidatePoints(state);
  if (candidates.length === 0) return null;

  const me: StoneColor = state.turn;
  const foe: StoneColor = me === 'b' ? 'w' : 'b';

  const scored = candidates.map((pt) => {
    const atk = evaluatePointPatterns(state.board, pt, me);
    const def = evaluatePointPatterns(state.board, pt, foe);

    let total = atk.score * 1.08 + def.score * 0.96;
    if (atk.makesFive) total = 10_000_000;
    else if (def.makesFive) total = 5_000_000;

    if (difficulty === 'novice') {
      // Friendly novice still blocks immediate 4s most of the time, but leaves room for creative 3-3 / 4-3 wins
      if (!atk.makesFive && !def.makesFive) {
        total = total * 0.6 + Math.random() * 6500;
      }
    } else {
      total += Math.random() * 18;
    }

    return { pt, total };
  });

  scored.sort((a, b) => b.total - a.total);
  if (difficulty === 'novice') {
    const top = scored.slice(0, Math.min(3, scored.length));
    return top[Math.floor(Math.random() * top.length)].pt;
  }
  return scored[0].pt;
}

export interface GomokuCoachHint {
  point: GridPoint;
  reason: string;
}

export function getGomokuCoachHint(state: GomokuState): GomokuCoachHint | null {
  const best = chooseGomokuAiMove(state, 'standard');
  if (!best) return null;

  const me = state.turn;
  const foe: StoneColor = me === 'b' ? 'w' : 'b';
  const atk = evaluatePointPatterns(state.board, best, me);
  const def = evaluatePointPatterns(state.board, best, foe);

  if (atk.makesFive) {
    return { point: best, reason: '绝杀时刻！落在这里立刻连成五子获胜！' };
  }
  if (def.makesFive) {
    return { point: best, reason: '警报！对手差一子就五连了，必须先堵住这里。' };
  }
  if (atk.liveFours > 0) {
    return { point: best, reason: '妙手！这里能走出「活四」，对手怎么堵都挡不住。' };
  }
  if (atk.rushFours >= 1 && atk.liveThrees >= 1) {
    return { point: best, reason: '漂亮！落在这里能同时形成「四三杀」，一举锁定胜局。' };
  }
  if (atk.liveThrees >= 2) {
    return { point: best, reason: '精彩！这步能构成「双活三」，对手顾此失彼。' };
  }
  if (def.liveFours > 0 || def.liveThrees >= 1) {
    return { point: best, reason: '对手正在暗中组织进攻，先占住这个要害点化解危机。' };
  }
  if (atk.liveThrees >= 1) {
    return { point: best, reason: '主动进攻！走在这里能形成「活三」，逼迫对手防守。' };
  }
  return { point: best, reason: '向己方棋子周围延展布局，悄悄连成多条潜在进攻线。' };
}

export function getGomokuDangerPoints(state: GomokuState): GridPoint[] {
  if (state.winner) return [];
  const foe: StoneColor = state.turn === 'b' ? 'w' : 'b';
  const candidates = getCandidatePoints(state);
  return candidates.filter((pt) => {
    const def = evaluatePointPatterns(state.board, pt, foe);
    return def.makesFive || def.liveFours > 0;
  });
}
