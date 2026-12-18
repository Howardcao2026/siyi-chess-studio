export type XqColor = 'r' | 'b';
export type XqPieceType = 'k' | 'a' | 'e' | 'h' | 'r' | 'c' | 'p';

export interface XqPiece {
  color: XqColor;
  type: XqPieceType;
}

export interface XqCoord {
  row: number; // 0..9 (0=top Black, 9=bottom Red)
  col: number; // 0..8 (0=left, 8=right)
}

export interface XqMove {
  from: XqCoord;
  to: XqCoord;
  piece: XqPiece;
  captured?: XqPiece;
}

export type XqStatus = 'playing' | 'checkmate' | 'stalemate_loss';

export interface XiangqiState {
  board: (XqPiece | null)[][];
  turn: XqColor;
  lastMove: XqMove | null;
  moveCount: number;
}

export const XQ_CHAR: Record<XqColor, Record<XqPieceType, string>> = {
  r: { k: '帥', a: '仕', e: '相', h: '馬', r: '車', c: '炮', p: '兵' },
  b: { k: '將', a: '士', e: '象', h: '馬', r: '車', c: '炮', p: '卒' },
};

export function xqOpposite(c: XqColor): XqColor {
  return c === 'r' ? 'b' : 'r';
}

export function xqInBounds(r: number, c: number): boolean {
  return r >= 0 && r < 10 && c >= 0 && c < 9;
}

export function sameXqCoord(a: XqCoord | null, b: XqCoord | null): boolean {
  if (!a || !b) return false;
  return a.row === b.row && a.col === b.col;
}

export function cloneXqBoard(board: (XqPiece | null)[][]): (XqPiece | null)[][] {
  return board.map((row) => row.map((p) => (p ? { ...p } : null)));
}

export function createInitialXiangqiState(): XiangqiState {
  const board: (XqPiece | null)[][] = Array.from({ length: 10 }, () =>
    Array<XqPiece | null>(9).fill(null)
  );

  const backRank: XqPieceType[] = ['r', 'h', 'e', 'a', 'k', 'a', 'e', 'h', 'r'];
  for (let c = 0; c < 9; c++) {
    board[0][c] = { color: 'b', type: backRank[c] };
    board[9][c] = { color: 'r', type: backRank[c] };
  }
  board[2][1] = { color: 'b', type: 'c' };
  board[2][7] = { color: 'b', type: 'c' };
  board[7][1] = { color: 'r', type: 'c' };
  board[7][7] = { color: 'r', type: 'c' };

  for (const c of [0, 2, 4, 6, 8]) {
    board[3][c] = { color: 'b', type: 'p' };
    board[6][c] = { color: 'r', type: 'p' };
  }

  return { board, turn: 'r', lastMove: null, moveCount: 0 };
}

export function createXiangqiFromPieces(
  pieces: { row: number; col: number; color: XqColor; type: XqPieceType }[],
  turn: XqColor = 'r'
): XiangqiState {
  const board: (XqPiece | null)[][] = Array.from({ length: 10 }, () =>
    Array<XqPiece | null>(9).fill(null)
  );
  for (const p of pieces) {
    if (xqInBounds(p.row, p.col)) {
      board[p.row][p.col] = { color: p.color, type: p.type };
    }
  }
  return { board, turn, lastMove: null, moveCount: 0 };
}

export function findXqKing(board: (XqPiece | null)[][], color: XqColor): XqCoord | null {
  for (let r = 0; r < 10; r++) {
    for (let c = 3; c <= 5; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'k') return { row: r, col: c };
    }
  }
  return null;
}

export function areKingsFacing(board: (XqPiece | null)[][]): boolean {
  const redK = findXqKing(board, 'r');
  const blackK = findXqKing(board, 'b');
  if (!redK || !blackK || redK.col !== blackK.col) return false;

  const col = redK.col;
  for (let r = blackK.row + 1; r < redK.row; r++) {
    if (board[r][col] !== null) return false;
  }
  return true;
}

function inPalace(row: number, col: number, color: XqColor): boolean {
  if (col < 3 || col > 5) return false;
  return color === 'r' ? row >= 7 && row <= 9 : row >= 0 && row <= 2;
}

