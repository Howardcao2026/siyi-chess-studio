# 阶段一实施计划：极简棋馆首页 + 国际象棋完整 30 分钟样板

**目标**：交付可直接交互预览的「四弈 · 少年棋馆」阶段一样板，包含「温润手作棋馆」视觉系统、Web Audio 拟真音效、四棋展台首页，以及完整可玩的国际象棋（5 节 30 分钟做中学课程 + 完整正规规则引擎 + 两档本地 AI + 同屏双人实战场 + 随行教练提示）。

## 目录与模块分工
- `src/audio/soundEngine.ts`：Web Audio 零依赖拟真音效合成器（木质落子、玉石落子、吃子、将军、提示、过关、徽章）
- `src/state/progressStore.ts`：`localStorage` 持久化四棋关卡进度、学时估算、徽章与音效设置
- `src/types/studio.ts`：四棋元数据与统一课程接口类型定义
- `src/games/chess/engine.ts`：纯函数国际象棋正规规则引擎（含王车易位、吃过路兵、底线升变、将军、将死、逼和、子力不足和棋）
- `src/games/chess/engine.test.ts`：Vitest 单元测试覆盖上述全部核心与边界规则
- `src/games/chess/ai.ts`：新手陪练（刻意留破绽、易赢出成就感）与进阶对手（Alpha-Beta + PST 位置评估）
- `src/games/chess/lessons.ts`：5 节 15 个做中学微关卡（直线斜线 / 马王兵 / 三大特殊规则 / 将死与逼和 / 开局三原则与绝杀）
- `src/games/chess/pieces.tsx`：高工艺 Staunton 立体质感矢量棋子（象牙白 / 乌木黑 + 柔和立体阴影）
- `src/games/chess/ChessBoard.tsx`：胡桃木 × 枫木物理质感棋盘（坐标、落点、SVG 引导箭头、目标星标、将军微脉动、升变弹层）
- `src/games/chess/ChessWorkspace.tsx`：左侧大棋盘 + 右侧极简引导/实战工作台
- `src/components/BoardPreviews.tsx`：首页四棋微缩真实材质预览图（国象/象棋/五子棋/围棋）
- `src/components/HomeGallery.tsx`：Apple 极简磨砂四棋展台首页（进度环、四枚棋道徽章、继续学习/直达实战）
- `src/App.tsx`：顶层路由与状态衔接
