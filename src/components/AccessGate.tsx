import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, KeyRound, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { GAMES_META } from '../types/studio';
import { BoardPreview } from './BoardPreviews';
import { persistAccessUnlock, verifyAccessCode } from '../auth/accessGate';
import { soundEngine } from '../audio/soundEngine';

interface AccessGateProps {
  onUnlocked: () => void;
}

export const AccessGate: React.FC<AccessGateProps> = ({ onUnlocked }) => {
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyAccessCode(code)) {
      persistAccessUnlock();
      soundEngine.play('success');
      setError('');
      onUnlocked();
    } else {
      soundEngine.play('gentleError');
      setError('通行口令不正确，请核对小红书订单/私信中的 6 位口令后再试。');
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between px-5 sm:px-8 py-8">
      {/* Minimal Studio Top Mark */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl bg-[#1D1D1F] text-[#F6F4EF] flex items-center justify-center font-serif-sc text-base font-semibold shadow-sm">
            弈
          </div>
          <div>
            <span className="text-base font-semibold tracking-tight text-[#1D1D1F]">
              四弈 · 少年棋馆
            </span>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full glass-pill text-[#5C5852]">
          <Lock className="w-3.5 h-3.5 text-[#8B5E3C]" />
          会员专属入口
        </span>
      </header>

      {/* Center Split Showcase + Frosted Passcode Card */}
      <main className="w-full max-w-5xl mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Refined Product Value Preview */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-[#8B5E3C]/10 text-[#8B5E3C]">
              <Sparkles className="w-3.5 h-3.5" />
              国际象棋 · 中国象棋 · 五子棋 · 围棋
            </span>
            <h1 className="mt-4 text-3xl sm:text-4xl font-semibold tracking-tight text-[#1D1D1F] leading-tight">
              每门棋 30 分钟，<br />让孩子真正玩懂四大名棋。
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#5C5852] leading-relaxed">
              43 个「做中学」互动微关卡 + 新手/进阶双档本地 AI + 同屏双人对战，零广告、打开浏览器直接玩。
            </p>
          </div>

          {/* 2x2 Miniature Tactile Board Previews */}
          <div className="grid grid-cols-2 gap-3">
            {GAMES_META.map((g) => (
              <div
                key={g.id}
                className="rounded-2xl p-2.5 glass-panel flex flex-col gap-2"
              >
                <div className="scale-[0.98] origin-center pointer-events-none">
                  <BoardPreview gameId={g.id} />
                </div>
                <div className="px-1 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1D1D1F]">{g.name}</span>
                  <span className="text-[11px] text-[#78736B]">30 分钟</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Frosted Unlock Form */}
        <div className="lg:col-span-6">
          <div className="glass-panel rounded-[32px] p-7 sm:p-9 max-w-md mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-[#8B5E3C]/12 text-[#8B5E3C] flex items-center justify-center mb-5">
              <KeyRound className="w-6 h-6" />
            </div>

            <h2 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
              输入通行口令进入棋馆
            </h2>
            <p className="mt-2 text-sm text-[#6E6A63] leading-relaxed">
              验证一次后，当前设备将自动记住通行状态，以后打开免重复输入。
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="access-code-input"
                  className="block text-xs font-medium text-[#5C5852] mb-2"
                >
                  专属通行口令
                </label>
                <div className="relative">
                  <input
                    id="access-code-input"
                    type={showCode ? 'text' : 'password'}
                    inputMode="text"
                    autoComplete="off"
                    autoFocus
                    value={code}
                    onChange={(e) => {
                      setCode(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="请输入 6 位通行口令"
                    className="w-full h-13 pl-4 pr-12 rounded-2xl bg-white/85 border border-[#1D1D1F]/14 text-base tracking-[0.2em] font-semibold text-[#1D1D1F] placeholder:tracking-normal placeholder:font-normal placeholder:text-[#9E988E] focus:outline-none focus:ring-2 focus:ring-[#8B5E3C]/40 focus:border-[#8B5E3C] transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCode((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[#78736B] hover:bg-[#1D1D1F]/6 transition cursor-pointer"
                    aria-label={showCode ? '隐藏口令' : '显示口令'}
                  >
                    {showCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-2xl bg-red-50/90 border border-red-700/15 px-3.5 py-2.5 text-xs text-red-800 leading-relaxed"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full h-12 rounded-full bg-[#1D1D1F] hover:bg-[#323236] text-[#FFFDF9] text-sm font-medium inline-flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
              >
                <span>立即解锁四门棋类课程</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-[#1D1D1F]/8 space-y-2.5 text-xs text-[#6E6A63]">
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#2E6B49] shrink-0 mt-0.5" />
                <span>一次解锁全部 4 门棋（共 43 关 + 完整实战 AI + 双人同屏），离线进度自动留存。</span>
              </div>
              <p className="text-[11px] text-[#8E8880] pl-6">
                还没有口令？请在小红书店铺下单（仅 ¥1.99）后查看自动发货消息获取专属口令。
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-5xl mx-auto text-center text-xs text-[#8E8880]">
        四弈 · 少年棋馆 · 温润手作交互式棋类启蒙
      </footer>
    </div>
  );
};
