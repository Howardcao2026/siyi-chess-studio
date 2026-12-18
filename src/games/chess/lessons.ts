import {
  applyMove,
  ChessMove,
  ChessState,
  fromAlgebraic,
  getGameStatus,
  sameSquare,
  SquareCoord,
  toAlgebraic,
} from './engine';

export interface BoardArrow {
  from: SquareCoord;
  to: SquareCoord;
  tone?: 'guide' | 'danger' | 'accent';
  arc?: 'up' | 'down';
}

export interface ChessLessonStep {
  id: string;
  moduleIndex: number; // 0..4
  title: string;
  concept: string;
  task: string;
  hint: string;
  successNote: string;
  fen: string;
  /** Optional glowing targets to visit/capture in order or any order */
  targetSquares?: string[];
  /** Visual guide arrows displayed on the board */
  arrows?: { from: string; to: string; tone?: 'guide' | 'danger' | 'accent'; arc?: 'up' | 'down' }[];
  /** Optional danger squares highlighted softly */
  dangerSquares?: string[];
  /** Keep white's turn after intermediate target collection */
  multiStepCollect?: boolean;
  /** Custom validator for single-move challenges */
  validate?: (
    prevState: ChessState,
    move: ChessMove,
    nextState: ChessState
  ) => { ok: boolean; feedback?: string };
}

export interface ChessModule {
  index: number;
  title: string;
  subtitle: string;
  minutes: number;
  steps: ChessLessonStep[];
}

