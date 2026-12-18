export type Color = 'w' | 'b';
export type PieceType = 'k' | 'q' | 'r' | 'b' | 'n' | 'p';

export interface Piece {
  color: Color;
  type: PieceType;
}

export interface SquareCoord {
  row: number; // 0 = rank 8 (top), 7 = rank 1 (bottom)
  col: number; // 0 = file a (left), 7 = file h (right)
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessMove {
  from: SquareCoord;
  to: SquareCoord;
  piece: Piece;
  captured?: Piece;
  promotion?: Exclude<PieceType, 'k' | 'p'>;
  isCastle?: 'K' | 'Q';
  isEnPassant?: boolean;
}

export type GameStatus =
  | 'playing'
  | 'checkmate'
  | 'stalemate'
  | 'draw_insufficient';

export interface ChessState {
  board: (Piece | null)[][];
  turn: Color;
  castling: CastlingRights;
  enPassant: SquareCoord | null;
  halfmoveClock: number;
  fullmoveNumber: number;
  lastMove: ChessMove | null;
}

export const INITIAL_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const PIECE_CN_NAME: Record<PieceType, string> = {
  k: '王',
  q: '后',
  r: '车',
  b: '象',
  n: '马',
  p: '兵',
};

export function oppositeColor(color: Color): Color {
  return color === 'w' ? 'b' : 'w';
}

export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

export function sameSquare(a: SquareCoord | null, b: SquareCoord | null): boolean {
  if (!a || !b) return false;
  return a.row === b.row && a.col === b.col;
}

export function toAlgebraic(sq: SquareCoord): string {
  const file = String.fromCharCode(97 + sq.col);
  const rank = String(8 - sq.row);
  return `${file}${rank}`;
}

export function fromAlgebraic(alg: string): SquareCoord {
  const file = alg.charCodeAt(0) - 97;
  const rank = 8 - Number(alg[1]);
  return { row: rank, col: file };
}

export function cloneBoard(board: (Piece | null)[][]): (Piece | null)[][] {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function parseFen(fen: string): ChessState {
  const parts = fen.trim().split(/\s+/);
  const rows = parts[0].split('/');
  const board: (Piece | null)[][] = Array.from({ length: 8 }, () =>
    Array<Piece | null>(8).fill(null)
  );

  for (let r = 0; r < 8; r++) {
    let c = 0;
    for (const ch of rows[r]) {
      if (ch >= '1' && ch <= '8') {
        c += Number(ch);
      } else {
        const isUpper = ch === ch.toUpperCase();
        const color: Color = isUpper ? 'w' : 'b';
        const type = ch.toLowerCase() as PieceType;
        board[r][c] = { color, type };
        c++;
      }
    }
  }

  const turn: Color = parts[1] === 'b' ? 'b' : 'w';
  const castleStr = parts[2] ?? '-';
  const castling: CastlingRights = {
    wK: castleStr.includes('K'),
    wQ: castleStr.includes('Q'),
    bK: castleStr.includes('k'),
    bQ: castleStr.includes('q'),
  };

  const epStr = parts[3] ?? '-';
  const enPassant = epStr !== '-' && epStr.length === 2 ? fromAlgebraic(epStr) : null;
  const halfmoveClock = Number(parts[4] ?? 0);
  const fullmoveNumber = Number(parts[5] ?? 1);

  return {
    board,
    turn,
    castling,
    enPassant,
    halfmoveClock,
    fullmoveNumber,
    lastMove: null,
  };
}

export function createInitialChessState(): ChessState {
  return parseFen(INITIAL_FEN);
}

export function findKing(board: (Piece | null)[][], color: Color): SquareCoord | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'k') {
        return { row: r, col: c };
      }
    }
  }
  return null;
}

export function isSquareAttacked(
  board: (Piece | null)[][],
  target: SquareCoord,
  byColor: Color
): boolean {
  const { row, col } = target;

  // Pawn attacks: a pawn of byColor attacks diagonally forward
  const pawnSourceRow = byColor === 'w' ? row + 1 : row - 1;
  if (inBounds(pawnSourceRow, col - 1)) {
    const p = board[pawnSourceRow][col - 1];
    if (p && p.color === byColor && p.type === 'p') return true;
  }
  if (inBounds(pawnSourceRow, col + 1)) {
    const p = board[pawnSourceRow][col + 1];
    if (p && p.color === byColor && p.type === 'p') return true;
  }

  // Knight attacks
  const knightOffsets = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightOffsets) {
    const nr = row + dr;
    const nc = col + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // King attacks
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  // Rook / Queen orthogonal rays
  const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of orthoDirs) {
    let nr = row + dr;
    let nc = col + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) {
          return true;
        }
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  // Bishop / Queen diagonal rays
  const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diagDirs) {
    let nr = row + dr;
    let nc = col + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) {
          return true;
        }
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return false;
}

