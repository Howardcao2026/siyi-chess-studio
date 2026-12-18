import { describe, expect, it } from 'vitest';
import {
  applyMove,
  createInitialChessState,
  fromAlgebraic,
  getGameStatus,
  getLegalMoves,
  getLegalMovesFrom,
  isInCheck,
  parseFen,
} from './engine';

describe('Chess Engine', () => {
  it('generates 20 legal opening moves from initial position', () => {
    const state = createInitialChessState();
    const moves = getLegalMoves(state);
    expect(moves).toHaveLength(20);
    expect(getGameStatus(state)).toBe('playing');
  });

  it('supports kingside and queenside castling when clear and safe', () => {
    const state = parseFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    const kingMoves = getLegalMovesFrom(state, fromAlgebraic('e1'));
    const shortCastle = kingMoves.find((m) => m.isCastle === 'K');
    const longCastle = kingMoves.find((m) => m.isCastle === 'Q');

    expect(shortCastle).toBeDefined();
    expect(longCastle).toBeDefined();

    const afterShort = applyMove(state, shortCastle!);
    expect(afterShort.board[7][6]?.type).toBe('k');
    expect(afterShort.board[7][5]?.type).toBe('r');
    expect(afterShort.board[7][7]).toBeNull();
  });

  it('prevents castling through an attacked square or while in check', () => {
    const throughCheck = parseFen('4k3/8/8/8/8/5r2/8/4K2R w K - 0 1');
    const kingMoves = getLegalMovesFrom(throughCheck, fromAlgebraic('e1'));
    expect(kingMoves.find((m) => m.isCastle === 'K')).toBeUndefined();

    const inCheckState = parseFen('4k3/8/8/8/8/4r3/8/4K2R w K - 0 1');
    const kingMoves2 = getLegalMovesFrom(inCheckState, fromAlgebraic('e1'));
    expect(kingMoves2.find((m) => m.isCastle === 'K')).toBeUndefined();
  });

  it('supports en passant capture and removes the passed pawn', () => {
    const state = parseFen('4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1');
    const blackDoublePush = getLegalMovesFrom(state, fromAlgebraic('d7')).find(
      (m) => m.to.row === 3 && m.to.col === 3
    );
    expect(blackDoublePush).toBeDefined();

    const afterPush = applyMove(state, blackDoublePush!);
    expect(afterPush.enPassant).toEqual(fromAlgebraic('d6'));

    const epMove = getLegalMovesFrom(afterPush, fromAlgebraic('e5')).find(
      (m) => m.isEnPassant
    );
    expect(epMove).toBeDefined();

    const afterEp = applyMove(afterPush, epMove!);
    expect(afterEp.board[2][3]?.type).toBe('p');
    expect(afterEp.board[2][3]?.color).toBe('w');
    expect(afterEp.board[3][3]).toBeNull();
  });

  it('supports pawn promotion to queen, rook, bishop, or knight', () => {
    const state = parseFen('7k/4P3/8/8/8/8/8/4K3 w - - 0 1');
    const moves = getLegalMovesFrom(state, fromAlgebraic('e7'));
    expect(moves.map((m) => m.promotion).sort()).toEqual(['b', 'n', 'q', 'r']);

    const promoteQueen = moves.find((m) => m.promotion === 'q')!;
    const next = applyMove(state, promoteQueen);
    expect(next.board[0][4]).toEqual({ color: 'w', type: 'q' });
  });

  it('enforces pins so pinned pieces cannot expose own king', () => {
    const state = parseFen('4k3/8/8/8/4r3/8/4R3/4K3 w - - 0 1');
    const rookMoves = getLegalMovesFrom(state, fromAlgebraic('e2'));
    // Rook can only move along e-file (e3, e4), never horizontally
    expect(rookMoves.every((m) => m.to.col === 4)).toBe(true);
    expect(rookMoves.length).toBe(2);
  });

  it('detects checkmate accurately', () => {
    const state = parseFen('6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1');
    const mateMove = getLegalMovesFrom(state, fromAlgebraic('d1')).find(
      (m) => m.to.row === 0 && m.to.col === 3
    )!;
    const next = applyMove(state, mateMove);
    expect(isInCheck(next.board, 'b')).toBe(true);
    expect(getGameStatus(next)).toBe('checkmate');
  });

  it('detects stalemate accurately when not in check and no legal moves exist', () => {
    const state = parseFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    expect(isInCheck(state.board, 'b')).toBe(false);
    expect(getGameStatus(state)).toBe('stalemate');
  });

  it('detects draw by insufficient material', () => {
    const state = parseFen('4k3/8/8/8/8/8/8/4K1N1 w - - 0 1');
    expect(getGameStatus(state)).toBe('draw_insufficient');
  });
});