export const CHESS_MODULES: ChessModule[] = [
  {
    index: 0,
    title: '第 1 节 · 直线与斜线兵种',
    subtitle: '掌握车、象、后三大主力棋子的走法',
    minutes: 4,
    steps: [
      {
        id: 'c1-rook',
        moduleIndex: 0,
        title: '战车（Rook）：横竖直线推进',
        concept: '战车只能沿着横行或竖列走直线，只要前方没有阻挡，一次想走几格都可以。',
        task: '先将白车直线向上走到星标格 a6，再向右吃掉 f6 的黑兵。',
        hint: '点击左下角 a1 的白车，沿着最左侧竖列直上到 a6，接着向右横扫吃掉 f6。',
        successNote: '干得漂亮！战车在开阔的横竖直线上威力极大。',
        fen: '7k/8/5p2/8/8/8/8/R6K w - - 0 1',
        targetSquares: ['a6', 'f6'],
        arrows: [
          { from: 'a1', to: 'a6', tone: 'guide' },
          { from: 'a6', to: 'f6', tone: 'accent' },
        ],
        multiStepCollect: true,
      },
      {
        id: 'c1-bishop',
        moduleIndex: 0,
        title: '主教 / 象（Bishop）：斜线狙击',
        concept: '象只能沿着同色斜线移动，不能拐弯，也不能越过其他棋子。',
        task: '用 c3 的白象沿斜线一口气吃掉 g7 的黑兵。',
        hint: '选中 c3 的白象，你会看到整条斜线亮起，直接点 g7 即可吃子。',
        successNote: '精准一击！记住：白格象一辈子都在浅色格走，黑格象只在深色格走。',
        fen: 'k7/6p1/8/8/8/2B5/8/K7 w - - 0 1',
        arrows: [{ from: 'c3', to: 'g7', tone: 'guide' }],
        validate: (_prev, move) => {
          if (move.piece.type === 'b' && toAlgebraic(move.to) === 'g7') {
            return { ok: true };
          }
          return {
            ok: false,
            feedback: '试试让白象沿右上斜线直接吃掉 g7 的黑兵哦。',
          };
        },
      },
      {
        id: 'c1-queen',
        moduleIndex: 0,
        title: '皇后（Queen）：全能王者',
        concept: '皇后结合了车和象的能力——横、竖、斜八个方向畅行无阻，是棋盘上最强的子力。',
        task: '先用 d2 皇后斜线吃掉 g5 的黑兵，再直线向左抵达星标格 b5。',
        hint: '先点皇后斜走到 g5 吃兵，接着横着一路向左走到 b5。',
        successNote: '太利落了！皇后虽强，但实战里千万别太早孤军深入被对方小兵围攻。',
        fen: 'k7/8/8/6p1/8/8/3Q4/K7 w - - 0 1',
        targetSquares: ['g5', 'b5'],
        arrows: [
          { from: 'd2', to: 'g5', tone: 'guide' },
          { from: 'g5', to: 'b5', tone: 'accent' },
        ],
        multiStepCollect: true,
      },
    ],
  },
  {
    index: 1,
    title: '第 2 节 · 马、王与兵',
    subtitle: '学会跳马越障、国王避险与小兵直走斜吃',
    minutes: 5,
    steps: [
      {
        id: 'c2-knight',
        moduleIndex: 1,
        title: '骑士 / 马（Knight）：唯一会跳跃的棋子',
        concept: '马走「L 形」（两格直加一格弯），而且它是国际象棋里唯一能越过其他棋子的兵种。',
        task: '让 e3 的白马跳过身前的白兵防线，一举吃掉 d5 的黑兵。',
        hint: '选中 e3 的白马，直接点击越过兵墙后的 d5 格。',
        successNote: '飞跃成功！而且马每次跳跃，脚下的格子颜色一定会从深变浅、或从浅变深。',
        fen: 'k7/8/8/3p4/2PPP3/4N3/8/K7 w - - 0 1',
        arrows: [{ from: 'e3', to: 'd5', tone: 'guide' }],
        validate: (_prev, move) => {
          if (move.piece.type === 'n' && toAlgebraic(move.to) === 'd5') {
            return { ok: true };
          }
          return {
            ok: false,
            feedback: '用白马走 L 形直接跳过兵墙去吃 d5 的黑兵。',
          };
        },
      },
      {
        id: 'c2-king',
        moduleIndex: 1,
        title: '国王（King）：步步谨慎，绝不涉险',
        concept: '国王每次只能向周围走一格，并且绝对不能走进会被敌方棋子攻击的危险格。',
        task: '黑车控制了整个 e 列（红色危险区），请把白王安全走到星标格 c3。',
        hint: '选中 d2 的白王，向左上方安全走一格到 c3。',
        successNote: '很谨慎！系统会自动禁止国王走进受攻击的格子，保护国王永远是第一要务。',
        fen: 'k7/8/8/8/4r3/8/3K4/8 w - - 0 1',
        targetSquares: ['c3'],
        dangerSquares: ['e1', 'e2', 'e3', 'e5', 'e6', 'e7', 'e8'],
        arrows: [{ from: 'd2', to: 'c3', tone: 'guide' }],
        validate: (_prev, move) => {
          if (move.piece.type === 'k' && toAlgebraic(move.to) === 'c3') {
            return { ok: true };
          }
          return {
            ok: false,
            feedback: '向左上一步走到 c3，就能远离黑车的威胁。',
          };
        },
      },
      {
        id: 'c2-pawn-move',
        moduleIndex: 1,
        title: '小兵起步：首步可走两格',
        concept: '小兵平时每次向前直走 1 格且不能后退；但从初始位置出发时，可以选择一口气走 2 格。',
        task: '让起点 e2 的白兵迈出两步走到 e4，抢占棋盘中心。',
        hint: '点击 e2 的白兵，落到前方的 e4 格。',
        successNote: '经典开局！1. e4 是世界冠军最常用的开局第一步。',
        fen: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1',
        arrows: [{ from: 'e2', to: 'e4', tone: 'guide' }],
        validate: (_prev, move) => {
          if (move.piece.type === 'p' && toAlgebraic(move.to) === 'e4') {
            return { ok: true };
          }
          return {
            ok: false,
            feedback: '小兵在起跑线上可以直接向前走两格到 e4 哦。',
          };
        },
      },
      {
        id: 'c2-pawn-capture',
        moduleIndex: 1,
        title: '小兵吃子：直走斜吃',
        concept: '小兵正面被堵住时无法直吃，它只能吃掉「斜前方一格」的敌方棋子。',
        task: 'e5 的黑兵挡住了去路，请用 e4 白兵斜吃掉 d5 的黑兵。',
        hint: '选中 e4 的白兵，点击左上斜格 d5 吃掉黑兵。',
        successNote: '记住口诀：「兵直走、斜吃、不后退」，这就完全掌握小兵的基础啦。',
        fen: '4k3/8/8/3pp3/4P3/8/8/4K3 w - - 0 1',
        arrows: [{ from: 'e4', to: 'd5', tone: 'guide' }],
        validate: (_prev, move) => {
          if (move.piece.type === 'p' && toAlgebraic(move.to) === 'd5') {
            return { ok: true };
          }
          return {
            ok: false,
            feedback: '正前方的 e5 被堵住了，试试斜向前吃掉 d5 的黑兵！',
          };
        },
      },
    ],
  },
  {
    index: 2,
    title: '第 3 节 · 三大特殊规则',
    subtitle: '一次吃透王车易位、兵底线升变、吃过路兵',
    minutes: 5,
    steps: [
      {
        id: 'c3-castle',
        moduleIndex: 2,
        title: '王车易位（Castling）：一步攻守兼备',
        concept: '王和车都没动过、中间无子且王不经过危险格时，国王可向车移动两格，车自动跳到王身旁。',
        task: '把 e1 的白王向右移动两格到 g1，完成「短易位」。',
        hint: '点击 e1 的白王，直接点击右侧两格外的 g1，看战车自动归位！',
        successNote: '帅气！国王躲进了小兵掩体后面，战车也立刻开向棋盘中心。',
        fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1',
        arrows: [
          { from: 'e1', to: 'g1', tone: 'guide' },
          { from: 'h1', to: 'f1', tone: 'accent', arc: 'up' },
        ],
        validate: (_prev, move) => {
          if (move.isCastle === 'K') {
            return { ok: true };
          }
          return {
            ok: false,
            feedback: '点击白王 e1，再点向右两格的 g1 就能触发王车易位。',
          };
        },
      },
      {
        id: 'c3-promotion',
        moduleIndex: 2,
        title: '底线升变（Promotion）：小兵的逆袭',
        concept: '只要小兵坚持走到对方底线（第 8 排），它就能华丽变身为后、车、象或马中的任意一种！',
        task: '把 d7 的白兵推进到底线 d8，并在弹窗中选择升变为「皇后」。',
        hint: '点击 d7 的白兵，走到 d8，然后在升变面板点选皇后。',
        successNote: '逆袭成功！哪怕原本棋盘上还有皇后，小兵冲到底线依然可以再变出一个新皇后。',
        fen: '7k/3P4/8/8/8/8/8/4K3 w - - 0 1',
        arrows: [{ from: 'd7', to: 'd8', tone: 'guide' }],
        validate: (_prev, move) => {
          if (move.promotion === 'q') {
            return { ok: true };
          }
          if (move.promotion) {
            return {
              ok: false,
              feedback: '成功升变啦！不过这一关推荐试试变出最强的「皇后」，再试一次吧。',
            };
          }
          return {
            ok: false,
            feedback: '把 d7 的小兵向前推一格到 d8 就能触发升变。',
          };
        },
      },
      {
        id: 'c3-enpassant',
        moduleIndex: 2,
        title: '吃过路兵（En Passant）：转瞬即逝的拦截',
        concept: '当对方小兵刚从起点走两格、正好停在你小兵身旁时，你仅限立刻在下一回合斜走到它刚经过的空格将它吃掉！',
        task: '黑兵刚从 d7 跳两格到 d5，请立即将 e5 白兵斜走到 d6 吃掉它。',
        hint: '选中 e5 的白兵，点击斜上方空格 d6，看看 d5 的黑兵如何被拦截吃掉。',
        successNote: '你掌握了国际象棋里最神秘的规则！记住：吃过路兵必须立刻执行，错过这步就没机会了。',
        fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1',
        arrows: [
          { from: 'd7', to: 'd5', tone: 'danger' },
          { from: 'e5', to: 'd6', tone: 'guide' },
        ],
        validate: (_prev, move) => {
          if (move.isEnPassant) {
            return { ok: true };
          }
          return {
            ok: false,
            feedback: '现在正好可以吃过路兵！把 e5 白兵斜走到 d6 试试。',
          };
        },
      },
    ],
  },
  {
    index: 3,
    title: '第 4 节 · 将军、将死与逼和',
    subtitle: '分清如何救王、一招致胜与避开和棋陷阱',
    minutes: 4,
    steps: [
      {
        id: 'c4-escape-check',
        moduleIndex: 3,
        title: '化解将军：逃、挡、吃',
        concept: '国王受到攻击叫「将军（Check）」，必须立刻化解——可以逃走、派兵挡住，或直接吃掉来犯敌子。',
        task: '黑车正在 e4 将你的军！别急着逃跑，用 c2 的白象直接吃掉 e4 黑车。',
        hint: '选中 c2 的白象，沿斜线吃掉正在将军的 e4 黑车。',
        successNote: '最漂亮的解将方式！化解将军时，先看看能不能顺手吃掉对方将军的棋子。',
        fen: '4k3/8/8/8/4r3/8/2B5/4K3 w - - 0 1',
        arrows: [{ from: 'c2', to: 'e4', tone: 'guide' }],
        validate: (_prev, move) => {
          if (move.piece.type === 'b' && toAlgebraic(move.to) === 'e4') {
            return { ok: true };
          }
          return {
            ok: false,
            feedback: '虽然这样躲开了将军，但用 c2 白象直接吃掉 e4 黑车更赚！再试试。',
          };
        },
      },
      {
        id: 'c4-checkmate',
        moduleIndex: 3,
        title: '将死（Checkmate）：底线绝杀',
        concept: '当对手国王被将军，且「逃、挡、吃」全都不行时，就是将死，你立刻赢得比赛！',
        task: '黑王被自己三个小兵困在底线，将 d1 白车一冲到底走到 d8 完成将死！',
        hint: '把白车从 d1 直线推到最顶排 d8。',
        successNote: 'Checkmate！这就是大名鼎鼎的「底线杀」，自己平时也要记得给国王留个透气窗。',
        fen: '6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1',
        arrows: [{ from: 'd1', to: 'd8', tone: 'guide' }],
        validate: (_prev, _move, next) => {
          if (getGameStatus(next) === 'checkmate') {
            return { ok: true };
          }
          return {
            ok: false,
            feedback: '把白车直冲到 d8，就能让黑王无处可逃、一步将死！',
          };
        },
      },
      {
        id: 'c4-stalemate',
        moduleIndex: 3,
        title: '警惕「逼和（Stalemate）」陷阱',
        concept: '如果轮到对方走棋，对方国王【没被将军】却无任何合法步可走，比赛会判为和棋！',
        task: '千万别走 Qg6 造成逼和！请将白后走到 g7（由白王保护），一步将死黑王。',
        hint: '走到 g7 既紧贴黑王将军，又有 f6 白王在身后保护，黑王不能吃也逃不掉。',
        successNote: '太机智了！优势很大时，走每一步都要确认：是不是在将军，别把必胜下成逼和。',
        fen: '7k/8/5K2/8/8/8/6Q1/8 w - - 0 1',
        arrows: [{ from: 'g2', to: 'g7', tone: 'guide' }],
        validate: (_prev, _move, next) => {
          const status = getGameStatus(next);
          if (status === 'checkmate') {
            return { ok: true };
          }
          if (status === 'stalemate') {
            return {
              ok: false,
              feedback: '哎呀，这就是「逼和」陷阱！黑王没被将军却无路可走，白白平局了。试试走到 g7 直接将军！',
            };
          }
          return {
            ok: false,
            feedback: '差一点！让白后走到 g7，借助白王保护一步将死黑王。',
          };
        },
      },
    ],
  },
  {
    index: 4,
    title: '第 5 节 · 开局原则与毕业绝杀',
    subtitle: '掌握开局黄金三原则，完成经典四步杀考题',
    minutes: 4,
    steps: [
      {
        id: 'c5-opening',
        moduleIndex: 4,
        title: '开局三原则：占中心、快出子、早易位',
        concept: '开局不要只顾着瞎推边兵，应尽快把马和象调出来控制中心，并早日王车易位保护国王。',
        task: '白兵已占领中心 e4，请跳出白马 g1 → f3，顺势攻击黑方中心兵 e5！',
        hint: '把右下方的白马从 g1 跳到 f3（或把白象从 f1 调到 c4 也是好棋）。',
        successNote: '教科书般的开局！马到 f3 既控制中心，又为下一步王车易位腾出了通道。',
        fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
        arrows: [{ from: 'g1', to: 'f3', tone: 'guide' }],
        validate: (_prev, move) => {
          const dest = toAlgebraic(move.to);
          if (
            (move.piece.type === 'n' && (dest === 'f3' || dest === 'c3')) ||
            (move.piece.type === 'b' && dest === 'c4')
          ) {
            return { ok: true };
          }
          return {
            ok: false,
            feedback: '开局优先出动马或象！试试把白马从 g1 跳到 f3。',
          };
        },
      },
      {
        id: 'c5-mate-in-1',
        moduleIndex: 4,
        title: '毕业实战考：后象联手一击将杀',
        concept: '开局时对方国王身旁的 f7 格只有国王一个人保护，是最薄弱的软肋。',
        task: '你的白象 c4 和白后 f3 同时瞄准了 f7，请用白后吃掉 f7 完成毕业绝杀！',
        hint: '选中 f3 的白后，向上直扑吃掉 f7 黑兵，白象会在 c4 为你保驾护航。',
        successNote: '恭喜完成全部 5 节国际象棋核心课程！你已经完全掌握了国际象棋规则，现在去实战场下第一盘吧！',
        fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
        arrows: [
          { from: 'c4', to: 'f7', tone: 'accent' },
          { from: 'f3', to: 'f7', tone: 'guide' },
        ],
        validate: (_prev, _move, next) => {
          if (getGameStatus(next) === 'checkmate') {
            return { ok: true };
          }
          return {
            ok: false,
            feedback: '再仔细看看 f7 格：白后直扑 f7 吃兵，黑王能吃你的皇后吗？',
          };
        },
      },
    ],
  },
];

