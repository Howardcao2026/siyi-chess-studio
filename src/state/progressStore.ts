import { GameId } from '../types/studio';

export interface GameProgress {
  completedStepIds: string[];
  matchCompleted: boolean;
}

export interface StudioProgress {
  muted: boolean;
  games: Record<GameId, GameProgress>;
}

const STORAGE_KEY = 'siyi_chess_studio_progress_v1';

const DEFAULT_PROGRESS: StudioProgress = {
  muted: false,
  games: {
    chess: { completedStepIds: [], matchCompleted: false },
    xiangqi: { completedStepIds: [], matchCompleted: false },
    gomoku: { completedStepIds: [], matchCompleted: false },
    go: { completedStepIds: [], matchCompleted: false },
  },
};

export function loadProgress(): StudioProgress {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<StudioProgress>;
    return {
      muted: Boolean(parsed.muted),
      games: {
        chess: parsed.games?.chess ?? { completedStepIds: [], matchCompleted: false },
        xiangqi: parsed.games?.xiangqi ?? { completedStepIds: [], matchCompleted: false },
        gomoku: parsed.games?.gomoku ?? { completedStepIds: [], matchCompleted: false },
        go: parsed.games?.go ?? { completedStepIds: [], matchCompleted: false },
      },
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: StudioProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}
