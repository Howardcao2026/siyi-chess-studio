import React from 'react';
import {
  ChessMove,
  ChessState,
  Color,
  findKing,
  isInCheck,
  PieceType,
  sameSquare,
  SquareCoord,
  toAlgebraic,
} from './engine';
import { ChessPieceSvg } from './pieces';
import { BoardArrow } from './lessons';

interface ChessBoardProps {
  state: ChessState;
  selectedSquare: SquareCoord | null;
  legalMovesForSelected: ChessMove[];
  showLegalHints: boolean;
  targetSquares?: SquareCoord[];
  dangerSquares?: SquareCoord[];
  arrows?: BoardArrow[];
  coachMove?: ChessMove | null;
  pendingPromotion?: {
    from: SquareCoord;
    to: SquareCoord;
    color: Color;
  } | null;
  onSquareClick: (sq: SquareCoord) => void;
  onSelectPromotion?: (pieceType: Exclude<PieceType, 'k' | 'p'>) => void;
  onCancelPromotion?: () => void;
  disabled?: boolean;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export const ChessBoard: React.FC<ChessBoardProps> = ({
  state,
  selectedSquare,
  legalMovesForSelected,
  showLegalHints,
  targetSquares = [],
  dangerSquares = [],
  arrows = [],
  coachMove = null,
  pendingPromotion = null,
  onSquareClick,
  onSelectPromotion,
  onCancelPromotion,
  disabled = false,
}) => {
  const checkedKing = isInCheck(state.board, state.turn)
    ? findKing(state.board, state.turn)
    : null;

  const combinedArrows: BoardArrow[] = [...arrows];
  if (coachMove) {
    combinedArrows.push({
      from: coachMove.from,
      to: coachMove.to,
      tone: 'accent',
    });
  }

  return (
    <div className="relative w-full max-w-[min(640px,74vh)] aspect-square mx-auto select-none">
      {/* Handcrafted Walnut Frame */}
      <div className="w-full h-full rounded-[26px] p-3.5 sm:p-5 wood-frame-walnut flex flex-col">
        {/* Inner Board Area */}
        <div className="relative flex-1 rounded-xl overflow-hidden ring-1 ring-black/40 shadow-inner">
          <div className="w-full h-full grid grid-cols-8 grid-rows-8">
            {Array.from({ length: 64 }).map((_, idx) => {
              const row = Math.floor(idx / 8);
              const col = idx % 8;
              const sq: SquareCoord = { row, col };
              const isLight = (row + col) % 2 === 0;
              const piece = state.board[row][col];

              const isSelected = sameSquare(selectedSquare, sq);
              const isLastFrom = sameSquare(state.lastMove?.from ?? null, sq);
              const isLastTo = sameSquare(state.lastMove?.to ?? null, sq);
              const isTarget = targetSquares.some((t) => sameSquare(t, sq));
              const isDanger = dangerSquares.some((d) => sameSquare(d, sq));
              const isKingChecked = sameSquare(checkedKing, sq);

              const legalMatch = showLegalHints
                ? legalMovesForSelected.find((m) => sameSquare(m.to, sq))
                : undefined;

              return (
                <button
                  key={`${row}-${col}`}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSquareClick(sq)}
                  aria-label={`棋格 ${toAlgebraic(sq)}`}
                  className={`relative w-full h-full flex items-center justify-center transition-colors focus:outline-none ${
                    isLight ? 'square-wood-light' : 'square-wood-dark'
                  } ${disabled ? 'cursor-default' : 'cursor-pointer'} ${
                    isKingChecked ? 'check-pulse' : ''
                  }`}
                >
                  {/* Last Move Warm Amber Tint */}
                  {(isLastFrom || isLastTo) && (
                    <span className="absolute inset-0 bg-[#E5B84B]/32 pointer-events-none" />
                  )}

                  {/* Danger Ray Soft Crimson Wash */}
                  {isDanger && (
                    <span className="absolute inset-0 bg-[#C6382B]/18 pointer-events-none" />
                  )}

                  {/* Selected Ring */}
                  {isSelected && (
                    <span className="absolute inset-0 bg-[#3B7A57]/24 ring-inset ring-2 ring-[#2E6B49]/75 pointer-events-none" />
                  )}

                  {/* Target Star Marker */}
                  {isTarget && !piece && (
                    <span className="target-star z-10 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#2E6B49]/90 ring-4 ring-[#2E6B49]/25 flex items-center justify-center shadow-sm pointer-events-none">
                      <span className="w-2 h-2 rounded-full bg-[#FFFDF8]" />
                    </span>
                  )}

                  {/* Legal Move Indicator */}
                  {legalMatch && !isTarget && (
                    legalMatch.captured || legalMatch.isEnPassant ? (
                      <span className="absolute inset-[7%] rounded-full border-[3.5px] border-[#2E6B49]/70 pointer-events-none z-20" />
                    ) : (
                      <span className="w-[28%] h-[28%] rounded-full bg-[#2E6B49]/45 pointer-events-none z-20" />
                    )
                  )}

                  {/* Subtle Target Ring on Capturable Target Piece */}
                  {isTarget && piece && (
                    <span className="absolute inset-[5%] rounded-full border-[3px] border-[#2E6B49] bg-[#2E6B49]/12 pointer-events-none z-10" />
                  )}

                  {/* Chess Piece */}
                  {piece && (
                    <div
                      className={`relative z-10 w-[84%] h-[84%] transition-transform duration-150 ${
                        isSelected ? '-translate-y-0.5 scale-105' : ''
                      }`}
                    >
                      <ChessPieceSvg color={piece.color} type={piece.type} />
                    </div>
                  )}

                  {/* Delicate Rank & File Coordinates inside outer edge */}
                  {col === 0 && (
                    <span
                      className={`absolute top-0.5 left-1 text-[9px] sm:text-[10px] font-semibold leading-none pointer-events-none opacity-75 ${
                        isLight ? 'text-[#875C38]' : 'text-[#F3E5CE]'
                      }`}
                    >
                      {RANKS[row]}
                    </span>
                  )}
                  {row === 7 && (
                    <span
                      className={`absolute bottom-0.5 right-1 text-[9px] sm:text-[10px] font-semibold leading-none pointer-events-none opacity-75 ${
                        isLight ? 'text-[#875C38]' : 'text-[#F3E5CE]'
                      }`}
                    >
                      {FILES[col]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* SVG Guide Arrows Overlay */}
          {combinedArrows.length > 0 && (
            <svg
              viewBox="0 0 800 800"
              className="absolute inset-0 w-full h-full pointer-events-none z-30"
            >
              <defs>
                <marker
                  id="arrow-guide"
                  markerWidth="6"
                  markerHeight="6"
                  refX="4.5"
                  refY="3"
                  orient="auto"
                >
                  <path d="M0,0.6 L5.2,3 L0,5.4 z" fill="rgba(46, 107, 73, 0.85)" />
                </marker>
                <marker
                  id="arrow-accent"
                  markerWidth="6"
                  markerHeight="6"
                  refX="4.5"
                  refY="3"
                  orient="auto"
                >
                  <path d="M0,0.6 L5.2,3 L0,5.4 z" fill="rgba(181, 118, 36, 0.88)" />
                </marker>
                <marker
                  id="arrow-danger"
                  markerWidth="6"
                  markerHeight="6"
                  refX="4.5"
                  refY="3"
                  orient="auto"
                >
                  <path d="M0,0.6 L5.2,3 L0,5.4 z" fill="rgba(198, 56, 43, 0.82)" />
                </marker>
              </defs>
              {combinedArrows.map((a, idx) => {
                const x1 = a.from.col * 100 + 50;
                const y1 = a.from.row * 100 + 50;
                const x2 = a.to.col * 100 + 50;
                const y2 = a.to.row * 100 + 50;
                const dx = x2 - x1;
                const dy = y2 - y1;
                const len = Math.hypot(dx, dy) || 1;
                const startOffset = 18;
                const endOffset = 22;
                const sx = x1 + (dx / len) * startOffset;
                const sy = y1 + (dy / len) * startOffset;
                const ex = x2 - (dx / len) * endOffset;
                const ey = y2 - (dy / len) * endOffset;

                const tone = a.tone ?? 'guide';
                const stroke =
                  tone === 'danger'
                    ? 'rgba(198, 56, 43, 0.78)'
                    : tone === 'accent'
                      ? 'rgba(181, 118, 36, 0.84)'
                      : 'rgba(46, 107, 73, 0.82)';

                if (a.arc) {
                  const midX = (x1 + x2) / 2;
                  const midY = (y1 + y2) / 2 + (a.arc === 'up' ? -92 : 92);
                  return (
                    <path
                      key={idx}
                      d={`M ${x1} ${y1 - 14} Q ${midX} ${midY} ${x2} ${y2 - 22}`}
                      fill="none"
                      stroke={stroke}
                      strokeWidth="11"
                      strokeLinecap="round"
                      markerEnd={`url(#arrow-${tone})`}
                    />
                  );
                }

                return (
                  <line
                    key={idx}
                    x1={sx}
                    y1={sy}
                    x2={ex}
                    y2={ey}
                    stroke={stroke}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={tone === 'danger' ? '14 12' : undefined}
                    markerEnd={`url(#arrow-${tone})`}
                  />
                );
              })}
            </svg>
          )}

          {/* Promotion Picker Frosted Modal */}
          {pendingPromotion && onSelectPromotion && (
            <div
              className="absolute inset-0 z-40 bg-[#1D1D1F]/35 backdrop-blur-[4px] flex items-center justify-center p-4"
              onClick={onCancelPromotion}
            >
              <div
                className="glass-panel rounded-3xl p-5 max-w-xs w-full text-center shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <p className="text-sm font-semibold text-[#1D1D1F]">
                  选择小兵升变的兵种
                </p>
                <p className="mt-1 text-xs text-[#6E6A63]">
                  通常升变为最强的「皇后」
                </p>
                <div className="mt-4 grid grid-cols-4 gap-2.5">
                  {(['q', 'r', 'b', 'n'] as const).map((pt) => {
                    const labels = { q: '皇后', r: '战车', b: '主教', n: '骑士' };
                    return (
                      <button
                        key={pt}
                        type="button"
                        onClick={() => onSelectPromotion(pt)}
                        className="flex flex-col items-center gap-1 p-2.5 rounded-2xl bg-white/80 hover:bg-[#EFE0C6] border border-[#1D1D1F]/10 transition cursor-pointer"
                      >
                        <div className="w-11 h-11">
                          <ChessPieceSvg color={pendingPromotion.color} type={pt} />
                        </div>
                        <span className="text-xs font-medium text-[#1D1D1F]">
                          {labels[pt]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
