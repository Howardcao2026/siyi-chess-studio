export type GoColor = 'b' | 'w';
export type GoSize = 9 | 13;

export interface GoPoint {
  row: number;
  col: number;
}

export interface GoScoreResult {
  blackStones: number;
  whiteStones: number;
  blackTerritory: number;
  whiteTerritory: number;
  komi: number;
  blackTotal: number;
  whiteTotal: number;
  winner: GoColor;
  margin: number;
  territoryMap: (GoColor | null)[][];
}

export interface GoState {
  size: GoSize;
  board: (GoColor | null)[][];
  turn: GoColor;
  captures: { b: number; w: number }; // stones captured BY b / w
  koPoint: GoPoint | null;
  lastMove: GoPoint | null;
  lastMoveWasPass: boolean;
  consecutivePasses: number;
  finished: boolean;
  score: GoScoreResult | null;
  moveCount: number;
}

const ORTHO: [number, number][] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

export function goOpposite(c: GoColor): GoColor {
  return c === 'b' ? 'w' : 'b';
}

export function goInBounds(r: number, c: number, size: number): boolean {
  return r >= 0 && r < size && c >= 0 && c < size;
}

export function sameGoPoint(a: GoPoint | null, b: GoPoint | null): boolean {
  if (!a || !b) return false;
  return a.row === b.row && a.col === b.col;
}

export function formatGoLabel(pt: GoPoint, size: number): string {
  // Standard Go skips 'I'
  const letters = 'ABCDEFGHJKLMNOPQRST';
  return `${letters[pt.col]}${size - pt.row}`;
}

export function createInitialGoState(size: GoSize = 9): GoState {
  return {
    size,
    board: Array.from({ length: size }, () => Array<GoColor | null>(size).fill(null)),
    turn: 'b',
    captures: { b: 0, w: 0 },
    koPoint: null,
    lastMove: null,
    lastMoveWasPass: false,
    consecutivePasses: 0,
    finished: false,
    score: null,
    moveCount: 0,
  };
}

export function createGoStateFromStones(
  stones: { row: number; col: number; color: GoColor }[],
  turn: GoColor = 'b',
  size: GoSize = 9,
  koPoint: GoPoint | null = null
): GoState {
  const state = createInitialGoState(size);
  for (const s of stones) {
    if (goInBounds(s.row, s.col, size)) {
      state.board[s.row][s.col] = s.color;
    }
  }
  state.turn = turn;
  state.koPoint = koPoint;
  return state;
}

export function getGroupAndLiberties(
  board: (GoColor | null)[][],
  start: GoPoint
): { stones: GoPoint[]; liberties: GoPoint[] } {
  const size = board.length;
  const color = board[start.row][start.col];
  if (!color) return { stones: [], liberties: [] };

  const visited = new Set<string>();
  const libSet = new Set<string>();
  const stones: GoPoint[] = [];
  const liberties: GoPoint[] = [];
  const queue: GoPoint[] = [start];
  visited.add(`${start.row},${start.col}`);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    stones.push(cur);

    for (const [dr, dc] of ORTHO) {
      const nr = cur.row + dr;
      const nc = cur.col + dc;
      if (!goInBounds(nr, nc, size)) continue;
      const key = `${nr},${nc}`;
      const cell = board[nr][nc];
      if (cell === null) {
        if (!libSet.has(key)) {
          libSet.add(key);
          liberties.push({ row: nr, col: nc });
        }
      } else if (cell === color && !visited.has(key)) {
        visited.add(key);
        queue.push({ row: nr, col: nc });
      }
    }
  }

  return { stones, liberties };
}

export type GoMoveError = 'finished' | 'occupied' | 'ko' | 'suicide';

