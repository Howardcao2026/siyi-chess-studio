import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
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
  Bot,
} from 'lucide-react';
import {
  applyMove,
  ChessMove,
  ChessState,
  Color,
  createInitialChessState,
  formatMoveCN,
  fromAlgebraic,
  getGameStatus,
  getLegalMovesFrom,
  isInCheck,
  parseFen,
  PieceType,
  sameSquare,
  SquareCoord,
} from './engine';
import { AiDifficulty, chooseChessAiMove, CoachHint, getChessCoachHint } from './ai';
import {
  ALL_CHESS_STEPS,
  CHESS_MODULES,
  evaluateStepMove,
  getInitialTargetsForStep,
} from './lessons';
import { ChessBoard } from './ChessBoard';
import { soundEngine } from '../../audio/soundEngine';

interface ChessWorkspaceProps {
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

export const ChessWorkspace: React.FC<ChessWorkspaceProps> = ({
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

  // Pick first incomplete step as starting lesson
  const initialStepIndex = useMemo(() => {
    const firstTodo = ALL_CHESS_STEPS.findIndex((s) => !completedStepIds.includes(s.id));
    return firstTodo === -1 ? 0 : firstTodo;
  }, []);

  const [stepIdx, setStepIdx] = useState<number>(initialStepIndex);
  const currentStep = ALL_CHESS_STEPS[stepIdx];

  // Lesson board state
  const [lessonState, setLessonState] = useState<ChessState>(() =>
    parseFen(currentStep.fen)
  );
  const [lessonTargets, setLessonTargets] = useState<SquareCoord[]>(() =>
    getInitialTargetsForStep(currentStep)
  );
  const [lessonSelected, setLessonSelected] = useState<SquareCoord | null>(null);
  const [lessonPassed, setLessonPassed] = useState<boolean>(false);
  const [lessonFeedback, setLessonFeedback] = useState<{
    tone: 'idle' | 'success' | 'retry' | 'hint';
    text: string;
  }>({ tone: 'idle', text: '' });
  const [showArrows, setShowArrows] = useState<boolean>(true);
  const [lessonPromo, setLessonPromo] = useState<{
    from: SquareCoord;
    to: SquareCoord;
    color: Color;
  } | null>(null);

  // Match Arena state
  const [opponent, setOpponent] = useState<MatchOpponent>('novice');
  const [coachEnabled, setCoachEnabled] = useState<boolean>(true);
  const [matchHistory, setMatchHistory] = useState<ChessState[]>([
    createInitialChessState(),
  ]);
  const [matchMoveLog, setMatchMoveLog] = useState<string[]>([]);
  const [matchSelected, setMatchSelected] = useState<SquareCoord | null>(null);
  const [matchPromo, setMatchPromo] = useState<{
    from: SquareCoord;
    to: SquareCoord;
    color: Color;
  } | null>(null);
  const [aiThinking, setAiThinking] = useState<boolean>(false);
  const [coachHint, setCoachHint] = useState<CoachHint | null>(null);

  const matchState = matchHistory[matchHistory.length - 1];
  const matchStatus = useMemo(() => getGameStatus(matchState), [matchState]);

  // Reset lesson board when stepIdx changes
  useEffect(() => {
    const step = ALL_CHESS_STEPS[stepIdx];
    setLessonState(parseFen(step.fen));
    setLessonTargets(getInitialTargetsForStep(step));
    setLessonSelected(null);
    setLessonPassed(false);
    setLessonFeedback({ tone: 'idle', text: '' });
    setShowArrows(true);
    setLessonPromo(null);
  }, [stepIdx]);

  // Trigger AI move when it's black's turn in match mode
  useEffect(() => {
    if (
      mode !== 'play' ||
      opponent === 'local2p' ||
      matchStatus !== 'playing' ||
      matchState.turn !== 'b'
    ) {
      return;
    }

    setAiThinking(true);
    const timer = window.setTimeout(() => {
      const diff: AiDifficulty = opponent === 'standard' ? 'standard' : 'novice';
      const aiMove = chooseChessAiMove(matchState, diff);
      if (aiMove) {
        const next = applyMove(matchState, aiMove);
        if (isInCheck(next.board, next.turn)) {
          soundEngine.play('check');
        } else if (aiMove.captured) {
          soundEngine.play('capture');
        } else {
          soundEngine.play('wood');
        }
        setMatchHistory((prev) => [...prev, next]);
        setMatchMoveLog((prev) => [...prev, `黑：${formatMoveCN(aiMove)}`]);
        setCoachHint(null);
      }
      setAiThinking(false);
    }, 360);

    return () => window.clearTimeout(timer);
  }, [mode, opponent, matchState, matchStatus]);

  // Mark match badge on game finish
  useEffect(() => {
    if (mode === 'play' && matchStatus !== 'playing' && !matchCompleted) {
      onCompleteMatch();
      soundEngine.play('badge');
    }
  }, [mode, matchStatus, matchCompleted, onCompleteMatch]);

  // ---------- Lesson Interaction ----------
  const lessonLegalMoves = useMemo(() => {
    if (!lessonSelected || lessonPassed) return [];
    return getLegalMovesFrom(lessonState, lessonSelected);
  }, [lessonState, lessonSelected, lessonPassed]);

  const executeLessonMove = (move: ChessMove) => {
    const result = evaluateStepMove(currentStep, lessonState, move, lessonTargets);
    if (result.status === 'retry') {
      soundEngine.play('gentleError');
      setLessonSelected(null);
      setLessonFeedback({ tone: 'retry', text: result.feedback ?? '再试试看！' });
      return;
    }

    setLessonState(result.nextState);
    setLessonTargets(result.nextTargets);
    setLessonSelected(null);

    if (result.status === 'complete') {
      soundEngine.play('success');
      setLessonPassed(true);
      setLessonFeedback({ tone: 'success', text: result.feedback ?? currentStep.successNote });
      onCompleteStep(currentStep.id);
    } else {
      soundEngine.play(move.captured ? 'capture' : 'wood');
      setLessonFeedback({ tone: 'hint', text: result.feedback ?? '继续下一步！' });
    }
  };

  const handleLessonSquareClick = (sq: SquareCoord) => {
    if (lessonPassed) return;
    const clickedPiece = lessonState.board[sq.row][sq.col];

    if (lessonSelected) {
      const matchingMoves = lessonLegalMoves.filter((m) => sameSquare(m.to, sq));
      if (matchingMoves.length > 0) {
        if (matchingMoves.some((m) => m.promotion)) {
          setLessonPromo({ from: lessonSelected, to: sq, color: lessonState.turn });
          return;
        }
        executeLessonMove(matchingMoves[0]);
        return;
      }
    }

    if (clickedPiece && clickedPiece.color === lessonState.turn) {
      setLessonSelected(sq);
    } else {
      setLessonSelected(null);
    }
  };

  const handleLessonPromotion = (pieceType: Exclude<PieceType, 'k' | 'p'>) => {
    if (!lessonPromo) return;
    const legal = getLegalMovesFrom(lessonState, lessonPromo.from);
    const chosen = legal.find(
      (m) => sameSquare(m.to, lessonPromo.to) && m.promotion === pieceType
    );
    setLessonPromo(null);
    if (chosen) executeLessonMove(chosen);
  };

  const resetCurrentStep = () => {
    setLessonState(parseFen(currentStep.fen));
    setLessonTargets(getInitialTargetsForStep(currentStep));
    setLessonSelected(null);
    setLessonPassed(false);
    setLessonFeedback({ tone: 'idle', text: '' });
    setLessonPromo(null);
  };

  // ---------- Match Arena Interaction ----------
  const matchLegalMoves = useMemo(() => {
    if (!matchSelected || matchStatus !== 'playing') return [];
    return getLegalMovesFrom(matchState, matchSelected);
  }, [matchState, matchSelected, matchStatus]);

  const executeMatchMove = (move: ChessMove) => {
    const next = applyMove(matchState, move);
    if (isInCheck(next.board, next.turn)) {
      soundEngine.play('check');
    } else if (move.captured) {
      soundEngine.play('capture');
    } else {
      soundEngine.play('wood');
    }
    const sideLabel = move.piece.color === 'w' ? '白' : '黑';
    setMatchHistory((prev) => [...prev, next]);
    setMatchMoveLog((prev) => [...prev, `${sideLabel}：${formatMoveCN(move)}`]);
    setMatchSelected(null);
    setCoachHint(null);
  };

  const handleMatchSquareClick = (sq: SquareCoord) => {
    if (matchStatus !== 'playing' || aiThinking) return;
    if (opponent !== 'local2p' && matchState.turn === 'b') return;

    const clickedPiece = matchState.board[sq.row][sq.col];

    if (matchSelected) {
      const matchingMoves = matchLegalMoves.filter((m) => sameSquare(m.to, sq));
      if (matchingMoves.length > 0) {
        if (matchingMoves.some((m) => m.promotion)) {
          setMatchPromo({ from: matchSelected, to: sq, color: matchState.turn });
          return;
        }
        executeMatchMove(matchingMoves[0]);
        return;
      }
    }

    if (clickedPiece && clickedPiece.color === matchState.turn) {
      setMatchSelected(sq);
    } else {
      setMatchSelected(null);
    }
  };

  const handleMatchPromotion = (pieceType: Exclude<PieceType, 'k' | 'p'>) => {
    if (!matchPromo) return;
    const legal = getLegalMovesFrom(matchState, matchPromo.from);
    const chosen = legal.find(
      (m) => sameSquare(m.to, matchPromo.to) && m.promotion === pieceType
    );
    setMatchPromo(null);
    if (chosen) executeMatchMove(chosen);
  };

  const handleUndoMatch = () => {
    if (aiThinking || matchHistory.length <= 1) return;
    const stepsBack = opponent !== 'local2p' && matchHistory.length >= 3 && matchState.turn === 'w' ? 2 : 1;
    setMatchHistory((prev) => prev.slice(0, Math.max(1, prev.length - stepsBack)));
    setMatchMoveLog((prev) => prev.slice(0, Math.max(0, prev.length - stepsBack)));
    setMatchSelected(null);
    setCoachHint(null);
  };

  const handleRestartMatch = (newOpponent?: MatchOpponent) => {
    if (newOpponent) setOpponent(newOpponent);
    setMatchHistory([createInitialChessState()]);
    setMatchMoveLog([]);
    setMatchSelected(null);
    setMatchPromo(null);
    setCoachHint(null);
    setAiThinking(false);
  };

  const handleAskCoach = () => {
    if (matchStatus !== 'playing' || aiThinking) return;
    const hint = getChessCoachHint(matchState);
    setCoachHint(hint);
  };

  // Visual overlays for current lesson
  const lessonArrows = useMemo(() => {
    if (!showArrows || lessonPassed || !currentStep.arrows) return [];
    return currentStep.arrows.map((a) => ({
      from: fromAlgebraic(a.from),
      to: fromAlgebraic(a.to),
      tone: a.tone,
      arc: a.arc,
    }));
  }, [currentStep, showArrows, lessonPassed]);

  const lessonDangerSquares = useMemo(
    () => (currentStep.dangerSquares ?? []).map(fromAlgebraic),
    [currentStep]
  );

  const currentModule = CHESS_MODULES[currentStep.moduleIndex];
  const learnedMinutes = Math.round(
    ((completedStepIds.length + (matchCompleted ? 1 : 0)) / (ALL_CHESS_STEPS.length + 1)) * 30
  );
  const isAllStepsDone = completedStepIds.length >= ALL_CHESS_STEPS.length;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Focused 56px Top Bar */}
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

          {/* Chapter Jump Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-[#1D1D1F] hover:bg-[#1D1D1F]/6 transition cursor-pointer max-w-[210px] sm:max-w-none truncate"
            >
              <span className="truncate">
                国际象棋 · {mode === 'learn' ? currentModule.title : '第 6 节 · 毕业实战场'}
              </span>
              <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${drawerOpen ? 'rotate-180' : ''}`} />
            </button>

            {drawerOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setDrawerOpen(false)}
                />
                <div className="absolute left-0 mt-2 w-80 sm:w-96 rounded-3xl overflow-hidden bg-[#FAF8F4]/97 backdrop-blur-2xl border border-[#1D1D1F]/12 z-40 shadow-[0_24px_60px_-16px_rgba(29,29,31,0.24)]">
                  <div className="max-h-[75vh] overflow-y-auto p-4">
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#1D1D1F]/8">
                    <div>
                      <p className="text-sm font-semibold text-[#1D1D1F]">30 分钟课程目录</p>
                      <p className="text-xs text-[#6E6A63]">
                        已完成 {completedStepIds.length}/{ALL_CHESS_STEPS.length} 步 · 可随时跳关复习
                      </p>
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#8B5E3C]/12 text-[#8B5E3C]">
                      {learnedMinutes} / 30 分
                    </span>
                  </div>

                  <div className="space-y-3">
                    {CHESS_MODULES.map((mod) => (
                      <div key={mod.index} className="space-y-1">
                        <div className="flex items-center justify-between px-2 text-xs font-semibold text-[#5C5852]">
                          <span>{mod.title}</span>
                          <span className="font-normal text-[#8E8880]">{mod.minutes} 分钟</span>
                        </div>
                        {mod.steps.map((st) => {
                          const globalIndex = ALL_CHESS_STEPS.findIndex((x) => x.id === st.id);
                          const done = completedStepIds.includes(st.id);
                          const active = mode === 'learn' && globalIndex === stepIdx;
                          return (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => {
                                setMode('learn');
                                setStepIdx(globalIndex);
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
                            ? 'bg-[#8B5E3C] text-white'
                            : 'bg-[#8B5E3C]/10 text-[#6F482B] hover:bg-[#8B5E3C]/16'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Swords className="w-3.5 h-3.5" />
                          第 6 节 · 毕业实战场（AI / 双人同屏）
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

        {/* Mode Switcher + Mute */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="p-1 rounded-full bg-[#1D1D1F]/6 flex items-center text-xs font-medium">
            <button
              type="button"
              onClick={() => setMode('learn')}
              className={`px-3 py-1 rounded-full transition inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'learn'
                  ? 'bg-white text-[#1D1D1F] shadow-xs'
                  : 'text-[#6E6A63] hover:text-[#1D1D1F]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              教学
            </button>
            <button
              type="button"
              onClick={() => setMode('play')}
              className={`px-3 py-1 rounded-full transition inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'play'
                  ? 'bg-white text-[#1D1D1F] shadow-xs'
                  : 'text-[#6E6A63] hover:text-[#1D1D1F]'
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
            title={muted ? '开启落子音效' : '静音'}
            aria-label={muted ? '开启落子音效' : '静音'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Split-Screen Focused Stage */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 py-5 sm:py-7 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        {/* Left: Dominant Tactile Walnut Board (7 cols) */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center">
          {mode === 'learn' ? (
            <ChessBoard
              state={lessonState}
              selectedSquare={lessonSelected}
              legalMovesForSelected={lessonLegalMoves}
              showLegalHints={true}
              targetSquares={lessonTargets}
              dangerSquares={lessonDangerSquares}
              arrows={lessonArrows}
              pendingPromotion={lessonPromo}
              onSquareClick={handleLessonSquareClick}
              onSelectPromotion={handleLessonPromotion}
              onCancelPromotion={() => setLessonPromo(null)}
            />
          ) : (
            <ChessBoard
              state={matchState}
              selectedSquare={matchSelected}
              legalMovesForSelected={matchLegalMoves}
              showLegalHints={coachEnabled}
              coachMove={coachHint?.move ?? null}
              pendingPromotion={matchPromo}
              onSquareClick={handleMatchSquareClick}
              onSelectPromotion={handleMatchPromotion}
              onCancelPromotion={() => setMatchPromo(null)}
              disabled={matchStatus !== 'playing' || aiThinking}
            />
          )}
        </div>

        {/* Right: Calm Focused Guidance / Match Panel (5 cols) */}
        <div className="lg:col-span-5 flex flex-col">
          {mode === 'learn' ? (
            <div className="glass-panel rounded-3xl p-6 sm:p-7 flex flex-col justify-between min-h-[420px]">
              <div>
                {/* Step Progress Dots */}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-[#8B5E3C] bg-[#8B5E3C]/10 px-2.5 py-1 rounded-full">
                    第 {stepIdx + 1} / {ALL_CHESS_STEPS.length} 关
                  </span>
                  <div className="flex items-center gap-1">
                    {ALL_CHESS_STEPS.map((st, idx) => {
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

                {/* Title & Crisp 1-2 Sentence Concept */}
                <h2 className="mt-5 text-xl sm:text-2xl font-semibold tracking-tight text-[#1D1D1F]">
                  {currentStep.title}
                </h2>
                <p className="mt-3 text-sm sm:text-[15px] text-[#4E4A44] leading-relaxed">
                  {currentStep.concept}
                </p>

                {/* Task Callout */}
                <div className="mt-5 rounded-2xl bg-[#EFECE6]/85 border border-[#1D1D1F]/6 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8B5E3C]">
                    动手任务
                  </p>
                  <p className="mt-1.5 text-sm font-medium text-[#1D1D1F] leading-relaxed">
                    {currentStep.task}
                  </p>
                </div>

                {/* Gentle Interactive Feedback */}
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

              {/* Clean Action Bar */}
              <div className="mt-7 pt-5 border-t border-[#1D1D1F]/8 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={resetCurrentStep}
                    className="px-3.5 py-2 rounded-full text-xs font-medium text-[#4E4A44] bg-[#1D1D1F]/5 hover:bg-[#1D1D1F]/10 transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    重来
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowArrows(true);
                      setLessonFeedback({ tone: 'hint', text: currentStep.hint });
                    }}
                    className="px-3.5 py-2 rounded-full text-xs font-medium text-[#8B5E3C] bg-[#8B5E3C]/10 hover:bg-[#8B5E3C]/16 transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    提示
                  </button>
                </div>

                {stepIdx < ALL_CHESS_STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setStepIdx((i) => Math.min(ALL_CHESS_STEPS.length - 1, i + 1))}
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
                    className="px-4 py-2.5 rounded-full text-xs font-medium bg-[#8B5E3C] text-white hover:bg-[#764F31] shadow-md transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    进入毕业实战场
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Match Arena Control Card */
            <div className="glass-panel rounded-3xl p-6 sm:p-7 flex flex-col justify-between min-h-[440px]">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-semibold text-[#1D1D1F] tracking-tight">
                    毕业实战场
                  </h2>
                  {isAllStepsDone && matchCompleted && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full bg-emerald-700/10 text-emerald-800">
                      <Sparkles className="w-3 h-3" />
                      已点亮王冠徽章
                    </span>
                  )}
                </div>

                {/* Opponent Mode Selector */}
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

                {/* Live Turn / Status Banner */}
                <div className="mt-5 rounded-2xl bg-[#EFECE6]/85 border border-[#1D1D1F]/6 p-4">
                  {matchStatus === 'playing' ? (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-3.5 h-3.5 rounded-full border ${
                            matchState.turn === 'w'
                              ? 'bg-[#FFFDF8] border-[#6E543C]'
                              : 'bg-[#221F1D] border-black'
                          }`}
                        />
                        <span className="text-sm font-semibold text-[#1D1D1F]">
                          {aiThinking
                            ? '电脑正在思考…'
                            : matchState.turn === 'w'
                              ? '轮到白方走棋'
                              : opponent === 'local2p'
                                ? '轮到黑方走棋'
                                : '轮到黑方（AI）'}
                        </span>
                      </div>
                      {isInCheck(matchState.board, matchState.turn) && (
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-red-600/12 text-red-700">
                          将军！
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-emerald-900">
                        {matchStatus === 'checkmate'
                          ? matchState.turn === 'b'
                            ? '将死！白方获胜！'
                            : '将死！黑方获胜！'
                          : matchStatus === 'stalemate'
                            ? '逼和！无合法步可走，双方握手言和。'
                            : '子力不足，双方和棋。'}
                      </p>
                      <p className="text-xs text-[#5C5852]">
                        完整对局已记录，随时可以再来一盘挑战进阶对手！
                      </p>
                    </div>
                  )}
                </div>

                {/* Coach Mode Toggle + Instant Advice */}
                <div className="mt-4 flex items-center justify-between rounded-2xl bg-white/70 border border-[#1D1D1F]/8 px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold text-[#1D1D1F]">随行教练模式</p>
                    <p className="text-[11px] text-[#6E6A63]">
                      显示合法落点高亮，支持随时询问建议步
                    </p>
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

                {coachHint && (
                  <div className="mt-3 rounded-2xl bg-amber-50/90 border border-amber-700/15 p-3.5 text-xs text-amber-950 flex items-start gap-2 leading-relaxed">
                    <Lightbulb className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">教练建议：{formatMoveCN(coachHint.move)}</p>
                      <p className="mt-0.5">{coachHint.reason}</p>
                    </div>
                  </div>
                )}

                {/* Compact Recent Moves */}
                <div className="mt-4">
                  <p className="text-[11px] font-medium text-[#78736B] mb-1.5">
                    最近走法（共 {matchMoveLog.length} 步）
                  </p>
                  <div className="h-20 overflow-y-auto rounded-2xl bg-[#F6F4EF]/90 border border-[#1D1D1F]/6 p-2.5 flex flex-wrap content-start gap-1.5">
                    {matchMoveLog.length === 0 ? (
                      <span className="text-xs text-[#9A948B]">点击白方棋子走出第一步…</span>
                    ) : (
                      matchMoveLog.slice(-12).map((entry, i) => (
                        <span
                          key={i}
                          className="text-[11px] px-2 py-0.5 rounded-lg bg-white text-[#3A3732] border border-[#1D1D1F]/6"
                        >
                          {entry}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Match Controls */}
              <div className="mt-5 pt-4 border-t border-[#1D1D1F]/8 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUndoMatch}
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

                {coachEnabled && matchStatus === 'playing' && (
                  <button
                    type="button"
                    onClick={handleAskCoach}
                    disabled={aiThinking}
                    className="px-4 py-2 rounded-full text-xs font-medium text-[#8B5E3C] bg-[#8B5E3C]/12 hover:bg-[#8B5E3C]/18 transition inline-flex items-center gap-1.5 cursor-pointer"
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
