import React from 'react';
import { GomokuState, GridPoint, samePoint } from './engine';

interface GomokuBoardProps {
  state: GomokuState;
  guidePoints?: GridPoint[];
  dangerPoints?: GridPoint[];
  forbiddenPoints?: GridPoint[];
  coachPoint?: GridPoint | null;
  onIntersectionClick: (pt: GridPoint) => void;
  disabled?: boolean;
}

const STAR_POINTS: GridPoint[] = [
  { row: 3, col: 3 },
  { row: 3, col: 11 },
  { row: 7, col: 7 },
  { row: 11, col: 3 },
  { row: 11, col: 11 },
];

export const GomokuBoard: React.FC<GomokuBoardProps> = ({
  state,
  guidePoints = [],
  dangerPoints = [],
  forbiddenPoints = [],
  coachPoint = null,
  onIntersectionClick,
  disabled = false,
}) => {
  const { size, board, lastMove, winningLine } = state;
  const pad = 42;
  const step = 44;
  const span = (size - 1) * step;
  const viewSize = pad * 2 + span;

  const coordX = (col: number) => pad + col * step;
  const coordY = (row: number) => pad + row * step;

  return (
    <div className="relative w-full max-w-[min(640px,74vh)] aspect-square mx-auto select-none">
      {/* Warm Beechwood Frame */}
      <div
        className="w-full h-full rounded-[26px] p-3 sm:p-4 flex items-center justify-center"
        style={{
          background: 'linear-gradient(145deg, #D9B783 0%, #C69E63 55%, #B2884E 100%)',
          boxShadow:
            '0 24px 48px -20px rgba(68, 44, 16, 0.36), 0 6px 16px -6px rgba(68, 44, 16, 0.22), inset 0 1px 0 rgba(255, 245, 224, 0.55)',
        }}
      >
        <div
          className="relative w-full h-full rounded-2xl overflow-hidden"
          style={{
            background:
              'repeating-linear-gradient(6deg, rgba(138,94,42,0.045) 0px, rgba(138,94,42,0.045) 3px, transparent 3px, transparent 14px), linear-gradient(145deg, #F0D9B0 0%, #E3C28E 100%)',
            boxShadow: 'inset 0 0 0 1px rgba(84, 54, 22, 0.22)',
          }}
        >
          <svg
            viewBox={`0 0 ${viewSize} ${viewSize}`}
            className="w-full h-full block"
            role="img"
            aria-label="五子棋十五路棋盘"
          >
            <defs>
              <radialGradient id="gomoku-black" cx="35%" cy="30%" r="68%">
                <stop offset="0%" stopColor="#524E4A" />
                <stop offset="42%" stopColor="#232120" />
                <stop offset="100%" stopColor="#0E0D0C" />
              </radialGradient>
              <radialGradient id="gomoku-white" cx="34%" cy="28%" r="70%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="58%" stopColor="#F5F0E6" />
                <stop offset="100%" stopColor="#D6CCB8" />
              </radialGradient>
              <filter id="stone-shadow" x="-25%" y="-25%" width="160%" height="160%">
                <feDropShadow dx="1.5" dy="3" stdDeviation="2.2" floodColor="#3A250E" floodOpacity="0.34" />
              </filter>
            </defs>

            {/* Grid Lines */}
            <g stroke="#644524" strokeWidth="1.25" opacity="0.72">
              {Array.from({ length: size }).map((_, i) => (
                <React.Fragment key={i}>
                  <line x1={coordX(0)} y1={coordY(i)} x2={coordX(size - 1)} y2={coordY(i)} />
                  <line x1={coordX(i)} y1={coordY(0)} x2={coordX(i)} y2={coordY(size - 1)} />
                </React.Fragment>
              ))}
            </g>

            {/* Outer Subtle Coordinates */}
            <g fill="#7A5730" fontSize="13" fontWeight="600" opacity="0.65">
              {Array.from({ length: size }).map((_, i) => (
                <React.Fragment key={`lbl-${i}`}>
                  <text x={coordX(i)} y={pad - 18} textAnchor="middle">
                    {String.fromCharCode(65 + i)}
                  </text>
                  <text x={pad - 20} y={coordY(i) + 4.5} textAnchor="middle">
                    {size - i}
                  </text>
                </React.Fragment>
              ))}
            </g>

            {/* Star Points */}
            {STAR_POINTS.map((s) => (
              <circle
                key={`star-${s.row}-${s.col}`}
                cx={coordX(s.col)}
                cy={coordY(s.row)}
                r="4.2"
                fill="#5B3D1D"
                opacity="0.82"
              />
            ))}

            {/* Winning Line Beam */}
            {winningLine.length >= 5 && (
              <line
                x1={coordX(winningLine[0].col)}
                y1={coordY(winningLine[0].row)}
                x2={coordX(winningLine[winningLine.length - 1].col)}
                y2={coordY(winningLine[winningLine.length - 1].row)}
                stroke="#2E6B49"
                strokeWidth="10"
                strokeLinecap="round"
                opacity="0.48"
              />
            )}

            {/* Danger Markers */}
            {dangerPoints.map((pt) =>
              board[pt.row][pt.col] === null ? (
                <g key={`danger-${pt.row}-${pt.col}`} pointerEvents="none">
                  <circle
                    cx={coordX(pt.col)}
                    cy={coordY(pt.row)}
                    r="14"
                    fill="rgba(198, 56, 43, 0.16)"
                    stroke="#C6382B"
                    strokeWidth="2.4"
                    strokeDasharray="4 3"
                  />
                </g>
              ) : null
            )}

            {/* Forbidden Preview X Marks */}
            {forbiddenPoints.map((pt) =>
              board[pt.row][pt.col] === null ? (
                <g key={`forbid-${pt.row}-${pt.col}`} pointerEvents="none">
                  <circle cx={coordX(pt.col)} cy={coordY(pt.row)} r="14" fill="rgba(198, 56, 43, 0.14)" />
                  <line
                    x1={coordX(pt.col) - 7}
                    y1={coordY(pt.row) - 7}
                    x2={coordX(pt.col) + 7}
                    y2={coordY(pt.row) + 7}
                    stroke="#B83227"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <line
                    x1={coordX(pt.col) + 7}
                    y1={coordY(pt.row) - 7}
                    x2={coordX(pt.col) - 7}
                    y2={coordY(pt.row) + 7}
                    stroke="#B83227"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </g>
              ) : null
            )}

            {/* Guide Target Dots */}
            {guidePoints.map((pt) =>
              board[pt.row][pt.col] === null ? (
                <g key={`guide-${pt.row}-${pt.col}`} pointerEvents="none">
                  <circle
                    cx={coordX(pt.col)}
                    cy={coordY(pt.row)}
                    r="13"
                    fill="rgba(46, 107, 73, 0.22)"
                    stroke="#2E6B49"
                    strokeWidth="2.4"
                  />
                  <circle cx={coordX(pt.col)} cy={coordY(pt.row)} r="4.5" fill="#2E6B49" />
                </g>
              ) : null
            )}

            {/* Coach Recommended Point */}
            {coachPoint && board[coachPoint.row][coachPoint.col] === null && (
              <g pointerEvents="none">
                <circle
                  cx={coordX(coachPoint.col)}
                  cy={coordY(coachPoint.row)}
                  r="16"
                  fill="rgba(181, 118, 36, 0.24)"
                  stroke="#B57624"
                  strokeWidth="3"
                />
                <circle cx={coordX(coachPoint.col)} cy={coordY(coachPoint.row)} r="5" fill="#B57624" />
              </g>
            )}

            {/* Stones */}
            {board.map((rowArr, r) =>
              rowArr.map((stone, c) => {
                if (!stone) return null;
                const cx = coordX(c);
                const cy = coordY(r);
                const isLast = samePoint(lastMove, { row: r, col: c });
                const isWin = winningLine.some((w) => w.row === r && w.col === c);

                return (
                  <g key={`stone-${r}-${c}`} filter="url(#stone-shadow)">
                    <circle
                      cx={cx}
                      cy={cy}
                      r="18.2"
                      fill={stone === 'b' ? 'url(#gomoku-black)' : 'url(#gomoku-white)'}
                      stroke={stone === 'b' ? '#090908' : '#BEB39E'}
                      strokeWidth="1"
                    />
                    {isLast && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r="4.2"
                        fill={stone === 'b' ? '#E5A852' : '#B83227'}
                      />
                    )}
                    {isWin && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r="19.5"
                        fill="none"
                        stroke="#2E6B49"
                        strokeWidth="2.8"
                      />
                    )}
                  </g>
                );
              })
            )}

            {/* Interactive Hit Targets */}
            {!disabled &&
              board.map((rowArr, r) =>
                rowArr.map((stone, c) => {
                  if (stone !== null) return null;
                  return (
                    <circle
                      key={`hit-${r}-${c}`}
                      cx={coordX(c)}
                      cy={coordY(r)}
                      r="20"
                      fill="transparent"
                      className="cursor-pointer hover:fill-[#2E6B49]/15 transition-colors"
                      onClick={() => onIntersectionClick({ row: r, col: c })}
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
