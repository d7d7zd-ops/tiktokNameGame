// 所有可调数值都在这里：升级门槛、礼物效果、回合节奏。

export const ROUND = {
  seconds: 300,      // 一局时长
  resultSeconds: 14, // 结算展示时长
  finalSeconds: 60,  // 最后冲刺（全场双倍）
  // 场上事件，at 为回合进度 0~1
  events: [
    { at: 0.15, type: 'rush', seconds: 20 },
    { at: 0.36, type: 'duel', seconds: 25 },
    { at: 0.58, type: 'comeback', seconds: 20 },
    { at: 0.69, type: 'rush', seconds: 20 },
  ],
};

// 场上可见的岛屿数，其余姓氏进入候补，砖数超过即上岛
export const MAX_ISLANDS = 10;

// bricks: 到达该等级所需砖数；floors: 到达时的楼层；hf: 单层高度（世界单位）
export const LEVELS = [
  { key: 'hut',      bricks: 0,      floors: 1,  hf: 1.0 },
  { key: 'bungalow', bricks: 50,     floors: 1,  hf: 1.05 },
  { key: 'house',    bricks: 220,    floors: 3,  hf: 0.85 },
  { key: 'flats',    bricks: 800,    floors: 7,  hf: 0.56 },
  { key: 'office',   bricks: 2600,   floors: 15, hf: 0.52 },
  { key: 'sky',      bricks: 9000,   floors: 29, hf: 0.5 },
  { key: 'mega',     bricks: 28000,  floors: 47, hf: 0.49 },
  { key: 'heaven',   bricks: 80000,  floors: 71, hf: 0.48 },
];
export const TOP_BRICKS = 260000; // 100 层
export const MAX_RENDER_FLOORS = 130;

// 互动 → 砖数
export const ACTIONS = {
  join: 20,
  work: 4,        // 发姓氏 / 1 / 搬砖
  chat: 1,        // 任意弹幕
  like: 1,        // 每个赞
  follow: 40,
  share: 60,
  chatCooldown: 0.7, // 同一玩家两次弹幕加砖的最小间隔（秒）
};

// 礼物：id 与价格是占位配置，接入真实 API 时把平台礼物 id 映射到这里的 key
export const GIFTS = {
  rose:   { coins: 1,    bricks: 15 },
  heart:  { coins: 5,    bricks: 85 },
  donut:  { coins: 30,   bricks: 560 },
  shield: { coins: 99,   bricks: 1700, shield: 45 },
  glove:  { coins: 299,  bricks: 3600, attack: 0.08, attackCap: 9000 },
  whale:  { coins: 1000, bricks: 19000 },
  dragon: { coins: 4999, bricks: 98000 },
};

export const DUEL_STAKE = 0.06;  // 对决败方输给胜方的砖数比例
export const RUSH_BONUS = 0.12;  // 冲刺赛冠军按自身砖数获得的奖励比例
export const RUSH_BONUS_MIN = 200;

export const CLAN_COLORS = [
  '#ff5a4f', '#21b8d6', '#ffb01f', '#8d63ff', '#2fc27a', '#ff6fae', '#3d7bff',
  '#ff8433', '#14c4a5', '#d84be0', '#a4c928', '#e8405f', '#5a9bd8', '#c98a4b',
];
