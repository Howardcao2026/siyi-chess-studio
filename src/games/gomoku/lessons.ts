import {
  checkBlackForbidden,
  createGomokuStateFromStones,
  evaluatePointPatterns,
  GomokuState,
  GridPoint,
  playGomokuMove,
  samePoint,
  StoneColor,
} from './engine';

export interface GomokuLessonStep {
  id: string;
  moduleIndex: number;
  title: string;
  concept: string;
  task: string;
  hint: string;
  successNote: string;
  stones: { row: number; col: number; color: StoneColor }[];
  turn: StoneColor;
  renjuForbidden?: boolean;
  guidePoints?: GridPoint[];
  dangerPoints?: GridPoint[];
  forbiddenPreviewPoints?: GridPoint[];
  validate: (
    prev: GomokuState,
    point: GridPoint,
    next: GomokuState | null,
    forbiddenHit?: string | null
  ) => { ok: boolean; feedback?: string };
}

export interface GomokuModule {
  index: number;
  title: string;
  subtitle: string;
  minutes: number;
  steps: GomokuLessonStep[];
}

export const GOMOKU_MODULES: GomokuModule[] = [
  {
    index: 0,
    title: '第 1 节 · 连珠成胜',
    subtitle: '认识交叉点落子与横、竖、斜五子连珠',
    minutes: 3,
    steps: [
      {
        id: 'gm1-horizontal',
        moduleIndex: 0,
        title: '五子连珠：横向一击制胜',
        concept: '五子棋下在横线与竖线的「交叉点」上，黑棋先行。谁先在横、竖或斜方向连成 5 颗同色棋子就获胜！',
        task: '黑棋已经有 4 颗横排连在一起，请补上第 5 颗黑子赢得胜利。',
        hint: '点在中间横排 4 颗黑子的左端或右端空交叉点（H8 右侧或左侧）。',
        successNote: '连成五子！这就是五子棋最核心的胜利条件。',
        stones: [
          { row: 7, col: 5, color: 'b' },
          { row: 7, col: 6, color: 'b' },
          { row: 7, col: 7, color: 'b' },
          { row: 7, col: 8, color: 'b' },
          { row: 6, col: 6, color: 'w' },
          { row: 6, col: 7, color: 'w' },
          { row: 8, col: 7, color: 'w' },
        ],
        turn: 'b',
        guidePoints: [{ row: 7, col: 9 }, { row: 7, col: 4 }],
        validate: (_prev, _pt, next) =>
          next?.winner === 'b'
            ? { ok: true }
            : { ok: false, feedback: '试试把黑子落在 4 颗连珠的左边或右边端点！' },
      },
      {
        id: 'gm1-diagonal',
        moduleIndex: 0,
        title: '斜向连五：别忽略对角线',
        concept: '很多初学者只盯横竖，其实斜线上的五子连珠同样算赢，而且常常更隐蔽！',
        task: '仔细观察斜线，帮黑棋补上中间缺口，完成斜向五子连珠。',
        hint: '在斜排黑子中间唯一的空交叉点（H8 天元位置）落子！',
        successNote: '火眼金睛！养成同时扫视「横、竖、左斜、右斜」四个方向的习惯。',
        stones: [
          { row: 5, col: 5, color: 'b' },
          { row: 6, col: 6, color: 'b' },
          { row: 8, col: 8, color: 'b' },
          { row: 9, col: 9, color: 'b' },
          { row: 7, col: 5, color: 'w' },
          { row: 7, col: 6, color: 'w' },
          { row: 5, col: 8, color: 'w' },
          { row: 6, col: 8, color: 'w' },
        ],
        turn: 'b',
        guidePoints: [{ row: 7, col: 7 }],
        validate: (_prev, _pt, next) =>
          next?.winner === 'b'
            ? { ok: true }
            : { ok: false, feedback: '看看从左上到右下的斜线，中间正缺一颗关键子！' },
      },
    ],
  },
  {
    index: 1,
    title: '第 2 节 · 进攻基石：活三与冲四',
    subtitle: '学会制造对手挡不住的「活三」与逼迫防守的「冲四」',
    minutes: 5,
    steps: [
      {
        id: 'gm2-live-three',
        moduleIndex: 1,
        title: '造出「活三」：两端畅通的威胁',
        concept: '三颗连在一起、而且两头都没有对手堵住的棋叫「活三」——下一手就能变成无解的「活四」，对手必须来挡！',
        task: '白棋封住了右边，请帮黑棋向左延伸，造出一个两端都空旷的「活三」。',
        hint: '落子在 (7, 5)——往空旷的左侧延伸成三连，这样两头都没被白棋挡住！',
        successNote: '太棒了！活三就像进攻号角，能让对手被迫跟着你的节奏走。',
        stones: [
          { row: 7, col: 6, color: 'b' },
          { row: 7, col: 7, color: 'b' },
          { row: 7, col: 9, color: 'w' },
          { row: 6, col: 8, color: 'w' },
        ],
        turn: 'b',
        guidePoints: [{ row: 7, col: 5 }],
        validate: (prev, pt) => {
          const evalRes = evaluatePointPatterns(prev.board, pt, 'b');
          if (evalRes.liveThrees >= 1) return { ok: true };
          return {
            ok: false,
            feedback: '如果下在右边就被白棋贴着挡成「眠三」了，试试往左边开阔处落子造「活三」！',
          };
        },
      },
      {
        id: 'gm2-live-four',
        moduleIndex: 1,
        title: '无解的「活四」：两头都能成五',
        concept: '四颗连珠且两头都是空位叫「活四」。对手一次只能堵一头，下一手你必从另一头连五获胜！',
        task: '现在黑棋已有活三，请再添一子直接走出所向披靡的「活四」。',
        hint: '在三颗黑子的左端或右端紧邻位置落子，形成两头空的四连。',
        successNote: '漂亮！只要走出活四，胜利就稳稳装进口袋啦。',
        stones: [
          { row: 7, col: 6, color: 'b' },
          { row: 7, col: 7, color: 'b' },
          { row: 7, col: 8, color: 'b' },
          { row: 5, col: 6, color: 'w' },
          { row: 5, col: 7, color: 'w' },
          { row: 9, col: 8, color: 'w' },
        ],
        turn: 'b',
        guidePoints: [{ row: 7, col: 5 }, { row: 7, col: 9 }],
        validate: (prev, pt) => {
          const evalRes = evaluatePointPatterns(prev.board, pt, 'b');
          if (evalRes.liveFours >= 1) return { ok: true };
          return {
            ok: false,
            feedback: '在三颗横排黑子的紧邻左侧或右侧落子，就能变出两头无挡的「活四」！',
          };
        },
      },
    ],
  },
  {
    index: 2,
    title: '第 3 节 · 必胜绝杀：双活三与四三杀',
    subtitle: '找到两条进攻线的交叉急所，让对手顾此失彼',
    minutes: 5,
    steps: [
      {
        id: 'gm3-double-three',
        moduleIndex: 2,
        title: '双活三：左右开弓的绝杀',
        concept: '单条活三容易被堵，但如果你一子落下，同时在两个方向形成「活三」，对手只能挡住一边，另一边就必胜！',
        task: '找出横线与竖线的交汇急所，一子落下同时走出「双活三」！',
        hint: '把黑子落在横排两子与竖排两子的正交点 (7, 7) 上！',
        successNote: '神来之笔！五子棋高手的秘密就是「一子多用」，同时制造两个威胁。',
        stones: [
          { row: 7, col: 5, color: 'b' },
          { row: 7, col: 6, color: 'b' },
          { row: 5, col: 7, color: 'b' },
          { row: 6, col: 7, color: 'b' },
          { row: 5, col: 5, color: 'w' },
          { row: 9, col: 9, color: 'w' },
          { row: 4, col: 9, color: 'w' },
        ],
        turn: 'b',
        guidePoints: [{ row: 7, col: 7 }],
        validate: (prev, pt) => {
          const evalRes = evaluatePointPatterns(prev.board, pt, 'b');
          if (evalRes.liveThrees >= 2) return { ok: true };
          return {
            ok: false,
            feedback: '找一找横向两黑子与纵向两黑子相交的那个交叉点！',
          };
        },
      },
      {
        id: 'gm3-four-three',
        moduleIndex: 2,
        title: '四三杀：最强连击组合',
        concept: '一子落下同时形成「一个冲四 + 一个活三」，对手必须立刻去堵你的冲四，你紧接着就把活三变成活四赢下比赛！',
        task: '白棋挡住了你的一边，请在交叉急所落子，打出无解的「四三杀」！',
        hint: '落在 (7, 7)：横着变成冲四（右侧有白子挡着），竖着同时变成活三！',
        successNote: '教科书级「四三杀」！不管自由规则还是专业比赛，四三杀都是绝对的必胜杀招。',
        stones: [
          { row: 7, col: 5, color: 'b' },
          { row: 7, col: 6, color: 'b' },
          { row: 7, col: 8, color: 'b' },
          { row: 7, col: 9, color: 'w' },
          { row: 6, col: 7, color: 'b' },
          { row: 8, col: 7, color: 'b' },
          { row: 5, col: 9, color: 'w' },
          { row: 9, col: 5, color: 'w' },
        ],
        turn: 'b',
        guidePoints: [{ row: 7, col: 7 }],
        validate: (prev, pt) => {
          const evalRes = evaluatePointPatterns(prev.board, pt, 'b');
          if (evalRes.rushFours >= 1 && evalRes.liveThrees >= 1) return { ok: true };
          return {
            ok: false,
            feedback: '把黑子放在 (7, 7) 的交叉中心，同时补齐横向冲四与纵向活三！',
          };
        },
      },
    ],
  },
  {
    index: 3,
    title: '第 4 节 · 攻守兼备：识破危局',
    subtitle: '先防对手致命四连与活三，再伺机反击',
    minutes: 4,
    steps: [
      {
        id: 'gm4-block-four',
        moduleIndex: 3,
        title: '紧急救援：堵住对手冲四',
        concept: '下棋不能只看自己！对手已经连成 4 颗子（冲四）时，哪怕你手里有活三，也必须第一时间先堵住对手！',
        task: '白棋斜线已经 4 颗连珠，下一步就要赢了！快找出唯一防守点堵住它。',
        hint: '看红色危险提示点——白棋斜排的下端已被黑子挡住，快堵住左上端点 (4, 5)！',
        successNote: '惊险化解！记住口诀：「见四必堵，见活三速防」。',
        stones: [
          { row: 5, col: 6, color: 'w' },
          { row: 6, col: 7, color: 'w' },
          { row: 7, col: 8, color: 'w' },
          { row: 8, col: 9, color: 'w' },
          { row: 9, col: 10, color: 'b' },
          { row: 7, col: 5, color: 'b' },
          { row: 7, col: 6, color: 'b' },
          { row: 7, col: 7, color: 'b' },
        ],
        turn: 'b',
        dangerPoints: [{ row: 4, col: 5 }],
        validate: (_prev, pt) =>
          samePoint(pt, { row: 4, col: 5 })
            ? { ok: true }
            : { ok: false, feedback: '白棋斜线已经有 4 颗子了！必须立刻堵住左上角的 (4, 5) 才不会输。' },
      },
      {
        id: 'gm4-counter-block',
        moduleIndex: 3,
        title: '防中带攻：堵住活三同时连出自己的线',
        concept: '最聪明的防守，是在堵住对手「活三」的两个端点里，选那个【同时帮自己连成进攻线】的一边！',
        task: '白棋横排有活三，左右两头都能挡，请选出既堵白棋、又能让黑棋自己连出活三的妙手！',
        hint: '比较左边 (7, 5) 和右边 (7, 9)：下在左边 (7, 5) 还能顺手和竖排两颗黑子连成活三！',
        successNote: '一举两得！防守顺带反击，这就是高手下棋省步数的秘诀。',
        stones: [
          { row: 7, col: 6, color: 'w' },
          { row: 7, col: 7, color: 'w' },
          { row: 7, col: 8, color: 'w' },
          { row: 5, col: 5, color: 'b' },
          { row: 6, col: 5, color: 'b' },
          { row: 9, col: 7, color: 'b' },
        ],
        turn: 'b',
        guidePoints: [{ row: 7, col: 5 }],
        dangerPoints: [{ row: 7, col: 5 }, { row: 7, col: 9 }],
        validate: (prev, pt) => {
          if (samePoint(pt, { row: 7, col: 5 })) return { ok: true };
          if (samePoint(pt, { row: 7, col: 9 })) {
            return {
              ok: false,
              feedback: '右边确实挡住了白棋，但如果挡在左边 (7, 5)，还能顺手把自己竖排连成「活三」，再试试！',
            };
          }
          const def = evaluatePointPatterns(prev.board, pt, 'w');
          if (def.liveFours === 0) {
            return { ok: false, feedback: '白棋横排正准备变活四呢，快去堵住它的左端 (7, 5)！' };
          }
          return { ok: false, feedback: '试试落在左边交点 (7, 5)，既防又攻！' };
        },
      },
    ],
  },
  {
    index: 4,
    title: '第 5 节 · 禁手冷知识（进阶了解）',
    subtitle: '了解专业规则中限制黑棋先手优势的「禁手」概念',
    minutes: 3,
    steps: [
      {
        id: 'gm5-overline',
        moduleIndex: 4,
        title: '趣味冷知识：黑棋「长连禁手」',
        concept: '黑棋先下优势很大，所以专业比赛规定黑棋不能走出「长连（6 颗及以上）」「双活三」或「双四」，否则判负；白棋无禁手！',
        task: '下在红叉处会连成 6 颗（长连禁手），请避开禁手，落在外侧合法点完成恰好 5 连！',
        hint: '落在红叉 (7, 8) 会把左右连成 6 颗触发禁手；改落到最左侧绿点 (7, 3)，就能恰好连成 5 颗获胜！',
        successNote: '恭喜通关全部五子棋课程！实战场默认采用轻松的「自由规则」，你也可以随时在设置里开启「黑棋禁手」挑战专业规则。',
        stones: [
          { row: 7, col: 4, color: 'b' },
          { row: 7, col: 5, color: 'b' },
          { row: 7, col: 6, color: 'b' },
          { row: 7, col: 7, color: 'b' },
          { row: 7, col: 9, color: 'b' },
          { row: 5, col: 6, color: 'w' },
          { row: 5, col: 7, color: 'w' },
          { row: 9, col: 6, color: 'w' },
        ],
        turn: 'b',
        renjuForbidden: true,
        forbiddenPreviewPoints: [{ row: 7, col: 8 }],
        guidePoints: [{ row: 7, col: 3 }],
        validate: (_prev, _pt, next, forbiddenHit) => {
          if (forbiddenHit === 'overline') {
            return {
              ok: false,
              feedback: '抓到啦！落在 (7, 8) 会把左右连成 6 颗黑子，触发「长连禁手」！快改落到最左侧 (7, 3) 连成恰好 5 颗！',
            };
          }
          if (next?.winner === 'b') return { ok: true };
          return {
            ok: false,
            feedback: '落到最左侧 (7, 3)，就能恰好连成 5 颗黑子而不触发长连禁手！',
          };
        },
      },
    ],
  },
];

