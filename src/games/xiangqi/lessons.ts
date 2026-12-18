import {
  applyXqMove,
  createXiangqiFromPieces,
  getXqStatus,
  sameXqCoord,
  XiangqiState,
  XqColor,
  XqCoord,
  XqMove,
  XqPieceType,
} from './engine';

export interface XqArrow {
  from: XqCoord;
  to: XqCoord;
  tone?: 'guide' | 'danger' | 'accent';
}

export interface XqLessonStep {
  id: string;
  moduleIndex: number;
  title: string;
  concept: string;
  task: string;
  hint: string;
  successNote: string;
  pieces: { row: number; col: number; color: XqColor; type: XqPieceType }[];
  turn: XqColor;
  arrows?: XqArrow[];
  highlightSquares?: XqCoord[];
  dangerSquares?: XqCoord[];
  validate: (prev: XiangqiState, move: XqMove, next: XiangqiState) => { ok: boolean; feedback?: string };
}

export interface XqModule {
  index: number;
  title: string;
  subtitle: string;
  minutes: number;
  steps: XqLessonStep[];
}

export const XIANGQI_MODULES: XqModule[] = [
  {
    index: 0,
    title: '第 1 节 · 宫中守卫（帅、仕、相）',
    subtitle: '认识九宫、楚河汉界，避开「塞象眼」',
    minutes: 4,
    steps: [
      {
        id: 'xq1-advisor',
        moduleIndex: 0,
        title: '九宫贴身护卫：帥与仕',
        concept: '帥（將）只能在九宫格内直走一格；仕（士）是贴身护卫，只能在九宫内走斜线一格保护主帅。',
        task: '黑卒冲进了红方九宫！请用底线的红「仕」斜走一步，吃掉中间的黑卒。',
        hint: '选中 (9, 3) 的红「仕」，斜向上走到九宫中心 (8, 4) 吃掉黑卒。',
        successNote: '漂亮！仕虽然离不开九宫，却是最忠诚的近身护卫。',
        pieces: [
          { row: 0, col: 4, color: 'b', type: 'k' },
          { row: 9, col: 5, color: 'r', type: 'k' },
          { row: 9, col: 3, color: 'r', type: 'a' },
          { row: 8, col: 4, color: 'b', type: 'p' },
        ],
        turn: 'r',
        arrows: [{ from: { row: 9, col: 3 }, to: { row: 8, col: 4 }, tone: 'guide' }],
        validate: (_prev, move) =>
          move.piece.type === 'a' && sameXqCoord(move.to, { row: 8, col: 4 })
            ? { ok: true }
            : { ok: false, feedback: '试试让红「仕」沿九宫斜线吃掉中心 (8, 4) 的黑卒！' },
      },
      {
        id: 'xq1-elephant',
        moduleIndex: 0,
        title: '飞相走田字，小心「塞象眼」',
        concept: '相（象）走「田字」对角线，且不能过楚河汉界；如果田字正中心有棋子挡住（塞象眼），就不能往那个方向飞！',
        task: '右上角田字心被黑卒塞住了象眼，请往左上方飞相，吃掉河边的黑卒！',
        hint: '红「相」在 (7, 4)，右上象眼 (6, 5) 被黑卒堵住，点击左上方 (5, 2) 飞相吃卒！',
        successNote: '记住啦！「相飞田，不过河，塞象眼就飞不过去」。',
        pieces: [
          { row: 0, col: 3, color: 'b', type: 'k' },
          { row: 9, col: 5, color: 'r', type: 'k' },
          { row: 7, col: 4, color: 'r', type: 'e' },
          { row: 6, col: 5, color: 'b', type: 'p' },
          { row: 5, col: 6, color: 'b', type: 'p' },
          { row: 5, col: 2, color: 'b', type: 'p' },
        ],
        turn: 'r',
        dangerSquares: [{ row: 6, col: 5 }],
        arrows: [{ from: { row: 7, col: 4 }, to: { row: 5, col: 2 }, tone: 'guide' }],
        validate: (_prev, move) =>
          move.piece.type === 'e' && sameXqCoord(move.to, { row: 5, col: 2 })
            ? { ok: true }
            : { ok: false, feedback: '右上角被红框黑卒「塞象眼」啦，飞向左上角 (5, 2) 吃卒！' },
      },
    ],
  },
  {
    index: 1,
    title: '第 2 节 · 车炮纵横',
    subtitle: '掌握最强主力「車」与隔山打牛的「炮」',
    minutes: 5,
    steps: [
      {
        id: 'xq2-rook',
        moduleIndex: 1,
        title: '一车十子寒：横竖直线主宰',
        concept: '「車」和中国象棋里的主力坦克一样，横竖直线畅通无阻，想走几格就走几格，价值最高！',
        task: '用红「車」沿直线长驱直入，吃掉河对岸的黑「馬」。',
        hint: '选中左下方的红「車」(7, 2)，沿竖线一路向上直吃 (2, 2) 的黑「馬」。',
        successNote: '势如破竹！实战中尽早把双车开出来，就能抢占主动权。',
        pieces: [
          { row: 0, col: 4, color: 'b', type: 'k' },
          { row: 9, col: 5, color: 'r', type: 'k' },
          { row: 7, col: 2, color: 'r', type: 'r' },
          { row: 2, col: 2, color: 'b', type: 'h' },
        ],
        turn: 'r',
        arrows: [{ from: { row: 7, col: 2 }, to: { row: 2, col: 2 }, tone: 'guide' }],
        validate: (_prev, move) =>
          move.piece.type === 'r' && sameXqCoord(move.to, { row: 2, col: 2 })
            ? { ok: true }
            : { ok: false, feedback: '用红「車」直冲上去吃掉对岸的黑「馬」！' },
      },
      {
        id: 'xq2-cannon',
        moduleIndex: 1,
        title: '炮打隔山：必须隔恰好一颗子吃子',
        concept: '「炮」平时像车一样走直线；但吃子时必须隔着【恰好一颗棋子】（炮架，红黑不限）翻过去打！',
        task: '中间正好有一颗黑卒充当炮架，请用红「炮」隔山打掉后方的黑「車」！',
        hint: '选中 (7, 4) 的红「炮」，直接点击最上方 (1, 4) 的黑「車」翻山吃子！',
        successNote: '太酷了！记住：炮空走不能翻山，吃子必须翻且仅翻一座山。',
        pieces: [
          { row: 0, col: 3, color: 'b', type: 'k' },
          { row: 9, col: 5, color: 'r', type: 'k' },
          { row: 7, col: 4, color: 'r', type: 'c' },
          { row: 4, col: 4, color: 'b', type: 'p' },
          { row: 1, col: 4, color: 'b', type: 'r' },
        ],
        turn: 'r',
        highlightSquares: [{ row: 4, col: 4 }],
        arrows: [{ from: { row: 7, col: 4 }, to: { row: 1, col: 4 }, tone: 'guide' }],
        validate: (_prev, move) =>
          move.piece.type === 'c' && sameXqCoord(move.to, { row: 1, col: 4 })
            ? { ok: true }
            : { ok: false, feedback: '选中红「炮」，越过中间的炮架黑卒，直接吃掉 (1, 4) 的黑「車」！' },
      },
    ],
  },
  {
    index: 2,
    title: '第 3 节 · 奇兵马卒',
    subtitle: '攻克「憋马腿」难题，体会过河兵的威力',
    minutes: 5,
    steps: [
      {
        id: 'xq3-horse',
        moduleIndex: 2,
        title: '马走日字，警惕「憋马腿」',
        concept: '马先直走一格再斜走一格（走「日」字）；如果紧贴马身第一步直走的位置有棋子（憋马腿），就无法往那个方向跳！',
        task: '红马正上方被黑卒憋住了马腿，无法向上跳，请向右上方跃出吃掉黑「炮」！',
        hint: '上方 (5, 4) 憋住了马腿，但右侧 (6, 5) 是空的！选中红「馬」(6, 4)，向右上方跳到 (5, 6) 吃掉黑炮。',
        successNote: '完全懂了！和中国象棋的马相比，国际象棋的马不会被憋腿，这正是中国象棋的独特魅力。',
        pieces: [
          { row: 0, col: 3, color: 'b', type: 'k' },
          { row: 9, col: 5, color: 'r', type: 'k' },
          { row: 6, col: 4, color: 'r', type: 'h' },
          { row: 5, col: 4, color: 'b', type: 'p' },
          { row: 4, col: 3, color: 'b', type: 'c' },
          { row: 5, col: 6, color: 'b', type: 'c' },
        ],
        turn: 'r',
        dangerSquares: [{ row: 5, col: 4 }],
        arrows: [{ from: { row: 6, col: 4 }, to: { row: 5, col: 6 }, tone: 'guide' }],
        validate: (_prev, move) =>
          move.piece.type === 'h' && sameXqCoord(move.to, { row: 5, col: 6 })
            ? { ok: true }
            : { ok: false, feedback: '上方 (5, 4) 憋住了马腿，试试从右边空路跳到 (5, 6) 吃黑炮！' },
      },
      {
        id: 'xq3-pawn',
        moduleIndex: 2,
        title: '过河卒顶半个车',
        concept: '小兵（卒）过河前只能往前走 1 格；一旦跨过楚河汉界，就能「前、左、右」三个方向横冲直撞，但永远不能后退！',
        task: '红「兵」已经过河啦！请向左横走一步，顺手吃掉身旁的黑「馬」。',
        hint: '选中已过河的红「兵」(4, 4)，直接向左走一格到 (4, 3) 吃掉黑馬。',
        successNote: '过河小兵真厉害！一夫当关，横扫敌阵。',
        pieces: [
          { row: 0, col: 3, color: 'b', type: 'k' },
          { row: 9, col: 5, color: 'r', type: 'k' },
          { row: 4, col: 4, color: 'r', type: 'p' },
          { row: 4, col: 3, color: 'b', type: 'h' },
        ],
        turn: 'r',
        arrows: [{ from: { row: 4, col: 4 }, to: { row: 4, col: 3 }, tone: 'guide' }],
        validate: (_prev, move) =>
          move.piece.type === 'p' && sameXqCoord(move.to, { row: 4, col: 3 })
            ? { ok: true }
            : { ok: false, feedback: '过河红兵可以横走吃子，向左吃掉 (4, 3) 的黑馬吧！' },
      },
    ],
  },
  {
    index: 3,
    title: '第 4 节 · 将军与老将不见面',
    subtitle: '学会化解将军，并巧用「飞将」规则制胜',
    minutes: 4,
    steps: [
      {
        id: 'xq4-defend',
        moduleIndex: 3,
        title: '化解将军：垫子救主',
        concept: '当对手攻击你的「帥」时叫「将军」，必须立刻化解。面对隔山打牛的「炮将军」，再往炮和帅之间塞进一颗子（变成两座山），炮就打不过来了！',
        task: '黑炮隔着黑卒正在将你的军！请把红「車」平推到中路 (4, 4) 垫子，挡住黑炮的炮火！',
        hint: '选中红「車」(4, 2)，横向平移到中路 (4, 4)——中间有了两颗子，黑炮就再也翻不过来啦！',
        successNote: '妙招！炮只能翻过「恰好一座山」，多塞一颗子就能稳稳化解炮将军。',
        pieces: [
          { row: 0, col: 3, color: 'b', type: 'k' },
          { row: 9, col: 4, color: 'r', type: 'k' },
          { row: 2, col: 4, color: 'b', type: 'c' },
          { row: 5, col: 4, color: 'b', type: 'p' },
          { row: 4, col: 2, color: 'r', type: 'r' },
        ],
        turn: 'r',
        arrows: [{ from: { row: 4, col: 2 }, to: { row: 4, col: 4 }, tone: 'guide' }],
        validate: (_prev, move) =>
          move.piece.type === 'r' && sameXqCoord(move.to, { row: 4, col: 4 })
            ? { ok: true }
            : { ok: false, feedback: '把红「車」平推到中路 (4, 4) 垫子，让黑炮面前变成两座山！' },
      },
      {
        id: 'xq4-flying-general',
        moduleIndex: 3,
        title: '独门铁律：老将不见面（白脸将）',
        concept: '红「帥」和黑「將」绝不能在同一条竖直线上直接对面（中间没有任何棋子）！我们可以利用红帥隔空锁死中路！',
        task: '红帥锁死了中路，红車守住了 1 排。把下方红「車」冲到底线 (0, 2) 将军，黑將无法右移（会照面），完成「白脸将」绝杀！',
        hint: '选中 (4, 2) 的红「車」，直线向上冲到底线 (0, 2) 将军！黑將既不能右移照面，也不能下移，直接将死。',
        successNote: '漂亮！红帥隔空助威锁死逃生路，这就是中国象棋独有的「白脸将杀」！',
        pieces: [
          { row: 0, col: 3, color: 'b', type: 'k' },
          { row: 9, col: 4, color: 'r', type: 'k' },
          { row: 1, col: 1, color: 'r', type: 'r' },
          { row: 4, col: 2, color: 'r', type: 'r' },
        ],
        turn: 'r',
        dangerSquares: [{ row: 0, col: 4 }],
        arrows: [{ from: { row: 4, col: 2 }, to: { row: 0, col: 2 }, tone: 'guide' }],
        validate: (_prev, move, next) => {
          if (sameXqCoord(move.to, { row: 0, col: 2 }) && getXqStatus(next) === 'checkmate') {
            return { ok: true };
          }
          return {
            ok: false,
            feedback: '把 (4, 2) 的红「車」直冲底线 (0, 2) 将军，利用红帥锁死中路一击将死！',
          };
        },
      },
    ],
  },
  {
    index: 4,
    title: '第 5 节 · 经典杀法体验',
    subtitle: '亲手使出「重炮杀」与「马后炮」两大名局绝招',
    minutes: 4,
    steps: [
      {
        id: 'xq5-double-cannon',
        moduleIndex: 4,
        title: '名局绝招 1：重炮杀',
        concept: '两门炮排在同一条直线上，前炮给后炮当炮架，对手即使上下移动也逃不出双炮的火力线！',
        task: '中路已有一门红炮，把左侧红炮移到中路 (5, 4) 排成双炮一线，一招「重炮杀」将死黑將！',
        hint: '选中左侧 (5, 1) 的红「炮」，横向平移到中路 (5, 4)，形成前后双炮绝杀！',
        successNote: '重炮绝杀！记住这个阵型，在实战中威力无穷。',
        pieces: [
          { row: 0, col: 4, color: 'b', type: 'k' },
          { row: 0, col: 3, color: 'b', type: 'p' },
          { row: 0, col: 5, color: 'b', type: 'p' },
          { row: 9, col: 5, color: 'r', type: 'k' },
          { row: 3, col: 4, color: 'r', type: 'c' },
          { row: 5, col: 1, color: 'r', type: 'c' },
        ],
        turn: 'r',
        arrows: [{ from: { row: 5, col: 1 }, to: { row: 5, col: 4 }, tone: 'guide' }],
        validate: (_prev, _move, next) =>
          getXqStatus(next) === 'checkmate'
            ? { ok: true }
            : { ok: false, feedback: '把左侧红炮平推到中路 (5, 4)，排成前后双炮就能一步将死！' },
      },
      {
        id: 'xq5-horse-cannon',
        moduleIndex: 4,
        title: '名局绝招 2：马后炮',
        concept: '「马后炮」是最著名的象棋杀招——马既充当炮架，又恰好封住黑將的左右退路，后方的炮隔马一击将死！',
        task: '红馬稳稳卡在黑將前两格，把红「炮」架到马正后方 (4, 4)，完成「马后炮」毕业绝杀！',
        hint: '把左侧 (4, 1) 的红「炮」横推到 (4, 4)，隔着红馬 (2, 4) 直接将死黑將！',
        successNote: '恭喜通关全部 5 节中国象棋核心课程！你已经完全掌握全部规则与杀法，现在去实战场大展身手吧！',
        pieces: [
          { row: 0, col: 4, color: 'b', type: 'k' },
          { row: 9, col: 5, color: 'r', type: 'k' },
          { row: 2, col: 4, color: 'r', type: 'h' },
          { row: 4, col: 1, color: 'r', type: 'c' },
        ],
        turn: 'r',
        arrows: [{ from: { row: 4, col: 1 }, to: { row: 4, col: 4 }, tone: 'guide' }],
        validate: (_prev, _move, next) =>
          getXqStatus(next) === 'checkmate'
            ? { ok: true }
            : { ok: false, feedback: '把红「炮」横移到红馬正后方的 (4, 4)，构成马后炮绝杀！' },
      },
    ],
  },
];

export const ALL_XIANGQI_STEPS: XqLessonStep[] = XIANGQI_MODULES.flatMap((m) => m.steps);

export function createStateForXqStep(step: XqLessonStep): XiangqiState {
  return createXiangqiFromPieces(step.pieces, step.turn);
}

export function evaluateXqStepMove(
  step: XqLessonStep,
  prevState: XiangqiState,
  move: XqMove
): {
  status: 'complete' | 'retry';
  nextState: XiangqiState;
  feedback: string;
} {
  const next = applyXqMove(prevState, move);
  const res = step.validate(prevState, move, next);
  if (res.ok) {
    return { status: 'complete', nextState: next, feedback: step.successNote };
  }
  return {
    status: 'retry',
    nextState: prevState,
    feedback: res.feedback ?? '再想想看，换一步试试！',
  };
}
