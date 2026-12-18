import {
  createGoStateFromStones,
  getGroupAndLiberties,
  GoColor,
  GoPoint,
  GoState,
  playGoMove,
  sameGoPoint,
} from './engine';

export interface GoLessonStep {
  id: string;
  moduleIndex: number;
  title: string;
  concept: string;
  task: string;
  hint: string;
  successNote: string;
  stones: { row: number; col: number; color: GoColor }[];
  turn: GoColor;
  koPoint?: GoPoint | null;
  guidePoints?: GoPoint[];
  forbiddenPoints?: GoPoint[];
  showLiberties?: boolean;
  showTerritoryPreview?: boolean;
  validate: (
    prev: GoState,
    pt: GoPoint,
    next: GoState | null,
    capturedCount: number,
    errorReason?: string
  ) => { ok: boolean; feedback?: string };
}

export interface GoModule {
  index: number;
  title: string;
  subtitle: string;
  minutes: number;
  steps: GoLessonStep[];
}

export const GO_MODULES: GoModule[] = [
  {
    index: 0,
    title: '第 1 节 · 呼吸与「气」',
    subtitle: '认识棋子的呼吸孔「气」，体会角、边、中腹的差异',
    minutes: 4,
    steps: [
      {
        id: 'go1-liberties',
        moduleIndex: 0,
        title: '棋子的生命线：什么是「气」？',
        concept: '棋子上下左右紧邻的空交叉点叫「气」。中腹一子有 4 气，边上只有 3 气，角上只有 2 气！',
        task: '看盘面数字：角上的白子只有 2 口气，把黑子紧贴它落下去，把它的气减少到 1 口（叫「打吃」）！',
        hint: '落子在左上角白子 (0, 0) 的右侧 (0, 1) 或下方 (1, 0)，就能把白子逼到只剩 1 气！',
        successNote: '太棒了！当棋子被逼到只剩最后 1 口气时，围棋里叫做「打吃（叫吃）」。',
        stones: [
          { row: 0, col: 0, color: 'w' },
          { row: 4, col: 4, color: 'b' },
          { row: 0, col: 4, color: 'b' },
        ],
        turn: 'b',
        showLiberties: true,
        guidePoints: [{ row: 0, col: 1 }, { row: 1, col: 0 }],
        validate: (_prev, _pt, next) => {
          if (!next) return { ok: false };
          const grp = getGroupAndLiberties(next.board, { row: 0, col: 0 });
          if (grp.liberties.length === 1) return { ok: true };
          return {
            ok: false,
            feedback: '把黑子紧贴在左上角白子 (0, 0) 的右边或下边，才能紧掉它的一口气哦！',
          };
        },
      },
      {
        id: 'go1-capture-one',
        moduleIndex: 0,
        title: '提子：堵住最后一口气',
        concept: '只要把对手棋子的最后一口气彻底堵死，对手的棋子就会因为无法呼吸被立刻「提走」！',
        task: '中间的白子已被三面合围、只剩 1 口气，落下黑子将它干脆利落地提吃掉！',
        hint: '落子在白子下方唯一的空点 (5, 4)，堵死最后一口气！',
        successNote: '清脆提子！没有气的棋子必须立刻从棋盘上拿走。',
        stones: [
          { row: 4, col: 4, color: 'w' },
          { row: 3, col: 4, color: 'b' },
          { row: 4, col: 3, color: 'b' },
          { row: 4, col: 5, color: 'b' },
        ],
        turn: 'b',
        showLiberties: true,
        guidePoints: [{ row: 5, col: 4 }],
        validate: (_prev, _pt, _next, capturedCount) =>
          capturedCount >= 1
            ? { ok: true }
            : { ok: false, feedback: '点在白子正下方的空交叉点 (5, 4)，堵死它最后一口气！' },
      },
    ],
  },
  {
    index: 1,
    title: '第 2 节 · 提吃整块与逃跑',
    subtitle: '相连棋子共呼吸，学会成片提吃与长气逃生',
    minutes: 5,
    steps: [
      {
        id: 'go2-capture-group',
        moduleIndex: 1,
        title: '手拉手共呼吸：一整块一起提',
        concept: '上下左右直接相连的同色棋子会融为一体、共享所有的气。堵死整块棋的最后一口气，就能一网打尽！',
        task: '这两颗相连的白子只剩最后 1 口气了，落下一子将它们整块全部提走！',
        hint: '点击右边最后的出口 (4, 6)，一口气提吃两颗白子！',
        successNote: '一网打尽！记住：斜着挨着的棋子不算相连，只有横竖紧贴才算连成一块。',
        stones: [
          { row: 4, col: 4, color: 'w' },
          { row: 4, col: 5, color: 'w' },
          { row: 3, col: 4, color: 'b' },
          { row: 3, col: 5, color: 'b' },
          { row: 5, col: 4, color: 'b' },
          { row: 5, col: 5, color: 'b' },
          { row: 4, col: 3, color: 'b' },
        ],
        turn: 'b',
        showLiberties: true,
        guidePoints: [{ row: 4, col: 6 }],
        validate: (_prev, _pt, _next, capturedCount) =>
          capturedCount === 2
            ? { ok: true }
            : { ok: false, feedback: '堵住白棋右边最后的空口 (4, 6)，把两颗白子一起提掉！' },
      },
      {
        id: 'go2-escape',
        moduleIndex: 1,
        title: '虎口逃生：长气自救',
        concept: '当自己的棋子只剩 1 气被「打吃」时，如果朝开阔处向外长出一颗相连的棋子，气数就会瞬间增加！',
        task: '你的中央黑子正被白棋打吃（只剩 1 气），赶紧向下延伸长出一子，把 1 气变成 3 气逃出去！',
        hint: '落子在中央黑子下方的唯一空口 (5, 4)，立刻从 1 气变成 3 气！',
        successNote: '成功突围！从 1 气瞬间涨到 3 气，白棋再也抓不住你啦。',
        stones: [
          { row: 4, col: 4, color: 'b' },
          { row: 3, col: 4, color: 'w' },
          { row: 4, col: 3, color: 'w' },
          { row: 4, col: 5, color: 'w' },
        ],
        turn: 'b',
        showLiberties: true,
        guidePoints: [{ row: 5, col: 4 }],
        validate: (_prev, _pt, next) => {
          if (!next) return { ok: false };
          const grp = getGroupAndLiberties(next.board, { row: 4, col: 4 });
          if (grp.liberties.length >= 3) return { ok: true };
          return {
            ok: false,
            feedback: '把黑子落到下方空口 (5, 4)，和被困黑子手拉手长出新气！',
          };
        },
      },
    ],
  },
  {
    index: 2,
    title: '第 3 节 · 禁入点与打劫',
    subtitle: '掌握围棋两大铁律：不能自杀与打劫规则',
    minutes: 4,
    steps: [
      {
        id: 'go3-suicide-vs-capture',
        moduleIndex: 2,
        title: '铁律 1：禁入点 vs 反提解禁',
        concept: '下进去立刻没气且提不到敌子的位置叫「禁入点」（禁止自杀）；但如果落子瞬间能把对手提走，就能化险为夷！',
        task: '左边红叉是禁入点（试着点点看），而右边绿点虽然被白棋围着，但落下去能反提白棋——请点右侧完成反提！',
        hint: '左侧 (2, 1) 是自杀禁入点下不进去；点击右侧 (2, 6)，一举反提白子！',
        successNote: '妙不可言！这就是围棋的辩证法：「能提子就不是自杀」。',
        stones: [
          // Left true suicide point at (2, 1)
          { row: 1, col: 1, color: 'w' },
          { row: 3, col: 1, color: 'w' },
          { row: 2, col: 0, color: 'w' },
          { row: 2, col: 2, color: 'w' },
          // Right legal counter-capture at (2, 6)
          { row: 2, col: 5, color: 'w' },
          { row: 1, col: 5, color: 'b' },
          { row: 3, col: 5, color: 'b' },
          { row: 2, col: 4, color: 'b' },
          { row: 1, col: 6, color: 'w' },
          { row: 3, col: 6, color: 'w' },
          { row: 2, col: 7, color: 'w' },
        ],
        turn: 'b',
        showLiberties: true,
        forbiddenPoints: [{ row: 2, col: 1 }],
        guidePoints: [{ row: 2, col: 6 }],
        validate: (_prev, _pt, _next, capturedCount, errorReason) => {
          if (errorReason === 'suicide') {
            return {
              ok: false,
              feedback: '没错，左边红叉就是「禁入点」——落下去零气又提不到白子！现在去点右边绿点 (2, 6) 体验反提！',
            };
          }
          if (capturedCount >= 1) return { ok: true };
          return {
            ok: false,
            feedback: '点击右侧被白棋包围的绿点 (2, 6)，落子瞬间就能反提掉白子！',
          };
        },
      },
      {
        id: 'go3-ko',
        moduleIndex: 2,
        title: '铁律 2：打劫（Ko）不能立刻提回',
        concept: '如果双方你提我一子、我立刻提回你一子，棋局会无限循环！所以打劫时【不能立刻提回】，必须先在别处下一手「寻劫材」！',
        task: '白棋刚刚提掉你的劫子（红叉处本回合禁入）。请先去下方绿点打吃白棋当「劫材」，下回合就能提回劫争！',
        hint: '红叉 (4, 4) 本回合被打劫规则锁住；先点击下方 (7, 4) 打吃白子寻找劫材！',
        successNote: '完全掌握「打劫」！先在别处制造威胁（寻劫材），等对手去救时，你就能回来提劫了。',
        stones: [
          // Classic Ko shape around (4, 4) where White just captured Black at (4, 4) via (4, 5)
          { row: 3, col: 4, color: 'w' },
          { row: 5, col: 4, color: 'w' },
          { row: 4, col: 3, color: 'w' },
          { row: 4, col: 5, color: 'w' },
          { row: 3, col: 5, color: 'b' },
          { row: 5, col: 5, color: 'b' },
          { row: 4, col: 6, color: 'b' },
          // Threat area below (ko threat)
          { row: 7, col: 5, color: 'w' },
          { row: 6, col: 5, color: 'b' },
          { row: 8, col: 5, color: 'b' },
          { row: 7, col: 6, color: 'b' },
        ],
        turn: 'b',
        koPoint: { row: 4, col: 4 },
        forbiddenPoints: [{ row: 4, col: 4 }],
        guidePoints: [{ row: 7, col: 4 }],
        validate: (_prev, _pt, _next, capturedCount, errorReason) => {
          if (errorReason === 'ko') {
            return {
              ok: false,
              feedback: '红叉处正是「打劫禁入点」，不能立刻提回！先去下方绿点 (7, 4) 提吃白子制造威胁吧！',
            };
          }
          if (capturedCount >= 1) return { ok: true };
          return {
            ok: false,
            feedback: '先避开中间打劫点，落子在下方绿点 (7, 4) 制造威胁（劫材）！',
          };
        },
      },
    ],
  },
  {
    index: 3,
    title: '第 4 节 · 活棋密码：两只真眼',
    subtitle: '懂了「两只真眼」，就迈进了围棋的大门',
    minutes: 5,
    steps: [
      {
        id: 'go4-make-two-eyes',
        moduleIndex: 3,
        title: '永恒不死：做出「两只真眼」',
        concept: '如果一块棋内部拥有两处独立的空点（两只真眼），白棋无法同时填满两处（填任一处都是自杀），这块黑棋就永远死不了！',
        task: '黑棋在角上围出一片三格大空，落在正中间把它一分为二，亲手做出「两只真眼」彻底做活！',
        hint: '把黑子落在大空正中间的绿点 (0, 1)，正好把角空隔成左右两只独立的真眼！',
        successNote: '做活成功！左边 (0, 0) 和右边 (0, 2) 成为两只独立真眼，白棋再多子也永远吃不掉这块黑棋！',
        stones: [
          { row: 1, col: 0, color: 'b' },
          { row: 1, col: 1, color: 'b' },
          { row: 1, col: 2, color: 'b' },
          { row: 1, col: 3, color: 'b' },
          { row: 0, col: 3, color: 'b' },
          // White surrounding outside
          { row: 2, col: 0, color: 'w' },
          { row: 2, col: 1, color: 'w' },
          { row: 2, col: 2, color: 'w' },
          { row: 2, col: 3, color: 'w' },
          { row: 1, col: 4, color: 'w' },
          { row: 0, col: 4, color: 'w' },
        ],
        turn: 'b',
        guidePoints: [{ row: 0, col: 1 }],
        validate: (_prev, pt) =>
          sameGoPoint(pt, { row: 0, col: 1 })
            ? { ok: true }
            : { ok: false, feedback: '落在正中间的 (0, 1)，正好把空地分成左右两只独立的真眼！' },
      },
      {
        id: 'go4-break-eye',
        moduleIndex: 3,
        title: '点杀急所：阻止对手做两只眼',
        concept: '「敌之要点即我之要点」！如果轮到你先下，抢先占住对手大空的中央急所，对手就再也做不出两只真眼了！',
        task: '轮到黑棋进攻！抢先落子占住白棋角上三格大空的正中心，破掉它的两只眼！',
        hint: '抢先点击白棋大空的正中央 (0, 1)，让白棋只剩一只眼！',
        successNote: '精准破眼！这一招在围棋里叫「点三三/点中眼」，是吃掉大龙的关键武器。',
        stones: [
          { row: 1, col: 0, color: 'w' },
          { row: 1, col: 1, color: 'w' },
          { row: 1, col: 2, color: 'w' },
          { row: 1, col: 3, color: 'w' },
          { row: 0, col: 3, color: 'w' },
          { row: 2, col: 0, color: 'b' },
          { row: 2, col: 1, color: 'b' },
          { row: 2, col: 2, color: 'b' },
          { row: 2, col: 3, color: 'b' },
          { row: 1, col: 4, color: 'b' },
          { row: 0, col: 4, color: 'b' },
        ],
        turn: 'b',
        guidePoints: [{ row: 0, col: 1 }],
        validate: (_prev, pt) =>
          sameGoPoint(pt, { row: 0, col: 1 })
            ? { ok: true }
            : { ok: false, feedback: '直接下在白棋大空正中央的 (0, 1)，彻底粉碎它做两只眼的计划！' },
      },
    ],
  },
  {
    index: 4,
    title: '第 5 节 · 围地与终局数子',
    subtitle: '理解围棋真正目标——谁围的地盘大谁就赢',
    minutes: 4,
    steps: [
      {
        id: 'go5-seal-territory',
        moduleIndex: 4,
        title: '围地思维：封口成空，看懂数子胜负',
        concept: '围棋的终极目标不是比谁吃子多，而是比【自己的棋子 + 围住的空地】谁更多！双方都觉得无处可下时连续「停一手」即终局结算。',
        task: '黑棋左侧边界只差最后一处缺口没封上！请补上绿点缺口，立刻看到整片左侧领地亮起归你所有！',
        hint: '点击边界缺口 (5, 4)，彻底封死左侧整片黑棋领地！',
        successNote: '恭喜通关全部 5 节围棋核心课程！你看，整片左侧空地瞬间归黑方所有！现在去 9×9 实战场下出你的第一盘手谈吧！',
        stones: [
          { row: 0, col: 4, color: 'b' },
          { row: 1, col: 4, color: 'b' },
          { row: 2, col: 4, color: 'b' },
          { row: 3, col: 4, color: 'b' },
          { row: 4, col: 4, color: 'b' },
          { row: 6, col: 4, color: 'b' },
          { row: 7, col: 4, color: 'b' },
          { row: 8, col: 4, color: 'b' },
          // White boundary on right
          { row: 0, col: 5, color: 'w' },
          { row: 1, col: 5, color: 'w' },
          { row: 2, col: 5, color: 'w' },
          { row: 3, col: 5, color: 'w' },
          { row: 4, col: 5, color: 'w' },
          { row: 5, col: 5, color: 'w' },
          { row: 6, col: 5, color: 'w' },
          { row: 7, col: 5, color: 'w' },
          { row: 8, col: 5, color: 'w' },
        ],
        turn: 'b',
        showTerritoryPreview: true,
        guidePoints: [{ row: 5, col: 4 }],
        validate: (_prev, pt) =>
          sameGoPoint(pt, { row: 5, col: 4 })
            ? { ok: true }
            : { ok: false, feedback: '补上 (5, 4) 的缺口，就能把整个左半边棋盘变成稳固的黑棋地盘！' },
      },
    ],
  },
];