export const ALL_GOMOKU_STEPS: GomokuLessonStep[] = GOMOKU_MODULES.flatMap((m) => m.steps);

export function createStateForGomokuStep(step: GomokuLessonStep): GomokuState {
  return createGomokuStateFromStones(step.stones, step.turn, Boolean(step.renjuForbidden));
}

export function evaluateGomokuStepMove(
  step: GomokuLessonStep,
  prevState: GomokuState,
  point: GridPoint
): {
  status: 'complete' | 'retry';
  nextState: GomokuState;
  feedback: string;
} {
  if (prevState.renjuForbidden && prevState.turn === 'b') {
    const forbidden = checkBlackForbidden(prevState.board, point);
    if (forbidden) {
      const res = step.validate(prevState, point, null, forbidden);
      return {
        status: 'retry',
        nextState: prevState,
        feedback: res.feedback ?? '这个点触发了黑棋禁手，换个位置试试！',
      };
    }
  }

  const played = playGomokuMove(prevState, point);
  if (!played.ok) {
    return {
      status: 'retry',
      nextState: prevState,
      feedback: '请选择空的交叉点落子。',
    };
  }

  const check = step.validate(prevState, point, played.next, null);
  if (check.ok) {
    return {
      status: 'complete',
      nextState: played.next,
      feedback: step.successNote,
    };
  }
  return {
    status: 'retry',
    nextState: prevState,
    feedback: check.feedback ?? '再仔细看看棋盘上的连线，换个位置试试！',
  };
}