export function playGoMove(
  state: GoState,
  pt: GoPoint
): { ok: true; next: GoState; capturedCount: number } | { ok: false; reason: GoMoveError } {
  if (state.finished) return { ok: false, reason: 'finished' };
  if (!goInBounds(pt.row, pt.col, state.size) || state.board[pt.row][pt.col] !== null) {
    return { ok: false, reason: 'occupied' };
  }
  if (state.koPoint && sameGoPoint(state.koPoint, pt)) {
    return { ok: false, reason: 'ko' };
  }

  const nextBoard = state.board.map((row) => [...row]);
  const me = state.turn;
  const foe = goOpposite(me);
  nextBoard[pt.row][pt.col] = me;

  // Check captures of adjacent enemy groups
  const capturedStones: GoPoint[] = [];
  const checkedEnemy = new Set<string>();

  for (const [dr, dc] of ORTHO) {
    const nr = pt.row + dr;
    const nc = pt.col + dc;
    if (!goInBounds(nr, nc, state.size)) continue;
    if (nextBoard[nr][nc] !== foe) continue;
    const key = `${nr},${nc}`;
    if (checkedEnemy.has(key)) continue;

    const grp = getGroupAndLiberties(nextBoard, { row: nr, col: nc });
    for (const s of grp.stones) checkedEnemy.add(`${s.row},${s.col}`);
    if (grp.liberties.length === 0) {
      for (const s of grp.stones) {
        nextBoard[s.row][s.col] = null;
        capturedStones.push(s);
      }
    }
  }

  // Check suicide rule
  const myGroup = getGroupAndLiberties(nextBoard, pt);
  if (myGroup.liberties.length === 0) {
    return { ok: false, reason: 'suicide' };
  }

  // Simple Ko rule: captured exactly 1 stone, placing stone alone has 1 liberty
  let nextKo: GoPoint | null = null;
  if (
    capturedStones.length === 1 &&
    myGroup.stones.length === 1 &&
    myGroup.liberties.length === 1
  ) {
    nextKo = capturedStones[0];
  }

  const nextCaptures = {
    b: state.captures.b + (me === 'b' ? capturedStones.length : 0),
    w: state.captures.w + (me === 'w' ? capturedStones.length : 0),
  };

  return {
    ok: true,
    capturedCount: capturedStones.length,
    next: {
      ...state,
      board: nextBoard,
      turn: foe,
      captures: nextCaptures,
      koPoint: nextKo,
      lastMove: pt,
      lastMoveWasPass: false,
      consecutivePasses: 0,
      moveCount: state.moveCount + 1,
    },
  };
}

export function scoreGoBoard(board: (GoColor | null)[][], size: GoSize): GoScoreResult {
  const territoryMap: (GoColor | null)[][] = Array.from({ length: size }, () =>
    Array<GoColor | null>(size).fill(null)
  );

  let blackStones = 0;
  let whiteStones = 0;
  let blackTerritory = 0;
  let whiteTerritory = 0;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] === 'b') blackStones++;
      else if (board[r][c] === 'w') whiteStones++;
    }
  }

  const visited = new Set<string>();
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] !== null) continue;
      const key = `${r},${c}`;
      if (visited.has(key)) continue;

      const region: GoPoint[] = [];
      const queue: GoPoint[] = [{ row: r, col: c }];
      visited.add(key);
      let touchesBlack = false;
      let touchesWhite = false;

      while (queue.length > 0) {
        const cur = queue.shift()!;
        region.push(cur);
        for (const [dr, dc] of ORTHO) {
          const nr = cur.row + dr;
          const nc = cur.col + dc;
          if (!goInBounds(nr, nc, size)) continue;
          const cell = board[nr][nc];
          if (cell === 'b') touchesBlack = true;
          else if (cell === 'w') touchesWhite = true;
          else {
            const nk = `${nr},${nc}`;
            if (!visited.has(nk)) {
              visited.add(nk);
              queue.push({ row: nr, col: nc });
            }
          }
        }
      }

      if (touchesBlack && !touchesWhite) {
        blackTerritory += region.length;
        for (const p of region) territoryMap[p.row][p.col] = 'b';
      } else if (touchesWhite && !touchesBlack) {
        whiteTerritory += region.length;
        for (const p of region) territoryMap[p.row][p.col] = 'w';
      }
    }
  }

  const komi = size === 9 ? 5.5 : 6.5;
  const blackTotal = blackStones + blackTerritory;
  const whiteTotal = whiteStones + whiteTerritory + komi;
  const winner: GoColor = blackTotal > whiteTotal ? 'b' : 'w';
  const margin = Math.abs(blackTotal - whiteTotal);

  return {
    blackStones,
    whiteStones,
    blackTerritory,
    whiteTerritory,
    komi,
    blackTotal,
    whiteTotal,
    winner,
    margin,
    territoryMap,
  };
}

export function passGoTurn(state: GoState): GoState {
  if (state.finished) return state;
  const nextPasses = state.consecutivePasses + 1;
  const finished = nextPasses >= 2;
  return {
    ...state,
    turn: goOpposite(state.turn),
    koPoint: null,
    lastMoveWasPass: true,
    consecutivePasses: nextPasses,
    finished,
    score: finished ? scoreGoBoard(state.board, state.size) : null,
    moveCount: state.moveCount + 1,
  };
}

export interface GroupLibertyOverlay {
  anchor: GoPoint;
  color: GoColor;
  liberties: number;
  stones: GoPoint[];
}

export function getAllGroupOverlays(board: (GoColor | null)[][]): GroupLibertyOverlay[] {
  const size = board.length;
  const visited = new Set<string>();
  const result: GroupLibertyOverlay[] = [];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const color = board[r][c];
      if (!color) continue;
      const key = `${r},${c}`;
      if (visited.has(key)) continue;

      const { stones, liberties } = getGroupAndLiberties(board, { row: r, col: c });
      for (const s of stones) visited.add(`${s.row},${s.col}`);
      result.push({
        anchor: stones[0],
        color,
        liberties: liberties.length,
        stones,
      });
    }
  }
  return result;
}
