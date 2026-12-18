import React from 'react';
import { Award, Clock, Play, Swords, Volume2, VolumeX, Sparkles } from 'lucide-react';
import { GameId, GAMES_META } from '../types/studio';
import { StudioProgress } from '../state/progressStore';
import { BoardPreview } from './BoardPreviews';

interface HomeGalleryProps {
  progress: StudioProgress;
  totalStepsByGame: Record<GameId, number>;
  onEnterGame: (gameId: GameId, mode: 'learn' | 'play') => void;
  onToggleMute: () => void;
}

const ProgressRing: React.FC<{ percent: number; color: string }> = ({ percent, color }) => {
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, percent)) / 100) * circumference;

  return (
    <div className="relative w-10 h-10 flex items-center justify-center">
      <svg className="w-10 h-10 -rotate-90" viewBox="0 0 40 40">
        <circle
          cx="20"
          cy="20"
          r={radius}
          fill="none"
          stroke="rgba(29,29,31,0.09)"
          strokeWidth="3"
        />
        <circle
          cx="20"
          cy="20"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <span className="absolute text-[10px] font-semibold text-[#1D1D1F]">
        {Math.round(percent)}%
      </span>
    </div>
  );
};

export const HomeGallery: React.FC<HomeGalleryProps> = ({
  progress,
  totalStepsByGame,
  onEnterGame,
  onToggleMute,
}) => {
  const getPercent = (id: GameId) => {
    const g = progress.games[id];
    const total = (totalStepsByGame[id] ?? 1) + 1; // interactive lesson steps + match
    const done = g.completedStepIds.length + (g.matchCompleted ? 1 : 0);
    return Math.min(100, (done / total) * 100);
  };

  const earnedCount = GAMES_META.filter((g) => getPercent(g.id) >= 100).length;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Minimal Studio Header */}
      <header className="w-full max-w-6xl mx-auto px-6 sm:px-10 pt-8 pb-4 flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-[#1D1D1F] text-[#F6F4EF] flex items-center justify-center shadow-sm font-serif-sc text-lg font-semibold">
            弈
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-[#1D1D1F]">
                四弈 · 少年棋馆
              </h1>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#2E6B49]/10 text-[#2E6B49]">
                四棋完整版
              </span>
            </div>
            <p className="text-xs text-[#6E6A63]">
              每门棋 30 分钟，动手掌握全部正规玩法与实战
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* 4 Minimal Badges Status */}
          <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-full glass-pill text-xs text-[#4A4640]">
            <Award className="w-4 h-4 text-[#8B5E3C]" />
            <span>棋道徽章</span>
            <span className="font-semibold text-[#1D1D1F]">{earnedCount} / 4</span>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            className="w-9 h-9 rounded-full glass-pill flex items-center justify-center text-[#3A3732] hover:bg-white transition cursor-pointer"
            title={progress.muted ? '开启拟真音效' : '静音'}
            aria-label={progress.muted ? '开启拟真音效' : '静音'}
          >
            {progress.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Centered Gallery */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-6 sm:px-10 py-6 flex flex-col justify-center">
        <div className="mb-8 max-w-3xl">
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#1D1D1F] leading-tight">
            挑一盘棋，用半小时真正学会它。
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#6E6A63] leading-relaxed">
            没有枯燥说明书，每条规则都在棋盘上亲手走一遍。学完即刻开启新手 AI 陪练或同屏双人对局。
          </p>
        </div>

        {/* 2x2 Tactile Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {GAMES_META.map((game) => {
            const percent = getPercent(game.id);
            const hasStarted = percent > 0;
            const isMastered = percent >= 100;

            return (
              <div
                key={game.id}
                className={`group rounded-3xl p-5 sm:p-6 glass-panel transition-all duration-300 flex flex-col justify-between ${
                  game.available
                    ? 'hover:-translate-y-0.5 hover:shadow-[0_22px_50px_-20px_rgba(45,34,22,0.18)]'
                    : 'opacity-78'
                }`}
              >
                <div>
                  <BoardPreview gameId={game.id} />

                  <div className="mt-5 flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-semibold text-[#1D1D1F] tracking-tight">
                          {game.name}
                        </h3>
                        <span className="text-xs font-medium text-[#8B857C]">
                          {game.englishName}
                        </span>
                        {isMastered && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-700/10 text-emerald-800">
                            <Sparkles className="w-3 h-3" />
                            {game.badgeTitle}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm text-[#5C5852] leading-relaxed">
                        {game.subtitle}
                      </p>
                    </div>

                    {game.available ? (
                      <ProgressRing percent={percent} color={game.accentColor} />
                    ) : (
                      <span className="shrink-0 text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#1D1D1F]/5 text-[#6E6A63]">
                        阶段二上线
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#1D1D1F]/7 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-xs text-[#78736B]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      约 {game.minutes} 分钟
                    </span>
                    <span>·</span>
                    <span>{game.materialLabel}</span>
                  </div>

                  {game.available ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEnterGame(game.id, 'play')}
                        className="px-3.5 py-2 rounded-full text-xs font-medium text-[#3A3732] bg-[#1D1D1F]/5 hover:bg-[#1D1D1F]/10 transition inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Swords className="w-3.5 h-3.5" />
                        实战场
                      </button>
                      <button
                        type="button"
                        onClick={() => onEnterGame(game.id, 'learn')}
                        className="px-4 py-2 rounded-full text-xs font-medium text-[#FFFDF9] bg-[#1D1D1F] hover:bg-[#333336] transition inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        {hasStarted ? '继续学习' : '开始学习'}
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-[#8E8880]">确认样板后即刻开放</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-6 sm:px-10 py-5 text-center sm:text-left text-xs text-[#8E8880]">
        温润手作棋馆 · 离线本地运行，学习进度自动保存于当前浏览器
      </footer>
    </div>
  );
};
