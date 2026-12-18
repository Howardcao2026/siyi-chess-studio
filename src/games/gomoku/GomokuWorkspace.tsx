import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronDown,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Swords,
  Undo2,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  createInitialGomokuState,
  formatPointLabel,
  GomokuState,
  GridPoint,
  playGomokuMove,
} from './engine';
import {
  chooseGomokuAiMove,
  getGomokuCoachHint,
  getGomokuDangerPoints,
  GomokuAiDifficulty,
  GomokuCoachHint,
} from './ai';
import {
  ALL_GOMOKU_STEPS,
  createStateForGomokuStep,
  evaluateGomokuStepMove,
  GOMOKU_MODULES,
} from './lessons';
import { GomokuBoard } from './GomokuBoard';
import { soundEngine } from '../../audio/soundEngine';

interface GomokuWorkspaceProps {
  initialMode: 'learn' | 'play';
  completedStepIds: string[];
  matchCompleted: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onCompleteStep: (stepId: string) => void;
  onCompleteMatch: () => void;
  onBackHome: () => void;
}

type MatchOpponent = 'novice' | 'standard' | 'local2p';

export const GomokuWorkspace: React.FC<GomokuWorkspaceProps> = ({
  initialMode,
  completedStepIds,
  matchCompleted,
  muted,
  onToggleMute,
  onCompleteStep,
  onCompleteMatch,
  onBackHome,
}) => {
  const [mode, setMode] = useState<'learn' | 'play'>(initialMode);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const initialStepIndex = useMemo(() => {
    const idx = ALL_GOMOKU_STEPS.findIndex((s) => !completedStepIds.includes(s.id));
    return idx === -1 ? 0 : idx;
  }, []);

  const [stepIdx, setStepIdx] = useState(initialStepIndex);
  const currentStep = ALL_GOMOKU_STEPS[stepIdx];

  const [lessonState, setLessonState] = useState<GomokuState>(() =>
    createStateForGomokuStep(currentStep)
  );
  const [lessonPassed, setLessonPassed] = useState(false);
  const [lessonFeedback, setLessonFeedback] = useState<{
    tone: 'idle' | 'success' | 'retry' | 'hint';
    text: string;
  }>({ tone: 'idle', text: '' });

  // Match Arena state
  const [opponent, setOpponent] = useState<MatchOpponent>('novice');
  const [renjuForbidden, setRenjuForbidden] = useState(false);
  const [coachEnabled, setCoachEnabled] = useState(true);
  const [matchHistory, setMatchHistory] = useState<GomokuState[]>([
    createInitialGomokuState(false),
  ]);
  const [matchLog, setMatchLog] = useState<string[]>([]);
  const [matchNotice, setMatchNotice] = useState<string>('');
  const [aiThinking, setAiThinking] = useState(false);
  const [coachHint, setCoachHint] = useState<GomokuCoachHint | null>(null);

  const matchState = matchHistory[matchHistory.length - 1];

  useEffect(() => {
    const st = ALL_GOMOKU_STEPS[stepIdx];
    setLessonState(createStateForGomokuStep(st));
    setLessonPassed(false);
    setLessonFeedback({ tone: 'idle', text: '' });
  }, [stepIdx]);

  // AI move when white's turn in match mode
  useEffect(() => {
    if (
      mode !== 'play' ||
      opponent === 'local2p' ||
      matchState.winner !== null ||
      matchState.turn !== 'w'
    ) {
      return;
    }

    setAiThinking(true);
    const timer = window.setTimeout(() => {
      const diff: GomokuAiDifficulty = opponent === 'standard' ? 'standard' : 'novice';
      const pt = chooseGomokuAiMove(matchState, diff);
      if (pt) {
        const res = playGomokuMove(matchState, pt);
        if (res.ok) {
          soundEngine.play(res.next.winner ? 'success' : 'stone');
          setMatchHistory((prev) => [...prev, res.next]);
          setMatchLog((prev) => [...prev, `白：${formatPointLabel(pt)}`]);
          setCoachHint(null);
        }
      }
      setAiThinking(false);
    }, 320);

    return () => window.clearTimeout(timer);
  }, [mode, opponent, matchState]);

  useEffect(() => {
    if (mode === 'play' && matchState.winner !== null && !matchCompleted) {
      onCompleteMatch();
      soundEngine.play('badge');
    }
  }, [mode, matchState.winner, matchCompleted, onCompleteMatch]);

  const handleLessonClick = (pt: GridPoint) => {
    if (lessonPassed) return;
    const res = evaluateGomokuStepMove(currentStep, lessonState, pt);
    if (res.status === 'complete') {
      soundEngine.play('success');
      setLessonState(res.nextState);
      setLessonPassed(true);
      setLessonFeedback({ tone: 'success', text: res.feedback });
      onCompleteStep(currentStep.id);
    } else {
      soundEngine.play('gentleError');
      setLessonFeedback({ tone: 'retry', text: res.feedback });
    }
  };

  const handleMatchClick = (pt: GridPoint) => {
    if (matchState.winner || aiThinking) return;
    if (opponent !== 'local2p' && matchState.turn === 'w') return;

    const res = playGomokuMove(matchState, pt);
    if (!res.ok) {
      if (res.reason === 'overline' || res.reason === 'double-four' || res.reason === 'double-three') {
        soundEngine.play('gentleError');
        const map = {
          overline: '触发了黑棋「长连禁手」（超过五子），请换一个落点！',
          'double-four': '触发了黑棋「四四禁手」，请换一个落点！',
          'double-three': '触发了黑棋「三三禁手」，请换一个落点！',
        };
        setMatchNotice(map[res.reason]);
      }
      return;
    }

    setMatchNotice('');
    soundEngine.play(res.next.winner ? 'success' : 'stone');
    const side = matchState.turn === 'b' ? '黑' : '白';
    setMatchHistory((prev) => [...prev, res.next]);
    setMatchLog((prev) => [...prev, `${side}：${formatPointLabel(pt)}`]);
    setCoachHint(null);
  };

  const handleRestartMatch = (newOpp?: MatchOpponent, newForbidden?: boolean) => {
    const opp = newOpp ?? opponent;
    const forb = newForbidden ?? renjuForbidden;
    setOpponent(opp);
    setRenjuForbidden(forb);
    setMatchHistory([createInitialGomokuState(forb)]);
    setMatchLog([]);
    setMatchNotice('');
    setCoachHint(null);
    setAiThinking(false);
  };

  const handleUndo = () => {
    if (aiThinking || matchHistory.length <= 1) return;
    const back = opponent !== 'local2p' && matchHistory.length >= 3 && matchState.turn === 'b' ? 2 : 1;
    setMatchHistory((prev) => prev.slice(0, Math.max(1, prev.length - back)));
    setMatchLog((prev) => prev.slice(0, Math.max(0, prev.length - back)));
    setCoachHint(null);
    setMatchNotice('');
  };

  const dangerPoints = useMemo(() => {
    if (!coachEnabled || matchState.winner) return [];
    return getGomokuDangerPoints(matchState);
  }, [coachEnabled, matchState]);

  const currentModule = GOMOKU_MODULES[currentStep.moduleIndex];
  const learnedMinutes = Math.round(
    ((completedStepIds.length + (matchCompleted ? 1 : 0)) / (ALL_GOMOKU_STEPS.length + 1)) * 30
  );
  const isAllDone = completedStepIds.length >= ALL_GOMOKU_STEPS.length;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 h-14 px-4 sm:px-8 border-b border-[#1D1D1F]/8 bg-[#F6F4EF]/85 backdrop-blur-xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-[#3A3732] hover:bg-[#1D1D1F]/6 transition cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">棋馆首页</span>
          </button>
          <span className="h-4 w-px bg-[#1D1D1F]/12 hidden sm:block" />

          <div className="relative">
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-[#1D1D1F] hover:bg-[#1D1D1F]/6 transition cursor-pointer max-w-[220px] sm:max-w-none truncate"
            >
              <span className="truncate">
                五子棋 · {mode === 'learn' ? currentModule.title : '第 6 节 · 毕业实战场'}
              </span>
              <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${drawerOpen ? 'rotate-180' : ''}`} />
            </button>

            {drawerOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setDrawerOpen(false)} />
                <div className="absolute left-0 mt-2 w-80 sm:w-96 rounded-3xl overflow-hidden bg-[#FAF8F4]/97 backdrop-blur-2xl border border-[#1D1D1F]/12 z-40 shadow-[0_24px_60px_-16px_rgba(29,29,31,0.24)]">
                  <div className="max-h-[75vh] overflow-y-auto p-4">
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#1D1D1F]/8">
                      <div>
                        <p className="text-sm font-semibold text-[#1D1D1F]">五子棋 30 分钟目录</p>
                        <p className="text-xs text-[#6E6A63]">
                          已完成 {completedStepIds.length}/{ALL_GOMOKU_STEPS.length} 关 · 支持随时跳关
                        </p>
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#4A5D4E]/12 text-[#3B4F3F]">
                        {learnedMinutes} / 30 分
                      </span>
                    </div>

                    <div className="space-y-3">
                      {GOMOKU_MODULES.map((mod) => (
                        <div key={mod.index} className="space-y-1">
                          <div className="flex items-center justify-between px-2 text-xs font-semibold text-[#5C5852]">
                            <span>{mod.title}</span>
                            <span className="font-normal text-[#8E8880]">{mod.minutes} 分钟</span>
                          </div>
                          {mod.steps.map((st) => {
                            const gIdx = ALL_GOMOKU_STEPS.findIndex((x) => x.id === st.id);
                            const done = completedStepIds.includes(st.id);
                            const active = mode === 'learn' && gIdx === stepIdx;
                            return (
                              <button
                                key={st.id}
                                type="button"
                                onClick={() => {
                                  setMode('learn');
                                  setStepIdx(gIdx);
                                  setDrawerOpen(false);
                                }}
                                className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                                  active
                                    ? 'bg-[#1D1D1F] text-[#FFFDF9]'
                                    : 'hover:bg-[#1D1D1F]/5 text-[#2D2B28]'
                                }`}
                              >
                                <span className="truncate">{st.title}</span>
                                {done && (
                                  <CheckCircle2
                                    className={`w-3.5 h-3.5 shrink-0 ${
                                      active ? 'text-emerald-300' : 'text-emerald-700'
                                    }`}
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      ))}

                      <div className="pt-2 border-t border-[#1D1D1F]/8">
                        <button
                          type="button"
                          onClick={() => {
                            setMode('play');
                            setDrawerOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium flex items-center justify-between transition cursor-pointer ${
                            mode === 'play'
                              ? 'bg-[#4A5D4E] text-white'
                              : 'bg-[#4A5D4E]/10 text-[#3B4F3F] hover:bg-[#4A5D4E]/16'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Swords className="w-3.5 h-3.5" />
                            第 6 节 · 毕业实战场（15×15）
                          </span>
                          {matchCompleted && <Award className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="p-1 rounded-full bg-[#1D1D1F]/6 flex items-center text-xs font-medium">
            <button
              type="button"
              onClick={() => setMode('learn')}
              className={`px-3 py-1 rounded-full transition inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'learn' ? 'bg-white text-[#1D1D1F] shadow-xs' : 'text-[#6E6A63]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              教学
            </button>
            <button
              type="button"
              onClick={() => setMode('play')}
              className={`px-3 py-1 rounded-full transition inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'play' ? 'bg-white text-[#1D1D1F] shadow-xs' : 'text-[#6E6A63]'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              实战
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-[#3A3732] hover:bg-white transition cursor-pointer"
            aria-label={muted ? '开启落子音效' : '静音'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 py-5 sm:py-7 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        <div className="lg:col-span-7 flex flex-col items-center justify-center">
          {mode === 'learn' ? (
            <GomokuBoard
              state={lessonState}
              guidePoints={lessonPassed ? [] : currentStep.guidePoints}
              dangerPoints={lessonPassed ? [] : currentStep.dangerPoints}
              forbiddenPoints={lessonPassed ? [] : currentStep.forbiddenPreviewPoints}
              onIntersectionClick={handleLessonClick}
              disabled={lessonPassed}
            />
          ) : (
            <GomokuBoard
              state={matchState}
              dangerPoints={dangerPoints}
              coachPoint={coachHint?.point ?? null}
              onIntersectionClick={handleMatchClick}
              disabled={matchState.winner !== null || aiThinking}
            />
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col">
          {mode === 'learn' ? (
            <div className="glass-panel rounded-3xl p-6 sm:p-7 flex flex-col justify-between min-h-[420px]">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-[#3B4F3F] bg-[#4A5D4E]/12 px-2.5 py-1 rounded-full">
                    第 {stepIdx + 1} / {ALL_GOMOKU_STEPS.length} 关
                  </span>
                  <div className="flex items-center gap-1.5">
                    {ALL_GOMOKU_STEPS.map((st, idx) => {
                      const done = completedStepIds.includes(st.id);
                      const isCur = idx === stepIdx;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setStepIdx(idx)}
                          title={st.title}
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                            isCur
                              ? 'w-5 bg-[#1D1D1F]'
                              : done
                                ? 'w-2 bg-emerald-600/80'
                                : 'w-1.5 bg-[#1D1D1F]/15 hover:bg-[#1D1D1F]/30'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                <h2 className="mt-5 text-xl sm:text-2xl font-semibold tracking-tight text-[#1D1D1F]">
                  {currentStep.title}
                </h2>
                <p className="mt-3 text-sm sm:text-[15px] text-[#4E4A44] leading-relaxed">
                  {currentStep.concept}
                </p>

                <div className="mt-5 rounded-2xl bg-[#EFECE6]/85 border border-[#1D1D1F]/6 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#3B4F3F]">
                    动手任务
                  </p>
                  <p className="mt-1.5 text-sm font-medium text-[#1D1D1F] leading-relaxed">
                    {currentStep.task}
                  </p>
                </div>

                {lessonFeedback.tone !== 'idle' && (
                  <div
                    className={`mt-4 rounded-2xl p-4 text-sm leading-relaxed border ${
                      lessonFeedback.tone === 'success'
                        ? 'bg-emerald-50/90 border-emerald-700/15 text-emerald-950'
                        : lessonFeedback.tone === 'retry'
                          ? 'bg-amber-50/90 border-amber-700/15 text-amber-950'
                          : 'bg-white/80 border-[#1D1D1F]/8 text-[#3A3732]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {lessonFeedback.tone === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      ) : (
                        <Lightbulb className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      )}
                      <span>{lessonFeedback.text}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-7 pt-5 border-t border-[#1D1D1F]/8 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setLessonState(createStateForGomokuStep(currentStep));
                      setLessonPassed(false);
                      setLessonFeedback({ tone: 'idle', text: '' });
                    }}
                    className="px-3.5 py-2 rounded-full text-xs font-medium text-[#4E4A44] bg-[#1D1D1F]/5 hover:bg-[#1D1D1F]/10 transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    重来
                  </button>
                  <button
                    type="button"
                    onClick={() => setLessonFeedback({ tone: 'hint', text: currentStep.hint })}
                    className="px-3.5 py-2 rounded-full text-xs font-medium text-[#3B4F3F] bg-[#4A5D4E]/12 hover:bg-[#4A5D4E]/18 transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    提示
                  </button>
                </div>

                {stepIdx < ALL_GOMOKU_STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setStepIdx((i) => Math.min(ALL_GOMOKU_STEPS.length - 1, i + 1))}
                    className={`px-4 py-2.5 rounded-full text-xs font-medium transition inline-flex items-center gap-1.5 cursor-pointer ${
                      lessonPassed
                        ? 'bg-[#1D1D1F] text-[#FFFDF9] shadow-md hover:bg-[#333336]'
                        : 'bg-[#1D1D1F]/8 text-[#3A3732] hover:bg-[#1D1D1F]/14'
                    }`}
                  >
                    {lessonPassed ? '下一关' : '跳过本关'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setMode('play')}
                    className="px-4 py-2.5 rounded-full text-xs font-medium bg-[#4A5D4E] text-white hover:bg-[#3B4C3F] shadow-md transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    进入毕业实战场
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-3xl p-6 sm:p-7 flex flex-col justify-between min-h-[440px]">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-semibold text-[#1D1D1F] tracking-tight">
                    五子棋实战场
                  </h2>
                  {isAllDone && matchCompleted && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full bg-emerald-700/10 text-emerald-800">
                      <Sparkles className="w-3 h-3" />
                      已点亮连珠徽章
                    </span>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'novice', label: '新手陪练', icon: Bot },
                      { id: 'standard', label: '进阶 AI', icon: Swords },
                      { id: 'local2p', label: '双人同屏', icon: Users },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = opponent === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleRestartMatch(item.id)}
                        className={`px-2.5 py-2.5 rounded-2xl text-xs font-medium flex flex-col items-center gap-1.5 border transition cursor-pointer ${
                          active
                            ? 'bg-[#1D1D1F] text-[#FFFDF9] border-[#1D1D1F]'
                            : 'bg-white/60 text-[#4E4A44] border-[#1D1D1F]/8 hover:bg-white'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 rounded-2xl bg-[#EFECE6]/85 border border-[#1D1D1F]/6 p-4">
                  {matchState.winner === null ? (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-3.5 h-3.5 rounded-full border ${
                            matchState.turn === 'b'
                              ? 'bg-[#1D1C1B] border-black'
                              : 'bg-[#FFFDF8] border-[#8B7D6B]'
                          }`}
                        />
                        <span className="text-sm font-semibold text-[#1D1D1F]">
                          {aiThinking
                            ? '电脑正在思考…'
                            : matchState.turn === 'b'
                              ? '轮到黑方落子（先手）'
                              : opponent === 'local2p'
                                ? '轮到白方落子'
                                : '轮到白方（AI）'}
                        </span>
                      </div>
                      {dangerPoints.length > 0 && (
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-red-600/12 text-red-700">
                          注意危局！
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm font-semibold text-emerald-900">
                      {matchState.winner === 'b'
                        ? '五子连珠！黑方获胜！'
                        : matchState.winner === 'w'
                          ? '五子连珠！白方获胜！'
                          : '棋盘已满，双方和棋！'}
                    </p>
                  )}
                </div>

                {/* Coach & Forbidden Toggles */}
                <div className="mt-3.5 space-y-2.5">
                  <div className="flex items-center justify-between rounded-2xl bg-white/70 border border-[#1D1D1F]/8 px-4 py-2.5">
                    <div>
                      <p className="text-xs font-semibold text-[#1D1D1F]">随行教练模式</p>
                      <p className="text-[11px] text-[#6E6A63]">标出对手危险点，可随时请教好点</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={coachEnabled}
                      onClick={() => {
                        setCoachEnabled((v) => !v);
                        setCoachHint(null);
                      }}
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
                        coachEnabled ? 'bg-[#2E6B49]' : 'bg-[#1D1D1F]/20'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                          coachEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between rounded-2xl bg-white/70 border border-[#1D1D1F]/8 px-4 py-2.5">
                    <div>
                      <p className="text-xs font-semibold text-[#1D1D1F]">黑棋禁手规则</p>
                      <p className="text-[11px] text-[#6E6A63]">默认自由规则，开启后限制黑棋三三/四四/长连</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={renjuForbidden}
                      onClick={() => handleRestartMatch(undefined, !renjuForbidden)}
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
                        renjuForbidden ? 'bg-[#4A5D4E]' : 'bg-[#1D1D1F]/20'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                          renjuForbidden ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {matchNotice && (
                  <div className="mt-3 rounded-2xl bg-amber-50/90 border border-amber-700/15 p-3 text-xs text-amber-950">
                    {matchNotice}
                  </div>
                )}

                {coachHint && (
                  <div className="mt-3 rounded-2xl bg-amber-50/90 border border-amber-700/15 p-3.5 text-xs text-amber-950 flex items-start gap-2 leading-relaxed">
                    <Lightbulb className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">
                        教练建议：落子 {formatPointLabel(coachHint.point)}
                      </p>
                      <p className="mt-0.5">{coachHint.reason}</p>
                    </div>
                  </div>
                )}

                <div className="mt-3.5">
                  <p className="text-[11px] font-medium text-[#78736B] mb-1.5">
                    最近手数（共 {matchLog.length} 手）
                  </p>
                  <div className="h-16 overflow-y-auto rounded-2xl bg-[#F6F4EF]/90 border border-[#1D1D1F]/6 p-2 flex flex-wrap content-start gap-1.5">
                    {matchLog.length === 0 ? (
                      <span className="text-xs text-[#9A948B]">推荐从中央天元 H8 附近落第一子…</span>
                    ) : (
                      matchLog.slice(-14).map((m, i) => (
                        <span
                          key={i}
                          className="text-[11px] px-2 py-0.5 rounded-lg bg-white text-[#3A3732] border border-[#1D1D1F]/6"
                        >
                          {m}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-[#1D1D1F]/8 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={matchHistory.length <= 1 || aiThinking}
                    className="px-3.5 py-2 rounded-full text-xs font-medium text-[#3A3732] bg-[#1D1D1F]/5 hover:bg-[#1D1D1F]/10 disabled:opacity-40 transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    悔棋
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRestartMatch()}
                    className="px-3.5 py-2 rounded-full text-xs font-medium text-[#3A3732] bg-[#1D1D1F]/5 hover:bg-[#1D1D1F]/10 transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    重开
                  </button>
                </div>

                {coachEnabled && matchState.winner === null && (
                  <button
                    type="button"
                    onClick={() => setCoachHint(getGomokuCoachHint(matchState))}
                    disabled={aiThinking}
                    className="px-4 py-2 rounded-full text-xs font-medium text-[#3B4F3F] bg-[#4A5D4E]/12 hover:bg-[#4A5D4E]/18 transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    问问教练
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