export const ALL_GO_STEPS: GoLessonStep[] = GO_MODULES.flatMap((m) => m.steps);

export function createStateForGoStep(step: GoLessonStep): GoState {
  return createGoStateFromStones(step.stones, step.turn, 9, step.koPoint ?? null);
}

export function evaluateGoStepMove(
  step: GoLessonStep,
  prevState: GoState,
  pt: GoPoint
): {
  status: 'complete' | 'retry';
  nextState: GoState;
  feedback: string;
} {
  const res = playGoMove(prevState, pt);
  if (!res.ok) {
    const check = step.validate(prevState, pt, null, 0, res.reason);
    const defaultErr =
      res.reason === 'ko'
        ? '打劫禁入点！不能立刻提回，请先在别处下一手寻劫材。'
        : res.reason === 'suicide'
          ? '这里是零气禁入点（不能自杀），换个位置试试！'
          : '请选择空交叉点落子。';
    return {
      status: 'retry',
      nextState: prevState,
      feedback: check.feedback ?? defaultErr,
    };
  }

  const check = step.validate(prevState, pt, res.next, res.capturedCount);
  if (check.ok) {
    return { status: 'complete', nextState: res.next, feedback: step.successNote };
  }
  return {
    status: 'retry',
    nextState: prevState,
    feedback: check.feedback ?? '再观察一下棋子的气，换个位置试试！',
  };
}