export function isInCheck(board: (Piece | null)[][], color: Color): boolean {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king, oppositeColor(color));
}

function generatePseudoMovesForSquare(
  state: ChessState,
  row: number,
  col: number
): ChessMove[] {
  const piece = state.board[row][col];
  if (!piece || piece.color !== state.turn) return [];

  const moves: ChessMove[] = [];
  const from = { row, col };
  const enemy = oppositeColor(piece.color);

  if (piece.type === 'p') {
    const dir = piece.color === 'w' ? -1 : 1;
    const startRow = piece.color === 'w' ? 6 : 1;
    const promoRow = piece.color === 'w' ? 0 : 7;

    const pushPawnMove = (to: SquareCoord, captured?: Piece, isEnPassant?: boolean) => {
      if (to.row === promoRow) {
        const promos: Exclude<PieceType, 'k' | 'p'>[] = ['q', 'r', 'b', 'n'];
        for (const promotion of promos) {
          moves.push({ from, to, piece, captured, promotion, isEnPassant });
        }
      } else {
        moves.push({ from, to, piece, captured, isEnPassant });
      }
    };

    const oneStepRow = row + dir;
    if (inBounds(oneStepRow, col) && !state.board[oneStepRow][col]) {
      pushPawnMove({ row: oneStepRow, col });
      const twoStepRow = row + dir * 2;
      if (row === startRow && inBounds(twoStepRow, col) && !state.board[twoStepRow][col]) {
        moves.push({ from, to: { row: twoStepRow, col }, piece });
      }
    }

    for (const dc of [-1, 1]) {
      const nr = row + dir;
      const nc = col + dc;
      if (!inBounds(nr, nc)) continue;
      const target = state.board[nr][nc];
      if (target && target.color === enemy) {
        pushPawnMove({ row: nr, col: nc }, target);
      } else if (state.enPassant && state.enPassant.row === nr && state.enPassant.col === nc) {
        const epCaptured = state.board[row][nc];
        if (epCaptured && epCaptured.color === enemy && epCaptured.type === 'p') {
          pushPawnMove({ row: nr, col: nc }, epCaptured, true);
        }
      }
    }
    return moves;
  }

  if (piece.type === 'n') {
    const offsets = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of offsets) {
      const nr = row + dr;
      const nc = col + dc;
      if (!inBounds(nr, nc)) continue;
      const target = state.board[nr][nc];
      if (!target || target.color === enemy) {
        moves.push({ from, to: { row: nr, col: nc }, piece, captured: target ?? undefined });
      }
    }
    return moves;
  }

  if (piece.type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = row + dr;
        const nc = col + dc;
        if (!inBounds(nr, nc)) continue;
        const target = state.board[nr][nc];
        if (!target || target.color === enemy) {
          moves.push({ from, to: { row: nr, col: nc }, piece, captured: target ?? undefined });
        }
      }
    }

    // Castling
    const homeRow = piece.color === 'w' ? 7 : 0;
    if (row === homeRow && col === 4 && !isSquareAttacked(state.board, from, enemy)) {
      const canK = piece.color === 'w' ? state.castling.wK : state.castling.bK;
      const canQ = piece.color === 'w' ? state.castling.wQ : state.castling.bQ;

      if (
        canK &&
        !state.board[homeRow][5] &&
        !state.board[homeRow][6] &&
        state.board[homeRow][7]?.type === 'r' &&
        state.board[homeRow][7]?.color === piece.color &&
        !isSquareAttacked(state.board, { row: homeRow, col: 5 }, enemy) &&
        !isSquareAttacked(state.board, { row: homeRow, col: 6 }, enemy)
      ) {
        moves.push({
          from,
          to: { row: homeRow, col: 6 },
          piece,
          isCastle: 'K',
        });
      }

      if (
        canQ &&
        !state.board[homeRow][1] &&
        !state.board[homeRow][2] &&
        !state.board[homeRow][3] &&
        state.board[homeRow][0]?.type === 'r' &&
        state.board[homeRow][0]?.color === piece.color &&
        !isSquareAttacked(state.board, { row: homeRow, col: 3 }, enemy) &&
        !isSquareAttacked(state.board, { row: homeRow, col: 2 }, enemy)
      ) {
        moves.push({
          from,
          to: { row: homeRow, col: 2 },
          piece,
          isCastle: 'Q',
        });
      }
    }
    return moves;
  }

  // Sliding pieces: r, b, q
  const dirs: [number, number][] = [];
  if (piece.type === 'r' || piece.type === 'q') {
    dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
  }
  if (piece.type === 'b' || piece.type === 'q') {
    dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
  }

  for (const [dr, dc] of dirs) {
    let nr = row + dr;
    let nc = col + dc;
    while (inBounds(nr, nc)) {
      const target = state.board[nr][nc];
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

  return moves;
}

export function applyMove(state: ChessState, move: ChessMove): ChessState {
  const board = cloneBoard(state.board);
  const movingPiece: Piece = move.promotion
    ? { color: move.piece.color, type: move.promotion }
    : { ...move.piece };

  board[move.from.row][move.from.col] = null;
  board[move.to.row][move.to.col] = movingPiece;

  if (move.isEnPassant) {
    board[move.from.row][move.to.col] = null;
  }

  if (move.isCastle === 'K') {
    const r = move.from.row;
    board[r][5] = board[r][7];
    board[r][7] = null;
  } else if (move.isCastle === 'Q') {
    const r = move.from.row;
    board[r][3] = board[r][0];
    board[r][0] = null;
  }

  const castling: CastlingRights = { ...state.castling };
  if (move.piece.type === 'k') {
    if (move.piece.color === 'w') {
      castling.wK = false;
      castling.wQ = false;
    } else {
      castling.bK = false;
      castling.bQ = false;
    }
  }
  if (move.from.row === 7 && move.from.col === 0) castling.wQ = false;
  if (move.from.row === 7 && move.from.col === 7) castling.wK = false;
  if (move.from.row === 0 && move.from.col === 0) castling.bQ = false;
  if (move.from.row === 0 && move.from.col === 7) castling.bK = false;
  if (move.to.row === 7 && move.to.col === 0) castling.wQ = false;
  if (move.to.row === 7 && move.to.col === 7) castling.wK = false;
  if (move.to.row === 0 && move.to.col === 0) castling.bQ = false;
  if (move.to.row === 0 && move.to.col === 7) castling.bK = false;

  let enPassant: SquareCoord | null = null;
  if (move.piece.type === 'p' && Math.abs(move.to.row - move.from.row) === 2) {
    enPassant = {
      row: (move.from.row + move.to.row) / 2,
      col: move.from.col,
    };
  }

  const halfmoveClock =
    move.piece.type === 'p' || move.captured ? 0 : state.halfmoveClock + 1;
  const fullmoveNumber =
    state.turn === 'b' ? state.fullmoveNumber + 1 : state.fullmoveNumber;

  return {
    board,
    turn: oppositeColor(state.turn),
    castling,
    enPassant,
    halfmoveClock,
    fullmoveNumber,
    lastMove: move,
  };
}

export function getLegalMovesFrom(state: ChessState, sq: SquareCoord): ChessMove[] {
  const pseudo = generatePseudoMovesForSquare(state, sq.row, sq.col);
  const myColor = state.turn;
  return pseudo.filter((move) => {
    const next = applyMove(state, move);
    return !isInCheck(next.board, myColor);
  });
}

export function getLegalMoves(state: ChessState): ChessMove[] {
  const all: ChessMove[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (p && p.color === state.turn) {
        all.push(...getLegalMovesFrom(state, { row: r, col: c }));
      }
    }
  }
  return all;
}

