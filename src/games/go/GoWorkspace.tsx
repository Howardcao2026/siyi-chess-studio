import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronDown,
  Flag,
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
  createInitialGoState,
  formatGoLabel,
  GoPoint,
  GoSize,
  GoState,
  passGoTurn,
  playGoMove,
} from './engine';
import { chooseGoAiMove, getGoCoachHint, GoAiDifficulty, GoCoachHint } from './ai';
import {
  ALL_GO_STEPS,
  createStateForGoStep,
  evaluateGoStepMove,
  GO_MODULES,
} from './lessons';
import { GoBoard } from './GoBoard';
import { soundEngine } from '../../audio/soundEngine';

interface GoWorkspaceProps {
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

export const GoWorkspace: React.FC<GoWorkspaceProps> = ({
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
    const idx = ALL_GO_STEPS.findIndex((s) => !completedStepIds.includes(s.id));
    return idx === -1 ? 0 : idx;
  }, []);

  const [stepIdx, setStepIdx] = useState(initialStepIndex);
  const currentStep = ALL_GO_STEPS[stepIdx];

  const [lessonState, setLessonState] = useState<GoState>(() =>
    createStateForGoStep(currentStep)
  );
  const [lessonPassed, setLessonPassed] = useState(false);
  const [lessonFeedback, setLessonFeedback] = useState<{
    tone: 'idle' | 'success' | 'retry' | 'hint';
    text: string;
  }>({ tone: 'idle', text: '' });

  // Match Arena state
  const [boardSize, setBoardSize] = useState<GoSize>(9);
  const [opponent, setOpponent] = useState<MatchOpponent>('novice');
  const [coachEnabled, setCoachEnabled] = useState(true);
  const [matchHistory, setMatchHistory] = useState<GoState[]>([createInitialGoState(9)]);
  const [matchNotice, setMatchNotice] = useState('');
  const [aiThinking, setAiThinking] = useState(false);
  const [coachHint, setCoachHint] = useState<GoCoachHint | null>(null);

  const matchState = matchHistory[matchHistory.length - 1];

  useEffect(() => {
    const st = ALL_GO_STEPS[stepIdx];
    setLessonState(createStateForGoStep(st));
    setLessonPassed(false);
    setLessonFeedback({ tone: 'idle', text: '' });
  }, [stepIdx]);

  // AI move on White's turn
  useEffect(() => {
    if (
      mode !== 'play' ||
      opponent === 'local2p' ||
      matchState.finished ||
      matchState.turn !== 'w'
    ) {
      return;
    }

    setAiThinking(true);
    const timer = window.setTimeout(() => {
      const diff: GoAiDifficulty = opponent === 'standard' ? 'standard' : 'novice';
      const pt = chooseGoAiMove(matchState, diff);
      if (!pt) {
        const passed = passGoTurn(matchState);
        soundEngine.play(passed.finished ? 'badge' : 'stone');
        setMatchHistory((prev) => [...prev, passed]);
        setMatchNotice(passed.finished ? '' : '白方（AI）选择了「停一手」');
      } else {
        const res = playGoMove(matchState, pt);
        if (res.ok) {
          soundEngine.play(res.capturedCount > 0 ? 'capture' : 'stone');
          setMatchHistory((prev) => [...prev, res.next]);
          setMatchNotice('');
        }
      }
      setCoachHint(null);
      setAiThinking(false);
    }, 340);

    return () => window.clearTimeout(timer);
  }, [mode, opponent, matchState]);

  useEffect(() => {
    if (mode === 'play' && matchState.finished && !matchCompleted) {
      onCompleteMatch();
      soundEngine.play('badge');
    }
  }, [mode, matchState.finished, matchCompleted, onCompleteMatch]);

