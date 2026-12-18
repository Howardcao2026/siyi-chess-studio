export type StoneColor = 'b' | 'w';

export interface GridPoint {
  row: number; // 0..14
  col: number; // 0..14
}

export interface GomokuState {
  size: number;
  board: (StoneColor | null)[][];
  turn: StoneColor;
  lastMove: GridPoint | null;
  winner: StoneColor | 'draw' | null;
  winningLine: GridPoint[];
  renjuForbidden: boolean;
}

export type ForbiddenReason = 'overline' | 'double-four' | 'double-three' | null;

const DIRS: [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

export function createInitialGomokuState(renjuForbidden = false, size = 15): GomokuState {
  return {
    size,
    board: Array.from({ length: size }, () => Array<StoneColor | null>(size).fill(null)),
    turn: 'b',
    lastMove: null,
    winner: null,
    winningLine: [],
    renjuForbidden,
  };
}

export function createGomokuStateFromStones(
  stones: { row: number; col: number; color: StoneColor }[],
  turn: StoneColor = 'b',
  renjuForbidden = false,
  size = 15
): GomokuState {
  const state = createInitialGomokuState(renjuForbidden, size);
  for (const s of stones) {
    if (s.row >= 0 && s.row < size && s.col >= 0 && s.col < size) {
      state.board[s.row][s.col] = s.color;
    }
  }
  state.turn = turn;
  return state;
}

export function inGrid(row: number, col: number, size = 15): boolean {
  return row >= 0 && row < size && col >= 0 && col < size;
}

export function samePoint(a: GridPoint | null, b: GridPoint | null): boolean {
  if (!a || !b) return false;
  return a.row === b.row && a.col === b.col;
}

export function formatPointLabel(p: GridPoint, size = 15): string {
  const file = String.fromCharCode(65 + p.col);
  const rank = size - p.row;
  return `${file}${rank}`;
}

export function findWinningLine(
  board: (StoneColor | null)[][],
  point: GridPoint,
  color: StoneColor,
  exactFiveOnly = false
): GridPoint[] {
  const size = board.length;
  for (const [dr, dc] of DIRS) {
    const line: GridPoint[] = [point];
    for (const sign of [-1, 1]) {
      let r = point.row + dr * sign;
      let c = point.col + dc * sign;
      while (inGrid(r, c, size) && board[r][c] === color) {
        if (sign === -1) line.unshift({ row: r, col: c });
        else line.push({ row: r, col: c });
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (exactFiveOnly ? line.length === 5 : line.length >= 5) {
      return line;
    }
  }
  return [];
}

function getLineString(
  board: (StoneColor | null)[][],
  point: GridPoint,
  dr: number,
  dc: number,
  color: StoneColor
): string {
  const size = board.length;
  let str = '';
  for (let k = -4; k <= 4; k++) {
    const r = point.row + dr * k;
    const c = point.col + dc * k;
    if (!inGrid(r, c, size)) {
      str += 'X';
    } else if (k === 0) {
      str += '1';
    } else if (board[r][c] === color) {
      str += '1';
    } else if (board[r][c] === null) {
      str += '0';
    } else {
      str += 'X';
    }
  }
  return str;
}

function countLineLength(
  board: (StoneColor | null)[][],
  point: GridPoint,
  dr: number,
  dc: number,
  color: StoneColor
): number {
  const size = board.length;
  let count = 1;
  for (const sign of [-1, 1]) {
    let r = point.row + dr * sign;
    let c = point.col + dc * sign;
    while (inGrid(r, c, size) && board[r][c] === color) {
      count++;
      r += dr * sign;
      c += dc * sign;
    }
  }
  return count;
}

/**
 * Checks standard Renju forbidden moves for Black (overline, double-four, double-three).
 */
export function checkBlackForbidden(
  board: (StoneColor | null)[][],
  point: GridPoint
): ForbiddenReason {
  if (board[point.row][point.col] !== null) return null;

  let exactFive = false;
  let hasOverline = false;
  let fourDirs = 0;
  let liveThreeDirs = 0;

  for (const [dr, dc] of DIRS) {
    const len = countLineLength(board, point, dr, dc, 'b');
    if (len === 5) exactFive = true;
    if (len >= 6) hasOverline = true;

    const line = getLineString(board, point, dr, dc, 'b');
    // Four patterns (live four or rush four)
    const isFour =
      line.includes('011110') ||
      line.includes('01111') ||
      line.includes('11110') ||
      line.includes('10111') ||
      line.includes('11011') ||
      line.includes('11101');
    if (isFour && len < 5) {
      fourDirs++;
      continue;
    }

    // Live three patterns
    const isLiveThree =
      line.includes('001110') ||
      line.includes('011100') ||
      line.includes('010110') ||
      line.includes('011010');
    if (isLiveThree) {
      liveThreeDirs++;
    }
  }

  // Exact five always wins and overrides 3-3 / 4-4
  if (exactFive) return null;
  if (hasOverline) return 'overline';
  if (fourDirs >= 2) return 'double-four';
  if (liveThreeDirs >= 2) return 'double-three';
  return null;
}

export function playGomokuMove(
  state: GomokuState,
  point: GridPoint
): { ok: true; next: GomokuState } | { ok: false; reason: ForbiddenReason | 'occupied' | 'finished' } {
  if (state.winner) return { ok: false, reason: 'finished' };
  if (!inGrid(point.row, point.col, state.size) || state.board[point.row][point.col] !== null) {
    return { ok: false, reason: 'occupied' };
  }

  if (state.renjuForbidden && state.turn === 'b') {
    const forbidden = checkBlackForbidden(state.board, point);
    if (forbidden) return { ok: false, reason: forbidden };
  }

  const nextBoard = state.board.map((r) => [...r]);
  nextBoard[point.row][point.col] = state.turn;

  const winningLine = findWinningLine(
    nextBoard,
    point,
    state.turn,
    state.renjuForbidden && state.turn === 'b'
  );

  let winner: StoneColor | 'draw' | null = null;
  if (winningLine.length >= 5) {
    winner = state.turn;
  } else {
    const hasEmpty = nextBoard.some((row) => row.some((c) => c === null));
    if (!hasEmpty) winner = 'draw';
  }

  return {
    ok: true,
    next: {
      ...state,
      board: nextBoard,
      turn: state.turn === 'b' ? 'w' : 'b',
      lastMove: point,
      winner,
      winningLine,
    },
  };
}

export function evaluatePointPatterns(
  board: (StoneColor | null)[][],
  point: GridPoint,
  color: StoneColor
): {
  makesFive: boolean;
  liveFours: number;
  rushFours: number;
  liveThrees: number;
  liveTwos: number;
  score: number;
} {
  let makesFive = false;
  let liveFours = 0;
  let rushFours = 0;
  let liveThrees = 0;
  let liveTwos = 0;

  for (const [dr, dc] of DIRS) {
    const len = countLineLength(board, point, dr, dc, color);
    if (len >= 5) {
      makesFive = true;
      continue;
    }
    const line = getLineString(board, point, dr, dc, color);
    if (line.includes('011110')) {
      liveFours++;
    } else if (
      line.includes('01111') ||
      line.includes('11110') ||
      line.includes('10111') ||
      line.includes('11011') ||
      line.includes('11101')
    ) {
      rushFours++;
    } else if (
      line.includes('001110') ||
      line.includes('011100') ||
      line.includes('010110') ||
      line.includes('011010')
    ) {
      liveThrees++;
    } else if (line.includes('001100') || line.includes('010100') || line.includes('001010')) {
      liveTwos++;
    }
  }

  let score = 0;
  if (makesFive) score += 1000000;
  if (liveFours > 0) score += 120000 * liveFours;
  if (rushFours >= 2) score += 100000;
  if (rushFours >= 1 && liveThrees >= 1) score += 90000;
  if (liveThrees >= 2) score += 45000;
  score += rushFours * 5500 + liveThrees * 4200 + liveTwos * 380;

  // Mild center preference
  const center = (board.length - 1) / 2;
  const dist = Math.abs(point.row - center) + Math.abs(point.col - center);
  score += Math.max(0, 28 - dist * 2);

  return { makesFive, liveFours, rushFours, liveThrees, liveTwos, score };
}
