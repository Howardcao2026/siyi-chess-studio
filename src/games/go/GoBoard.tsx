import React, { useMemo } from 'react';
import {
  getAllGroupOverlays,
  GoPoint,
  GoState,
  sameGoPoint,
  scoreGoBoard,
} from './engine';

interface GoBoardProps {
  state: GoState;
  showLiberties?: boolean;
  showTerritory?: boolean;
  guidePoints?: GoPoint[];
  forbiddenPoints?: GoPoint[];
  coachPoint?: GoPoint | null;
  onPointClick: (pt: GoPoint) => void;
  disabled?: boolean;
}

const LETTERS = 'ABCDEFGHJKLMNOPQRST';

function getStarPoints(size: number): GoPoint[] {
  if (size === 9) {
    return [
      { row: 2, col: 2 },
      { row: 2, col: 6 },
      { row: 4, col: 4 },
      { row: 6, col: 2 },
      { row: 6, col: 6 },
    ];
  }
  return [
    { row: 3, col: 3 },
    { row: 3, col: 9 },
    { row: 6, col: 6 },
    { row: 9, col: 3 },
    { row: 9, col: 9 },
  ];
}

export const GoBoard: React.FC<GoBoardProps> = ({
  state,
  showLiberties = false,
  showTerritory = false,
  guidePoints = [],
  forbiddenPoints = [],
  coachPoint = null,
  onPointClick,
  disabled = false,
}) => {
  const { size, board, lastMove, koPoint, finished } = state;
  const pad = size === 9 ? 64 : 52;
  const step = size === 9 ? 68 : 48;
  const span = (size - 1) * step;
  const viewSize = pad * 2 + span;
  const stoneR = size === 9 ? 28 : 20.5;

  const cx = (col: number) => pad + col * step;
  const cy = (row: number) => pad + row * step;

  const groupOverlays = useMemo(
    () => (showLiberties ? getAllGroupOverlays(board) : []),
    [board, showLiberties]
  );

  const territoryMap = useMemo(() => {
    if (finished && state.score) return state.score.territoryMap;
    if (showTerritory) return scoreGoBoard(board, size).territoryMap;
    return null;
  }, [board, size, finished, state.score, showTerritory]);

  const stars = getStarPoints(size);

  return (
    <div className="relative w-full max-w-[min(640px,74vh)] aspect-square mx-auto select-none">
      {/* Japanese Kaya Wood Frame */}
      <div
        className="w-full h-full rounded-[26px] p-3 sm:p-4 flex items-center justify-center"
        style={{
          background: 'linear-gradient(145deg, #CFA053 0%, #B78539 55%, #9C6D29 100%)',
          boxShadow:
            '0 24px 48px -20px rgba(74, 48, 12, 0.4), 0 6px 16px -6px rgba(74, 48, 12, 0.24), inset 0 1px 0 rgba(255, 242, 208, 0.52)',
        }}
      >
        <div
          className="relative w-full h-full rounded-2xl overflow-hidden"
          style={{
            background:
              'repeating-linear-gradient(90deg, rgba(132,86,24,0.05) 0px, rgba(132,86,24,0.05) 3px, transparent 3px, transparent 13px), linear-gradient(150deg, #EFC87E 0%, #DFB05C 100%)',
            boxShadow: 'inset 0 0 0 1px rgba(84, 52, 12, 0.25)',
          }}
        >
          <svg
            viewBox={`0 0 ${viewSize} ${viewSize}`}
            className="w-full h-full block"
            role="img"
            aria-label={`围棋 ${size}×${size} 棋盘`}
          >
            <defs>
              <radialGradient id="go-black-stone" cx="35%" cy="28%" r="70%">
                <stop offset="0%" stopColor="#585450" />
                <stop offset="40%" stopColor="#22201F" />
                <stop offset="100%" stopColor="#0C0B0A" />
              </radialGradient>
              <radialGradient id="go-white-stone" cx="34%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="60%" stopColor="#F7F3EA" />
                <stop offset="100%" stopColor="#D7CEBC" />
              </radialGradient>
              <filter id="go-stone-shadow" x="-25%" y="-25%" width="160%" height="160%">
                <feDropShadow dx="1.8" dy="3.5" stdDeviation="2.5" floodColor="#3A2306" floodOpacity="0.36" />
              </filter>
            </defs>

            {/* Grid Lines */}
            <g stroke="#4E3412" strokeWidth={size === 9 ? '1.6' : '1.3'} opacity="0.78">
              {Array.from({ length: size }).map((_, i) => (
                <React.Fragment key={i}>
                  <line x1={cx(0)} y1={cy(i)} x2={cx(size - 1)} y2={cy(i)} />
                  <line x1={cx(i)} y1={cy(0)} x2={cx(i)} y2={cy(size - 1)} />
                </React.Fragment>
              ))}
            </g>

            {/* Coordinates */}
            <g fill="#5D3E16" fontSize={size === 9 ? '14' : '12'} fontWeight="600" opacity="0.65">
              {Array.from({ length: size }).map((_, i) => (
                <React.Fragment key={`coord-${i}`}>
                  <text x={cx(i)} y={pad - (size === 9 ? 38 : 29)} textAnchor="middle">
                    {LETTERS[i]}
                  </text>
                  <text x={pad - (size === 9 ? 38 : 30)} y={cy(i) + 5} textAnchor="middle">
                    {size - i}
                  </text>
                </React.Fragment>
              ))}
            </g>

            {/* Star Points */}
            {stars.map((s) => (
              <circle
                key={`st-${s.row}-${s.col}`}
                cx={cx(s.col)}
                cy={cy(s.row)}
                r={size === 9 ? '4.8' : '3.8'}
                fill="#4E3412"
                opacity="0.85"
              />
            ))}

            {/* Visual Territory Ownership Markers */}
            {territoryMap &&
              territoryMap.map((rowArr, r) =>
                rowArr.map((owner, c) => {
                  if (!owner || board[r][c] !== null) return null;
                  const sq = size === 9 ? 16 : 12;
                  return (
                    <rect
                      key={`ter-${r}-${c}`}
                      x={cx(c) - sq / 2}
                      y={cy(r) - sq / 2}
                      width={sq}
                      height={sq}
                      rx="3"
                      fill={owner === 'b' ? 'rgba(24, 22, 20, 0.72)' : 'rgba(255, 253, 248, 0.88)'}
                      stroke={owner === 'b' ? 'rgba(255,255,255,0.28)' : 'rgba(92,70,38,0.35)'}
                      strokeWidth="1.2"
                      pointerEvents="none"
                    />
                  );
                })
              )}

            {/* Ko Marker */}
            {koPoint && (
              <rect
                x={cx(koPoint.col) - 10}
                y={cy(koPoint.row) - 10}
                width="20"
                height="20"
                rx="3"
                fill="rgba(198, 56, 43, 0.14)"
                stroke="#C6382B"
                strokeWidth="2.5"
                pointerEvents="none"
              />
            )}

            {/* Forbidden / Lesson X Marks */}
            {forbiddenPoints.map((pt) =>
              board[pt.row][pt.col] === null ? (
                <g key={`fb-${pt.row}-${pt.col}`} pointerEvents="none">
                  <circle cx={cx(pt.col)} cy={cy(pt.row)} r="16" fill="rgba(198, 56, 43, 0.14)" />
                  <line
                    x1={cx(pt.col) - 8}
                    y1={cy(pt.row) - 8}
                    x2={cx(pt.col) + 8}
                    y2={cy(pt.row) + 8}
                    stroke="#B83227"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <line
                    x1={cx(pt.col) + 8}
                    y1={cy(pt.row) - 8}
                    x2={cx(pt.col) - 8}
                    y2={cy(pt.row) + 8}
                    stroke="#B83227"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </g>
              ) : null
            )}

            {/* Lesson Guide Target Dots */}
            {guidePoints.map((pt) =>
              board[pt.row][pt.col] === null ? (
                <g key={`gd-${pt.row}-${pt.col}`} pointerEvents="none">
                  <circle
                    cx={cx(pt.col)}
                    cy={cy(pt.row)}
                    r={size === 9 ? '16' : '13'}
                    fill="rgba(46, 107, 73, 0.22)"
                    stroke="#2E6B49"
                    strokeWidth="2.6"
                  />
                  <circle cx={cx(pt.col)} cy={cy(pt.row)} r="5.5" fill="#2E6B49" />
                </g>
              ) : null
            )}

            {/* Coach Recommended Point */}
            {coachPoint && board[coachPoint.row][coachPoint.col] === null && (
              <g pointerEvents="none">
                <circle
                  cx={cx(coachPoint.col)}
                  cy={cy(coachPoint.row)}
                  r={size === 9 ? '18' : '14'}
                  fill="rgba(181, 118, 36, 0.26)"
                  stroke="#B57624"
                  strokeWidth="3"
                />
                <circle cx={cx(coachPoint.col)} cy={cy(coachPoint.row)} r="5.5" fill="#B57624" />
              </g>
            )}

            {/* Stones */}
            {board.map((rowArr, r) =>
              rowArr.map((stone, c) => {
                if (!stone) return null;
                const x = cx(c);
                const y = cy(r);
                const isLast = sameGoPoint(lastMove, { row: r, col: c });

                return (
                  <g key={`st-${r}-${c}`} filter="url(#go-stone-shadow)">
                    <circle
                      cx={x}
                      cy={y}
                      r={stoneR}
                      fill={stone === 'b' ? 'url(#go-black-stone)' : 'url(#go-white-stone)'}
                      stroke={stone === 'b' ? '#080807' : '#C3B69E'}
                      strokeWidth="1.1"
                    />
                    {isLast && (
                      <circle
                        cx={x}
                        cy={y}
                        r={showLiberties ? stoneR * 0.72 : stoneR * 0.28}
                        fill="none"
                        stroke={stone === 'b' ? '#F0C77A' : '#B83227'}
                        strokeWidth={showLiberties ? '2.2' : '2.6'}
                        opacity={showLiberties ? '0.88' : '1'}
                      />
                    )}
                  </g>
                );
              })
            )}

            {/* Coach Liberty Overlays (Numbers & Atari Warning Ring) */}
            {showLiberties &&
              groupOverlays.map((grp, idx) => {
                const isAtari = grp.liberties === 1;
                return (
                  <g key={`lib-${idx}`} pointerEvents="none">
                    {isAtari &&
                      grp.stones.map((s) => (
                        <circle
                          key={`at-${s.row}-${s.col}`}
                          cx={cx(s.col)}
                          cy={cy(s.row)}
                          r={stoneR + 2}
                          fill="none"
                          stroke="#C6382B"
                          strokeWidth="2.8"
                          strokeDasharray="5 3"
                        />
                      ))}
                    <text
                      x={cx(grp.anchor.col)}
                      y={cy(grp.anchor.row) + (size === 9 ? 5.5 : 4)}
                      textAnchor="middle"
                      fontSize={size === 9 ? '15' : '12'}
                      fontWeight="700"
                      fill={
                        isAtari
                          ? grp.color === 'b'
                            ? '#FF9288'
                            : '#C6382B'
                          : grp.color === 'b'
                            ? 'rgba(255,249,235,0.85)'
                            : 'rgba(42,35,24,0.75)'
                      }
                    >
                      {grp.liberties}
                    </text>
                  </g>
                );
              })}

            {/* Interactive Hit Targets */}
            {!disabled &&
              board.map((rowArr, r) =>
                rowArr.map((stone, c) => {
                  if (stone !== null) return null;
                  return (
                    <circle
                      key={`hit-${r}-${c}`}
                      cx={cx(c)}
                      cy={cy(r)}
                      r={stoneR * 0.92}
                      fill="transparent"
                      className="cursor-pointer hover:fill-[#2E6B49]/15 transition-colors"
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