  const handleLessonClick = (pt: GoPoint) => {
    if (lessonPassed) return;
    const res = evaluateGoStepMove(currentStep, lessonState, pt);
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

  const handleMatchClick = (pt: GoPoint) => {
    if (matchState.finished || aiThinking) return;
    if (opponent !== 'local2p' && matchState.turn === 'w') return;

    const res = playGoMove(matchState, pt);
    if (!res.ok) {
      soundEngine.play('gentleError');
      if (res.reason === 'ko') {
        setMatchNotice('触发打劫禁入点：本回合不能立刻提回，请先去别处下一手！');
      } else if (res.reason === 'suicide') {
        setMatchNotice('这里是零气禁入点（不能自杀），请换个交叉点落子。');
      }
      return;
    }

    soundEngine.play(res.capturedCount > 0 ? 'capture' : 'stone');
    setMatchHistory((prev) => [...prev, res.next]);
    setMatchNotice(res.capturedCount > 0 ? `漂亮！提吃了对手 ${res.capturedCount} 颗棋子。` : '');
    setCoachHint(null);
  };

  const handlePass = () => {
    if (matchState.finished || aiThinking) return;
    const passed = passGoTurn(matchState);
    soundEngine.play(passed.finished ? 'badge' : 'stone');
    setMatchHistory((prev) => [...prev, passed]);
    setMatchNotice(
      passed.finished
        ? ''
        : `${matchState.turn === 'b' ? '黑方' : '白方'}选择了停一手（双方连续停一手即终局数子）`
    );
    setCoachHint(null);
  };

  const handleRestartMatch = (newOpp?: MatchOpponent, newSize?: GoSize) => {
    const opp = newOpp ?? opponent;
    const sz = newSize ?? boardSize;
    setOpponent(opp);
    setBoardSize(sz);
    setMatchHistory([createInitialGoState(sz)]);
    setMatchNotice('');
    setCoachHint(null);
    setAiThinking(false);
  };

  const handleUndo = () => {
    if (aiThinking || matchHistory.length <= 1) return;
    const back = opponent !== 'local2p' && matchHistory.length >= 3 && matchState.turn === 'b' ? 2 : 1;
    setMatchHistory((prev) => prev.slice(0, Math.max(1, prev.length - back)));
    setCoachHint(null);
    setMatchNotice('');
  };

  const currentModule = GO_MODULES[currentStep.moduleIndex];
  const learnedMinutes = Math.round(
    ((completedStepIds.length + (matchCompleted ? 1 : 0)) / (ALL_GO_STEPS.length + 1)) * 30
  );
  const isAllDone = completedStepIds.length >= ALL_GO_STEPS.length;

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
                围棋 · {mode === 'learn' ? currentModule.title : `第 6 节 · ${boardSize}×${boardSize} 实战场`}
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
                        <p className="text-sm font-semibold text-[#1D1D1F]">围棋 30 分钟目录</p>
                        <p className="text-xs text-[#6E6A63]">
                          已完成 {completedStepIds.length}/{ALL_GO_STEPS.length} 关 · 支持随时跳关
                        </p>
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#9C7338]/12 text-[#805C28]">
                        {learnedMinutes} / 30 分
                      </span>
                    </div>

                    <div className="space-y-3">
                      {GO_MODULES.map((mod) => (
                        <div key={mod.index} className="space-y-1">
                          <div className="flex items-center justify-between px-2 text-xs font-semibold text-[#5C5852]">
                            <span>{mod.title}</span>
                            <span className="font-normal text-[#8E8880]">{mod.minutes} 分钟</span>
                          </div>
                          {mod.steps.map((st) => {
                            const gIdx = ALL_GO_STEPS.findIndex((x) => x.id === st.id);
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
                              ? 'bg-[#9C7338] text-white'
                              : 'bg-[#9C7338]/10 text-[#7A5724] hover:bg-[#9C7338]/16'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Swords className="w-3.5 h-3.5" />
                            第 6 节 · 毕业实战场（9×9 / 13×13）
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
            <GoBoard
              state={lessonState}
              showLiberties={Boolean(currentStep.showLiberties)}
              showTerritory={Boolean(currentStep.showTerritoryPreview)}
              guidePoints={lessonPassed ? [] : currentStep.guidePoints}
              forbiddenPoints={lessonPassed ? [] : currentStep.forbiddenPoints}
              onPointClick={handleLessonClick}
              disabled={lessonPassed}
            />
          ) : (
            <GoBoard
              state={matchState}
              showLiberties={coachEnabled && !matchState.finished}
              showTerritory={matchState.finished}
              coachPoint={coachHint?.point ?? null}
              onPointClick={handleMatchClick}
              disabled={matchState.finished || aiThinking}
            />
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col">
          {mode === 'learn' ? (
            <div className="glass-panel rounded-3xl p-6 sm:p-7 flex flex-col justify-between min-h-[420px]">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-[#805C28] bg-[#9C7338]/12 px-2.5 py-1 rounded-full">
                    第 {stepIdx + 1} / {ALL_GO_STEPS.length} 关
                  </span>
                  <div className="flex items-center gap-1.5">
                    {ALL_GO_STEPS.map((st, idx) => {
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
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#805C28]">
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
                      setLessonState(createStateForGoStep(currentStep));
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
                    className="px-3.5 py-2 rounded-full text-xs font-medium text-[#805C28] bg-[#9C7338]/12 hover:bg-[#9C7338]/18 transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    提示
                  </button>
                </div>

                {stepIdx < ALL_GO_STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setStepIdx((i) => Math.min(ALL_GO_STEPS.length - 1, i + 1))}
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
                    className="px-4 py-2.5 rounded-full text-xs font-medium bg-[#9C7338] text-white hover:bg-[#825F2C] shadow-md transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    进入毕业实战场
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-3xl p-6 sm:p-7 flex flex-col justify-between min-h-[450px]">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-semibold text-[#1D1D1F] tracking-tight">
                      围棋实战场
                    </h2>
                    {/* 9x9 / 13x13 Switch */}
                    <div className="p-0.5 rounded-full bg-[#1D1D1F]/6 flex text-[11px] font-medium">
                      {([9, 13] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => handleRestartMatch(undefined, sz)}
                          className={`px-2.5 py-0.5 rounded-full transition cursor-pointer ${
                            boardSize === sz
                              ? 'bg-white text-[#1D1D1F] shadow-xs'
                              : 'text-[#6E6A63]'
                          }`}
                        >
                          {sz}路
                        </button>
                      ))}
                    </div>
                  </div>
                  {isAllDone && matchCompleted && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full bg-emerald-700/10 text-emerald-800">
                      <Sparkles className="w-3 h-3" />
                      手谈徽章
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

                {/* Live Status or Visual Scoring Result */}
                <div className="mt-4 rounded-2xl bg-[#EFECE6]/85 border border-[#1D1D1F]/6 p-4">
                  {!matchState.finished ? (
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
                              ? '轮到黑方落子'
                              : opponent === 'local2p'
                                ? '轮到白方落子'
                                : '轮到白方（AI）'}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#5C5852] flex items-center gap-2.5">
                        <span>黑提 {matchState.captures.b}</span>
                        <span>白提 {matchState.captures.w}</span>
                      </div>
                    </div>
                  ) : (
                    matchState.score && (
                      <div className="space-y-2">
                        <p className="text-sm font-semibold text-emerald-900">
                          终局数子：{matchState.score.winner === 'b' ? '黑方' : '白方'}胜{' '}
                          {matchState.score.margin.toFixed(1)} 目！
                        </p>
                        <div className="grid grid-cols-2 gap-2 text-xs text-[#4A4640]">
                          <div className="rounded-xl bg-white/75 p-2">
                            <p className="font-semibold text-[#1D1D1F]">黑方：{matchState.score.blackTotal}</p>
                            <p className="text-[11px] text-[#6E6A63]">
                              子 {matchState.score.blackStones} + 空 {matchState.score.blackTerritory}
                            </p>
                          </div>
                          <div className="rounded-xl bg-white/75 p-2">
                            <p className="font-semibold text-[#1D1D1F]">
                              白方：{matchState.score.whiteTotal.toFixed(1)}
                            </p>
                            <p className="text-[11px] text-[#6E6A63]">
                              子 {matchState.score.whiteStones} + 空 {matchState.score.whiteTerritory} + 贴{' '}
                              {matchState.score.komi}
                            </p>
                          </div>
                        </div>
                        <p className="text-[11px] text-[#6E6A63]">
                          棋盘上的黑白小方块即为双方围住的领地归属。
                        </p>
                      </div>
                    )
                  )}
                </div>

                {/* Coach Mode Toggle */}
                <div className="mt-3.5 flex items-center justify-between rounded-2xl bg-white/70 border border-[#1D1D1F]/8 px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold text-[#1D1D1F]">随行教练（实时气数）</p>
                    <p className="text-[11px] text-[#6E6A63]">在棋块上标出气数，红圈预警「打吃」</p>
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

                {matchNotice && (
                  <div className="mt-3 rounded-2xl bg-white/80 border border-[#1D1D1F]/8 p-3 text-xs text-[#3A3732]">
                    {matchNotice}
                  </div>
                )}

                {coachHint && (
                  <div className="mt-3 rounded-2xl bg-amber-50/90 border border-amber-700/15 p-3.5 text-xs text-amber-950 flex items-start gap-2 leading-relaxed">
                    <Lightbulb className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">
                        {coachHint.point
                          ? `教练建议：落子 ${formatGoLabel(coachHint.point, boardSize)}`
                          : '教练建议：停一手终局'}
                      </p>
                      <p className="mt-0.5">{coachHint.reason}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-[#1D1D1F]/8 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={matchHistory.length <= 1 || aiThinking}
                    className="px-3 py-2 rounded-full text-xs font-medium text-[#3A3732] bg-[#1D1D1F]/5 hover:bg-[#1D1D1F]/10 disabled:opacity-40 transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    悔棋
                  </button>
                  <button
                    type="button"
                    onClick={handlePass}
                    disabled={matchState.finished || aiThinking}
                    className="px-3 py-2 rounded-full text-xs font-medium text-[#3A3732] bg-[#1D1D1F]/5 hover:bg-[#1D1D1F]/10 disabled:opacity-40 transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    停一手
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRestartMatch()}
                    className="px-3 py-2 rounded-full text-xs font-medium text-[#3A3732] bg-[#1D1D1F]/5 hover:bg-[#1D1D1F]/10 transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    重开
                  </button>
                </div>

                {coachEnabled && !matchState.finished && (
                  <button
                    type="button"
                    onClick={() => setCoachHint(getGoCoachHint(matchState))}
                    disabled={aiThinking}
                    className="px-4 py-2 rounded-full text-xs font-medium text-[#805C28] bg-[#9C7338]/12 hover:bg-[#9C7338]/18 transition inline-flex items-center gap-1.5 cursor-pointer"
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