function generatePseudoMoves(board: (XqPiece | null)[][], row: number, col: number): XqMove[] {
  const piece = board[row][col];
  if (!piece) return [];

  const moves: XqMove[] = [];
  const from = { row, col };
  const enemy = xqOpposite(piece.color);

  const tryAdd = (nr: number, nc: number) => {
    if (!xqInBounds(nr, nc)) return;
    const target = board[nr][nc];
    if (!target || target.color === enemy) {
      moves.push({ from, to: { row: nr, col: nc }, piece, captured: target ?? undefined });
    }
  };

  switch (piece.type) {
    case 'k': {
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = row + dr;
        const nc = col + dc;
        if (inPalace(nr, nc, piece.color)) tryAdd(nr, nc);
      }
      break;
    }
    case 'a': {
      for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
        const nr = row + dr;
        const nc = col + dc;
        if (inPalace(nr, nc, piece.color)) tryAdd(nr, nc);
      }
      break;
    }
    case 'e': {
      for (const [dr, dc] of [[-2, -2], [-2, 2], [2, -2], [2, 2]]) {
        const nr = row + dr;
        const nc = col + dc;
        if (!xqInBounds(nr, nc)) continue;
        // Elephant cannot cross river
        if (piece.color === 'r' && nr < 5) continue;
        if (piece.color === 'b' && nr > 4) continue;
        // Check elephant eye (塞象眼)
        const eyeR = row + dr / 2;
        const eyeC = col + dc / 2;
        if (board[eyeR][eyeC] !== null) continue;
        tryAdd(nr, nc);
      }
      break;
    }
    case 'h': {
      const horsePatterns: [number, number, number, number][] = [
        [-2, -1, -1, 0],
        [-2, 1, -1, 0],
        [2, -1, 1, 0],
        [2, 1, 1, 0],
        [-1, -2, 0, -1],
        [1, -2, 0, -1],
        [-1, 2, 0, 1],
        [1, 2, 0, 1],
      ];
      for (const [dr, dc, legR, legC] of horsePatterns) {
        const nr = row + dr;
        const nc = col + dc;
        if (!xqInBounds(nr, nc)) continue;
        // Check horse leg (憋马腿)
        if (board[row + legR][col + legC] !== null) continue;
        tryAdd(nr, nc);
      }
      break;
    }
    case 'r': {
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        let nr = row + dr;
        let nc = col + dc;
        while (xqInBounds(nr, nc)) {
          const target = board[nr][nc];
          if (!target) {
            moves.push({ from, to: { row: nr, col: nc }, piece });
          } else {
            if (target.color === enemy) {
              moves.push({ from, to: { row: nr, col: nc }, piece, captured: target });
            }
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
      break;
    }
    case 'c': {
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        let nr = row + dr;
        let nc = col + dc;
        let jumped = false;
        while (xqInBounds(nr, nc)) {
          const target = board[nr][nc];
          if (!jumped) {
            if (!target) {
              moves.push({ from, to: { row: nr, col: nc }, piece });
            } else {
              jumped = true;
            }
          } else {
            if (target) {
              if (target.color === enemy) {
                moves.push({ from, to: { row: nr, col: nc }, piece, captured: target });
              }
              break;
            }
          }
          nr += dr;
          nc += dc;
        }
      }
      break;
    }
    case 'p': {
      const forward = piece.color === 'r' ? -1 : 1;
      tryAdd(row + forward, col);
      const crossedRiver = piece.color === 'r' ? row <= 4 : row >= 5;
      if (crossedRiver) {
        tryAdd(row, col - 1);
        tryAdd(row, col + 1);
      }
      break;
    }
  }

  return moves;
}

export function isXqInCheck(board: (XqPiece | null)[][], color: XqColor): boolean {
  const king = findXqKing(board, color);
  if (!king) return false;
  if (areKingsFacing(board)) return true;

  const enemy = xqOpposite(color);
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (!p || p.color !== enemy) continue;
      const moves = generatePseudoMoves(board, r, c);
      if (moves.some((m) => m.to.row === king.row && m.to.col === king.col)) {
        return true;
      }
    }
  }
  return false;
}

export function applyXqMove(state: XiangqiState, move: XqMove): XiangqiState {
  const board = cloneXqBoard(state.board);
  board[move.from.row][move.from.col] = null;
  board[move.to.row][move.to.col] = { ...move.piece };
  return {
    board,
    turn: xqOpposite(state.turn),
    lastMove: move,
    moveCount: state.moveCount + 1,
  };
}

export function getXqLegalMovesFrom(state: XiangqiState, sq: XqCoord): XqMove[] {
  const p = state.board[sq.row][sq.col];
  if (!p || p.color !== state.turn) return [];
  const pseudo = generatePseudoMoves(state.board, sq.row, sq.col);
  return pseudo.filter((move) => {
    const next = applyXqMove(state, move);
    return !areKingsFacing(next.board) && !isXqInCheck(next.board, state.turn);
  });
}

export function getXqLegalMoves(state: XiangqiState): XqMove[] {
  const all: XqMove[] = [];
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = state.board[r][c];
      if (p && p.color === state.turn) {
        all.push(...getXqLegalMovesFrom(state, { row: r, col: c }));
      }
    }
  }
  return all;
}

export function getXqStatus(state: XiangqiState): XqStatus {
  const legal = getXqLegalMoves(state);
  if (legal.length === 0) {
    return isXqInCheck(state.board, state.turn) ? 'checkmate' : 'stalemate_loss';
  }
  return 'playing';
}

export function formatXqMoveCN(move: XqMove): string {
  const char = XQ_CHAR[move.piece.color][move.piece.type];
  const colNum = move.piece.color === 'r' ? 9 - move.to.col : move.to.col + 1;
  const action = move.captured ? `吃${XQ_CHAR[move.captured.color][move.captured.type]}` : '→';
  return `${char} ${action} ${colNum}路`;
}