export const ALL_CHESS_STEPS: ChessLessonStep[] = CHESS_MODULES.flatMap((m) => m.steps);

export function evaluateStepMove(
  step: ChessLessonStep,
  prevState: ChessState,
  move: ChessMove,
  remainingTargets: SquareCoord[]
): {
  status: 'complete' | 'progress' | 'retry';
  nextState: ChessState;
  nextTargets: SquareCoord[];
  feedback?: string;
} {
  const rawNext = applyMove(prevState, move);

  if (step.multiStepCollect && remainingTargets.length > 0) {
    const hitIndex = remainingTargets.findIndex((t) => sameSquare(t, move.to));
    if (hitIndex === -1) {
      return {
        status: 'retry',
        nextState: prevState,
        nextTargets: remainingTargets,
        feedback: `试试直接走到高亮星标格 ${toAlgebraic(remainingTargets[0])} 哦！`,
      };
    }

    const nextTargets = remainingTargets.filter((_, idx) => idx !== hitIndex);
    // Keep white's turn if more stars remain so the learner moves fluidly
    const adjustedNext: ChessState =
      nextTargets.length > 0 ? { ...rawNext, turn: 'w' } : rawNext;

    if (nextTargets.length === 0) {
      return {
        status: 'complete',
        nextState: adjustedNext,
        nextTargets: [],
        feedback: step.successNote,
      };
    }
    return {
      status: 'progress',
      nextState: adjustedNext,
      nextTargets,
      feedback: `很棒！接着走向下一个目标格 ${toAlgebraic(nextTargets[0])}。`,
    };
  }

  if (step.validate) {
    const res = step.validate(prevState, move, rawNext);
    if (res.ok) {
      return {
        status: 'complete',
        nextState: rawNext,
        nextTargets: [],
        feedback: step.successNote,
      };
    }
    return {
      status: 'retry',
      nextState: prevState,
      nextTargets: remainingTargets,
      feedback: res.feedback ?? '换个位置再试一次，你离正确答案很近了！',
    };
  }

  return {
    status: 'complete',
    nextState: rawNext,
    nextTargets: [],
    feedback: step.successNote,
  };
}

export function getInitialTargetsForStep(step: ChessLessonStep): SquareCoord[] {
  return (step.targetSquares ?? []).map(fromAlgebraic);
}
