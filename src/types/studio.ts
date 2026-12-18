export type GameId = 'chess' | 'xiangqi' | 'gomoku' | 'go';

export interface GameMeta {
  id: GameId;
  name: string;
  englishName: string;
  subtitle: string;
  minutes: number;
  totalModules: number;
  materialLabel: string;
  badgeTitle: string;
  accentColor: string;
  available: boolean;
}

export const GAMES_META: GameMeta[] = [
  {
    id: 'chess',
    name: '国际象棋',
    englishName: 'Chess',
    subtitle: '胡桃木盘上的王权博弈：六大兵种、三大特例与将杀艺术',
    minutes: 30,
    totalModules: 6,
    materialLabel: '胡桃木 × 枫木',
    badgeTitle: '王冠之弈',
    accentColor: '#8B5E3C',
    available: true,
  },
  {
    id: 'xiangqi',
    name: '中国象棋',
    englishName: 'Xiangqi',
    subtitle: '楚河汉界间的东方兵法：车马炮配合、憋马腿与经典杀法',
    minutes: 30,
    totalModules: 6,
    materialLabel: '温润竹木 × 朱砂篆刻',
    badgeTitle: '楚汉风骨',
    accentColor: '#A63A2B',
    available: true,
  },
  {
    id: 'gomoku',
    name: '五子棋',
    englishName: 'Gomoku',
    subtitle: '十五路连珠攻防：活三冲四、四三绝杀与先手节奏',
    minutes: 30,
    totalModules: 6,
    materialLabel: '暖榉木 × 温润玉石',
    badgeTitle: '连珠先手',
    accentColor: '#4A5D4E',
    available: true,
  },
  {
    id: 'go',
    name: '围棋',
    englishName: 'Go · 9×9',
    subtitle: '手谈黑白的方寸宇宙：气与提子、打劫、真眼与围地数子',
    minutes: 30,
    totalModules: 6,
    materialLabel: '日本榧木 × 蛤碁石',
    badgeTitle: '手谈明心',
    accentColor: '#9C7338',
    available: true,
  },
];
