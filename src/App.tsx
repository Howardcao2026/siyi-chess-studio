import React, { useEffect, useState } from 'react';
import { GameId } from './types/studio';
import { loadProgress, saveProgress, StudioProgress } from './state/progressStore';
import { soundEngine } from './audio/soundEngine';
import { isAccessUnlocked } from './auth/accessGate';
import { AccessGate } from './components/AccessGate';
import { HomeGallery } from './components/HomeGallery';
import { ChessWorkspace } from './games/chess/ChessWorkspace';
import { ALL_CHESS_STEPS } from './games/chess/lessons';
import { XiangqiWorkspace } from './games/xiangqi/XiangqiWorkspace';
import { ALL_XIANGQI_STEPS } from './games/xiangqi/lessons';
import { GomokuWorkspace } from './games/gomoku/GomokuWorkspace';
import { ALL_GOMOKU_STEPS } from './games/gomoku/lessons';
import { GoWorkspace } from './games/go/GoWorkspace';
import { ALL_GO_STEPS } from './games/go/lessons';

type ActiveRoute =
  | { view: 'home' }
  | { view: 'game'; gameId: GameId; mode: 'learn' | 'play' };

export const App: React.FC = () => {
  const [unlocked, setUnlocked] = useState<boolean>(() => isAccessUnlocked());
  const [progress, setProgress] = useState<StudioProgress>(() => loadProgress());
  const [route, setRoute] = useState<ActiveRoute>({ view: 'home' });

  useEffect(() => {
    soundEngine.setMuted(progress.muted);
    saveProgress(progress);
  }, [progress]);

  if (!unlocked) {
    return <AccessGate onUnlocked={() => setUnlocked(true)} />;
  }

  const handleToggleMute = () => {
    setProgress((prev) => ({ ...prev, muted: !prev.muted }));
  };

  const handleCompleteStep = (gameId: GameId, stepId: string) => {
    setProgress((prev) => {
      const existing = prev.games[gameId].completedStepIds;
      if (existing.includes(stepId)) return prev;
      return {
        ...prev,
        games: {
          ...prev.games,
          [gameId]: {
            ...prev.games[gameId],
            completedStepIds: [...existing, stepId],
          },
        },
      };
    });
  };

  const handleCompleteMatch = (gameId: GameId) => {
    setProgress((prev) => ({
      ...prev,
      games: {
        ...prev.games,
        [gameId]: {
          ...prev.games[gameId],
          matchCompleted: true,
        },
      },
    }));
  };

  if (route.view === 'game') {
    const commonProps = {
      initialMode: route.mode,
      completedStepIds: progress.games[route.gameId].completedStepIds,
      matchCompleted: progress.games[route.gameId].matchCompleted,
      muted: progress.muted,
      onToggleMute: handleToggleMute,
      onCompleteStep: (stepId: string) => handleCompleteStep(route.gameId, stepId),
      onCompleteMatch: () => handleCompleteMatch(route.gameId),
      onBackHome: () => setRoute({ view: 'home' }),
    };

    if (route.gameId === 'chess') return <ChessWorkspace {...commonProps} />;
    if (route.gameId === 'xiangqi') return <XiangqiWorkspace {...commonProps} />;
    if (route.gameId === 'gomoku') return <GomokuWorkspace {...commonProps} />;
    if (route.gameId === 'go') return <GoWorkspace {...commonProps} />;
  }

  return (
    <HomeGallery
      progress={progress}
      totalStepsByGame={{
        chess: ALL_CHESS_STEPS.length,
        xiangqi: ALL_XIANGQI_STEPS.length,
        gomoku: ALL_GOMOKU_STEPS.length,
        go: ALL_GO_STEPS.length,
      }}
      onEnterGame={(gameId, mode) => setRoute({ view: 'game', gameId, mode })}
      onToggleMute={handleToggleMute}
    />
  );
};

export default App;