export function hasInsufficientMaterial(board: (Piece | null)[][]): boolean {
  const pieces: Piece[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type !== 'k') pieces.push(p);
    }
  }
  if (pieces.length === 0) return true;
  if (pieces.length === 1 && (pieces[0].type === 'b' || pieces[0].type === 'n')) {
    return true;
  }
  return false;
}

export function getGameStatus(state: ChessState): GameStatus {
  const legal = getLegalMoves(state);
  if (legal.length === 0) {
    return isInCheck(state.board, state.turn) ? 'checkmate' : 'stalemate';
  }
  if (hasInsufficientMaterial(state.board)) {
    return 'draw_insufficient';
  }
  return 'playing';
}

export function formatMoveCN(move: ChessMove): string {
  if (move.isCastle === 'K') return '王车短易位 (O-O)';
  if (move.isCastle === 'Q') return '王车长易位 (O-O-O)';
  const name = PIECE_CN_NAME[move.piece.type];
  const dest = toAlgebraic(move.to);
  if (move.isEnPassant) return `兵吃过路兵 → ${dest}`;
  const action = move.captured ? '吃' : '→';
  const promo = move.promotion ? `（升变${PIECE_CN_NAME[move.promotion]}）` : '';
  return `${name} ${action} ${dest}${promo}`;
}
