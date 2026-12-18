import React from 'react';
import {
  findXqKing,
  isXqInCheck,
  sameXqCoord,
  XiangqiState,
  XQ_CHAR,
  XqCoord,
  XqMove,
} from './engine';
import { XqArrow } from './lessons';

interface XiangqiBoardProps {
  state: XiangqiState;
  selected: XqCoord | null;
  legalMoves: XqMove[];
  showLegalHints: boolean;
  arrows?: XqArrow[];
  highlightSquares?: XqCoord[];
  dangerSquares?: XqCoord[];
  coachMove?: XqMove | null;
  onPointClick: (sq: XqCoord) => void;
  disabled?: boolean;
}

const STAR_CROSSES: XqCoord[] = [
  { row: 2, col: 1 },
  { row: 2, col: 7 },
  { row: 3, col: 0 },
  { row: 3, col: 2 },
  { row: 3, col: 4 },
  { row: 3, col: 6 },
  { row: 3, col: 8 },
  { row: 6, col: 0 },
  { row: 6, col: 2 },
  { row: 6, col: 4 },
  { row: 6, col: 6 },
  { row: 6, col: 8 },
  { row: 7, col: 1 },
  { row: 7, col: 7 },
];

export const XiangqiBoard: React.FC<XiangqiBoardProps> = ({
  state,
  selected,
  legalMoves,
  showLegalHints,
  arrows = [],
  highlightSquares = [],
  dangerSquares = [],
  coachMove = null,
  onPointClick,
  disabled = false,
}) => {
  const padX = 48;
  const padY = 46;
  const cell = 64;
  const width = padX * 2 + 8 * cell;
  const height = padY * 2 + 9 * cell;

  const px = (col: number) => padX + col * cell;
  const py = (row: number) => padY + row * cell;

  const checkedKing = isXqInCheck(state.board, state.turn)
    ? findXqKing(state.board, state.turn)
    : null;

  const allArrows: XqArrow[] = [...arrows];
  if (coachMove) {
    allArrows.push({ from: coachMove.from, to: coachMove.to, tone: 'accent' });
  }

  return (
    <div className="relative w-full max-w-[min(570px,68vh)] aspect-[9/10] mx-auto select-none">
      {/* Warm Carved Bamboo Frame */}
      <div
        className="w-full h-full rounded-[26px] p-3 sm:p-4 flex items-center justify-center"
        style={{
          background: 'linear-gradient(145deg, #9A6B3E 0%, #7C522B 55%, #65401F 100%)',
          boxShadow:
            '0 24px 48px -20px rgba(64, 38, 16, 0.42), 0 6px 16px -6px rgba(64, 38, 16, 0.25), inset 0 1px 0 rgba(255, 236, 204, 0.34)',
        }}
      >
        <div
          className="relative w-full h-full rounded-2xl overflow-hidden"
          style={{
            background:
              'repeating-linear-gradient(90deg, rgba(130,86,40,0.035) 0px, rgba(130,86,40,0.035) 3px, transparent 3px, transparent 15px), linear-gradient(155deg, #F3DFBD 0%, #E7C896 100%)',
            boxShadow: 'inset 0 0 0 1px rgba(84, 52, 22, 0.28)',
          }}
        >
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-full block"
            role="img"
            aria-label="中国象棋九路十排棋盘"
          >
            <defs>
              <radialGradient id="xq-wood-piece" cx="35%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#FFF8EB" />
                <stop offset="60%" stopColor="#F5E4C3" />
                <stop offset="100%" stopColor="#D7B784" />
              </radialGradient>
              <filter id="xq-piece-shadow" x="-25%" y="-25%" width="160%" height="160%">
                <feDropShadow dx="0" dy="3.5" stdDeviation="2.6" floodColor="#3A220C" floodOpacity="0.35" />
              </filter>
              <marker id="xq-arrow-guide" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto">
                <path d="M0,0.6 L5.2,3 L0,5.4 z" fill="rgba(46, 107, 73, 0.88)" />
              </marker>
              <marker id="xq-arrow-accent" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto">
                <path d="M0,0.6 L5.2,3 L0,5.4 z" fill="rgba(181, 118, 36, 0.9)" />
              </marker>
              <marker id="xq-arrow-danger" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto">
                <path d="M0,0.6 L5.2,3 L0,5.4 z" fill="rgba(198, 56, 43, 0.85)" />
              </marker>
            </defs>

            {/* Outer Double Border */}
            <rect
              x={px(0) - 6}
              y={py(0) - 6}
              width={8 * cell + 12}
              height={9 * cell + 12}
              fill="none"
              stroke="#6B4423"
              strokeWidth="2.4"
              opacity="0.72"
            />

            {/* Grid Lines */}
            <g stroke="#6B4423" strokeWidth="1.4" opacity="0.75">
              {/* Horizontal */}
              {Array.from({ length: 10 }).map((_, r) => (
                <line key={`h-${r}`} x1={px(0)} y1={py(r)} x2={px(8)} y2={py(r)} />
              ))}
              {/* Vertical (split across river except edges) */}
              {Array.from({ length: 9 }).map((_, c) =>
                c === 0 || c === 8 ? (
                  <line key={`v-${c}`} x1={px(c)} y1={py(0)} x2={px(c)} y2={py(9)} />
                ) : (
                  <React.Fragment key={`v-${c}`}>
                    <line x1={px(c)} y1={py(0)} x2={px(c)} y2={py(4)} />
                    <line x1={px(c)} y1={py(5)} x2={px(c)} y2={py(9)} />
                  </React.Fragment>
                )
              )}
              {/* Palace Diagonals */}
              <line x1={px(3)} y1={py(0)} x2={px(5)} y2={py(2)} />
              <line x1={px(5)} y1={py(0)} x2={px(3)} y2={py(2)} />
              <line x1={px(3)} y1={py(7)} x2={px(5)} y2={py(9)} />
              <line x1={px(5)} y1={py(7)} x2={px(3)} y2={py(9)} />
            </g>

            {/* Star Cross Corners for Cannon / Soldier positions */}
            <g stroke="#6B4423" strokeWidth="1.3" fill="none" opacity="0.65">
              {STAR_CROSSES.map(({ row, col }) => {
                const cx = px(col);
                const cy = py(row);
                const d = 5;
                const l = 9;
                return (
                  <g key={`sc-${row}-${col}`}>
                    {col > 0 && (
                      <>
                        <path d={`M ${cx - d - l} ${cy - d} H ${cx - d} V ${cy - d - l}`} />
                        <path d={`M ${cx - d - l} ${cy + d} H ${cx - d} V ${cy + d + l}`} />
                      </>
                    )}
                    {col < 8 && (
                      <>
                        <path d={`M ${cx + d + l} ${cy - d} H ${cx + d} V ${cy - d - l}`} />
                        <path d={`M ${cx + d + l} ${cy + d} H ${cx + d} V ${cy + d + l}`} />
                      </>
                    )}
                  </g>
                );
              })}
            </g>

            {/* Chu He Han Jie River Calligraphy */}
            <text
              x={px(2)}
              y={(py(4) + py(5)) / 2 + 10}
              textAnchor="middle"
              className="font-serif-sc"
              fontSize="28"
              fontWeight="600"
              fill="#6E4623"
              opacity="0.62"
              letterSpacing="14"
            >
              楚河
            </text>
            <text
              x={px(6)}
              y={(py(4) + py(5)) / 2 + 10}
              textAnchor="middle"
              className="font-serif-sc"
              fontSize="28"
              fontWeight="600"
              fill="#6E4623"
              opacity="0.62"
              letterSpacing="14"
            >
              漢界
            </text>

            {/* Highlight & Danger Rings */}
            {highlightSquares.map((sq) => (
              <circle
                key={`hl-${sq.row}-${sq.col}`}
                cx={px(sq.col)}
                cy={py(sq.row)}
                r="29"
                fill="rgba(181, 118, 36, 0.16)"
                stroke="#B57624"
                strokeWidth="2.5"
                strokeDasharray="6 4"
              />
            ))}
            {dangerSquares.map((sq) => (
              <circle
                key={`dg-${sq.row}-${sq.col}`}
                cx={px(sq.col)}
                cy={py(sq.row)}
                r="29"
                fill="rgba(198, 56, 43, 0.16)"
                stroke="#C6382B"
                strokeWidth="2.6"
                strokeDasharray="6 4"
              />
            ))}

            {/* Last Move Markers */}
            {state.lastMove && (
              <>
                <circle
                  cx={px(state.lastMove.from.col)}
                  cy={py(state.lastMove.from.row)}
                  r="10"
                  fill="rgba(181, 118, 36, 0.35)"
                />
                <circle
                  cx={px(state.lastMove.to.col)}
                  cy={py(state.lastMove.to.row)}
                  r="29"
                  fill="none"
                  stroke="#C98A2B"
                  strokeWidth="3"
                  opacity="0.85"
                />
              </>
            )}

            {/* Legal Move Dots */}
            {showLegalHints &&
              legalMoves.map((m, idx) => {
                const cx = px(m.to.col);
                const cy = py(m.to.row);
                return m.captured ? (
                  <circle
                    key={`lm-${idx}`}
                    cx={cx}
                    cy={cy}
                    r="29"
                    fill="none"
                    stroke="#2E6B49"
                    strokeWidth="3.5"
                    opacity="0.85"
                  />
                ) : (
                  <circle
                    key={`lm-${idx}`}
                    cx={cx}
                    cy={cy}
                    r="9.5"
                    fill="#2E6B49"
                    opacity="0.58"
                  />
                );
              })}

            {/* Guide Arrows */}
            {allArrows.map((a, idx) => {
              const x1 = px(a.from.col);
              const y1 = py(a.from.row);
              const x2 = px(a.to.col);
              const y2 = py(a.to.row);
              const dx = x2 - x1;
              const dy = y2 - y1;
              const len = Math.hypot(dx, dy) || 1;
              const tone = a.tone ?? 'guide';
              const stroke =
                tone === 'danger'
                  ? 'rgba(198, 56, 43, 0.8)'
                  : tone === 'accent'
                    ? 'rgba(181, 118, 36, 0.86)'
                    : 'rgba(46, 107, 73, 0.84)';
              return (
                <line
                  key={`arr-${idx}`}
                  x1={x1 + (dx / len) * 20}
                  y1={y1 + (dy / len) * 20}
                  x2={x2 - (dx / len) * 24}
                  y2={y2 - (dy / len) * 24}
                  stroke={stroke}
                  strokeWidth="8.5"
                  strokeLinecap="round"
                  markerEnd={`url(#xq-arrow-${tone})`}
                  pointerEvents="none"
                />
              );
            })}

            {/* Carved Wooden Pieces */}
            {state.board.map((rowArr, r) =>
              rowArr.map((piece, c) => {
                if (!piece) return null;
                const cx = px(c);
                const cy = py(r);
                const isSel = sameXqCoord(selected, { row: r, col: c });
                const isChecked = sameXqCoord(checkedKing, { row: r, col: c });
                const ink = piece.color === 'r' ? '#B22B22' : '#1E1D1C';

                return (
                  <g
                    key={`pc-${r}-${c}`}
                    transform={`translate(${cx}, ${cy - (isSel ? 3 : 0)})`}
                    filter="url(#xq-piece-shadow)"
                    className={disabled ? '' : 'cursor-pointer'}
                    onClick={() => !disabled && onPointClick({ row: r, col: c })}
                  >
                    {isChecked && (
                      <circle r="30.5" fill="none" stroke="#C6382B" strokeWidth="3.5" opacity="0.9" />
                    )}
                    {isSel && (
                      <circle r="30.5" fill="none" stroke="#2E6B49" strokeWidth="3.2" />
                    )}
                    <circle
                      r="26"
                      fill="url(#xq-wood-piece)"
                      stroke="#875C32"
                      strokeWidth="1.8"
                    />
                    <circle
                      r="21.5"
                      fill="none"
                      stroke={ink}
                      strokeWidth="1.35"
                      opacity="0.72"
                    />
                    <text
                      y="9.5"
                      textAnchor="middle"
                      className="font-serif-sc pointer-events-none"
                      fontSize="26"
                      fontWeight="700"
                      fill={ink}
                    >
                      {XQ_CHAR[piece.color][piece.type]}
                    </text>
                  </g>
                );
              })
            )}

            {/* Empty Point Click Targets */}
            {!disabled &&
              state.board.map((rowArr, r) =>
                rowArr.map((piece, c) => {
                  if (piece !== null) return null;
                  return (
                    <circle
                      key={`hit-${r}-${c}`}
                      cx={px(c)}
                      cy={py(r)}
                      r="25"
                      fill="transparent"
                      className="cursor-pointer"
                      onClick={() => onPointClick({ row: r, col: c })}
                    />
                  );
                })
              )}
          </svg>
        </div>
      </div>
    </div>
  );
};
