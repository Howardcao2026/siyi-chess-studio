import React from 'react';
import { GameId } from '../types/studio';
import { ChessPieceSvg } from '../games/chess/pieces';

export const BoardPreview: React.FC<{ gameId: GameId }> = ({ gameId }) => {
  if (gameId === 'chess') {
    return (
      <div className="relative w-full h-36 rounded-2xl overflow-hidden wood-frame-walnut p-2 flex items-center justify-center">
        <div className="w-full h-full rounded-lg overflow-hidden grid grid-cols-4 grid-rows-3 border border-amber-950/30">
          {Array.from({ length: 12 }).map((_, i) => {
            const r = Math.floor(i / 4);
            const c = i % 4;
            const light = (r + c) % 2 === 0;
            return (
              <div
                key={i}
                className={`relative flex items-center justify-center ${
                  light ? 'square-wood-light' : 'square-wood-dark'
                }`}
              >
                {r === 0 && c === 2 && (
                  <div className="w-9 h-9">
                    <ChessPieceSvg color="b" type="k" />
                  </div>
                )}
                {r === 1 && c === 1 && (
                  <div className="w-9 h-9">
                    <ChessPieceSvg color="w" type="n" />
                  </div>
                )}
                {r === 2 && c === 2 && (
                  <div className="w-9 h-9">
                    <ChessPieceSvg color="w" type="q" />
                  </div>
                )}
                {r === 1 && c === 2 && (
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-900/35" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (gameId === 'xiangqi') {
    return (
      <div
        className="relative w-full h-36 rounded-2xl overflow-hidden p-3 flex items-center justify-center shadow-inner"
        style={{
          background: 'linear-gradient(145deg, #EAD1A8 0%, #DFC08F 100%)',
          boxShadow: 'inset 0 0 0 1px rgba(92,58,28,0.18)',
        }}
      >
        <svg viewBox="0 0 240 120" className="w-full h-full">
          <g stroke="#7A5230" strokeWidth="1.2" opacity="0.65">
            <line x1="20" y1="22" x2="220" y2="22" />
            <line x1="20" y1="60" x2="220" y2="60" />
            <line x1="20" y1="98" x2="220" y2="98" />
            <line x1="40" y1="10" x2="40" y2="110" />
            <line x1="100" y1="10" x2="100" y2="110" />
            <line x1="140" y1="10" x2="140" y2="110" />
            <line x1="200" y1="10" x2="200" y2="110" />
          </g>
          <text
            x="70"
            y="65"
            textAnchor="middle"
            className="font-serif-sc"
            fontSize="13"
            fill="#6E4A2C"
            opacity="0.7"
          >
            楚 河
          </text>
          <text
            x="170"
            y="65"
            textAnchor="middle"
            className="font-serif-sc"
            fontSize="13"
            fill="#6E4A2C"
            opacity="0.7"
          >
            漢 界
          </text>
          {/* Red Knight */}
          <g transform="translate(100, 96)">
            <circle r="16" fill="#FAF0DC" stroke="#8C5E36" strokeWidth="1.6" />
            <circle r="13" fill="none" stroke="#B83227" strokeWidth="1" opacity="0.75" />
            <text
              y="5"
              textAnchor="middle"
              className="font-serif-sc"
              fontSize="14"
              fontWeight="700"
              fill="#B83227"
            >
              馬
            </text>
          </g>
          {/* Black Cannon */}
          <g transform="translate(140, 24)">
            <circle r="16" fill="#FAF0DC" stroke="#8C5E36" strokeWidth="1.6" />
            <circle r="13" fill="none" stroke="#22201E" strokeWidth="1" opacity="0.7" />
            <text
              y="5"
              textAnchor="middle"
              className="font-serif-sc"
              fontSize="14"
              fontWeight="700"
              fill="#22201E"
            >
              炮
            </text>
          </g>
        </svg>
      </div>
    );
  }

  if (gameId === 'gomoku') {
    return (
      <div
        className="relative w-full h-36 rounded-2xl overflow-hidden p-3 flex items-center justify-center"
        style={{
          background: 'linear-gradient(145deg, #E8CFA4 0%, #D9BA86 100%)',
          boxShadow: 'inset 0 0 0 1px rgba(80,55,25,0.18)',
        }}
      >
        <svg viewBox="0 0 240 120" className="w-full h-full">
          <g stroke="#6E4E2E" strokeWidth="1" opacity="0.55">
            {[20, 46, 72, 98].map((y) => (
              <line key={y} x1="16" y1={y} x2="224" y2={y} />
            ))}
            {[36, 68, 100, 132, 164, 196].map((x) => (
              <line key={x} x1={x} y1="10" x2={x} y2="110" />
            ))}
          </g>
          {/* Winning line preview */}
          <line
            x1="68"
            y1="98"
            x2="164"
            y2="20"
            stroke="#3B7A57"
            strokeWidth="2.5"
            strokeDasharray="4 4"
            opacity="0.7"
          />
          {[
            { cx: 68, cy: 98, dark: true },
            { cx: 100, cy: 72, dark: true },
            { cx: 132, cy: 46, dark: true },
            { cx: 164, cy: 20, dark: true },
            { cx: 100, cy: 46, dark: false },
            { cx: 132, cy: 72, dark: false },
          ].map((s, idx) => (
            <circle
              key={idx}
              cx={s.cx}
              cy={s.cy}
              r="10.5"
              fill={s.dark ? '#1E1D1C' : '#FAF7F2'}
              stroke={s.dark ? '#000' : '#C5BBA9'}
              strokeWidth="1"
            />
          ))}
        </svg>
      </div>
    );
  }

  // Go
  return (
    <div
      className="relative w-full h-36 rounded-2xl overflow-hidden p-3 flex items-center justify-center"
      style={{
        background: 'linear-gradient(145deg, #E8C078 0%, #D9AB5C 100%)',
        boxShadow: 'inset 0 0 0 1px rgba(96,64,20,0.2)',
      }}
    >
      <svg viewBox="0 0 240 120" className="w-full h-full">
        <g stroke="#543814" strokeWidth="1.05" opacity="0.62">
          {[20, 48, 76, 104].map((y) => (
            <line key={y} x1="20" y1={y} x2="220" y2={y} />
          ))}
          {[42, 74, 106, 138, 170, 202].map((x) => (
            <line key={x} x1={x} y1="8" x2={x} y2="112" />
          ))}
        </g>
        <circle cx="106" cy="48" r="2.6" fill="#543814" />
        {[
          { cx: 106, cy: 48, dark: true },
          { cx: 138, cy: 48, dark: true },
          { cx: 106, cy: 76, dark: true },
          { cx: 138, cy: 76, dark: false },
          { cx: 170, cy: 76, dark: false },
        ].map((s, idx) => (
          <circle
            key={idx}
            cx={s.cx}
            cy={s.cy}
            r="11.5"
            fill={s.dark ? '#1C1B1A' : '#FCFBF8'}
            stroke={s.dark ? '#0B0A09' : '#CBC2B2'}
            strokeWidth="1"
          />
        ))}
        {/* Liberty dots */}
        <circle cx="138" cy="20" r="3" fill="#3B7A57" opacity="0.85" />
        <circle cx="170" cy="48" r="3" fill="#3B7A57" opacity="0.85" />
      </svg>
    </div>
  );
};
