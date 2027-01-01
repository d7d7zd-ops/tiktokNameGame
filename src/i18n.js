const D = {
  zh: {
    title: '姓氏天际线', round: '第 {n} 局', x2: '全场双倍', lv: ['茅草屋', '平房', '小洋楼', '公寓楼', '写字楼', '摩天大厦', '霓虹巨塔', '通天神塔'], floor: '{n}层', heroes: '功臣榜', board: '姓氏榜', bricks: '{n}砖',
    cta: '发送你的姓氏，为家族盖楼', ctaSub: '发 1 搬砖，点赞也加砖', wait: '虚位以待', waitSub: '发送姓氏上岛',
    chase: '{b}家 还差 {n} 砖反超 {a}家', chaseGift: '{c}个{g}就够', lead: '{a}家 领跑，谁来挑战？',
    gift: { rose: '玫瑰', heart: '比心', donut: '甜甜圈', shield: '守护盾', glove: '拳击手套', whale: '星河天鲸', dragon: '黄金巨龙' },
    fx: { rose: '+15砖', heart: '+85砖', donut: '+560砖', shield: '护盾45秒', glove: '砸塔抢砖', whale: '+1.9万砖', dragon: '+9.8万砖' },
    coins: '{n}币', sent: '送出', joined: '加入{s}家', newClan: '{s}家 登岛', newClanSub: '新的家族加入战局', levelUp: '{s}家 升级', throne: '{s}家 登顶', throneSub: '反超{o}家，夺下王座', over: '{s}家 反超 {o}家',
    hit: '{s}家 重拳出击', hitSub: '从{o}家抢走 {n} 砖', block: '{o}家 护盾挡下重拳', shielded: '{s}家 开启护盾', pending: '{n} 送的{g}已存好，发送姓氏领取',
    rush: '抢砖冲刺', rushSub: '这段时间加砖最多的家族再得 12%', rushWin: '{s}家 赢下冲刺', rushWinSub: '奖励 {n} 砖', duel: '巅峰对决', duelSub: '输的一方赔 6% 的砖', duelWin: '{s}家 赢下对决', duelWinSub: '赢走 {n} 砖', duelDraw: '对决打平',
    comeback: '逆风翻盘', comebackSub: '后半区家族加砖翻倍', final: '最后冲刺', finalSub: '全场加砖翻倍', champion: '本局冠军', crowned: '累计夺冠 {n} 次', mvp: '功臣', next: '{n} 秒后开始下一局', hall: '历代王座', nobody: '无人登岛',
    start: '开播', startSub: '竖屏 9:16，用 OBS 窗口捕获即可推流', noGl: '此浏览器无法启用 WebGL2，请打开硬件加速后重试',
    panel: '主播控制台', send: '发送', nick: '昵称', text: '弹幕内容，例如 李', sendChat: '模拟弹幕', sendGift: '模拟礼物', who: '为哪个姓氏送', sim: '自动模拟观众', heat: '热度', events: '触发事件', skip: '进入最后冲刺', end: '立即结算', restart: '重新开局', length: '单局时长', min: '{n}分钟', view: '画面', safe: '预留平台界面', feed: '显示弹幕', sound: '音效', lang: 'English', clans: '在场姓氏', remove: '移除', hide: '按 H 隐藏控制台', empty: '还没有姓氏加入',
  },
  en: {
    title: 'Surname Skyline', round: 'Round {n}', x2: 'Double bricks', lv: ['Thatched hut', 'Bungalow', 'Townhouse', 'Apartments', 'Office tower', 'Skyscraper', 'Neon megatower', 'Heaven spire'], floor: '{n}F', heroes: 'Top builders', board: 'Families', bricks: '{n} bricks',
    cta: 'Type your surname to build', ctaSub: 'Send 1 or tap like too', wait: 'Open island', waitSub: 'Type your surname',
    chase: '{b} needs {n} bricks to pass {a}', chaseGift: '{c} x {g} does it', lead: '{a} leads. Who can catch them?',
    gift: { rose: 'Rose', heart: 'Finger heart', donut: 'Donut', shield: 'Shield', glove: 'Boxing glove', whale: 'Star whale', dragon: 'Gold dragon' },
    fx: { rose: '+15', heart: '+85', donut: '+560', shield: 'Shield', glove: 'Smash', whale: '+19K', dragon: '+98K' },
    coins: '{n} coins', sent: 'sent', joined: 'joined {s}', newClan: '{s} has landed', newClanSub: 'A new family joins the race', levelUp: '{s} levels up', throne: '{s} takes the throne', throneSub: 'Passing {o}', over: '{s} passes {o}',
    hit: '{s} lands a punch', hitSub: '{n} bricks knocked off {o}', block: '{o} blocks the punch', shielded: '{s} raises a shield', pending: '{n}: {g} saved. Type your surname to use it',
    rush: 'Brick rush', rushSub: 'Most bricks added wins a 12% bonus', rushWin: '{s} wins the rush', rushWinSub: '{n} bonus bricks', duel: 'Tower duel', duelSub: 'Loser pays 6% of its bricks', duelWin: '{s} wins the duel', duelWinSub: '{n} bricks taken', duelDraw: 'The duel is a draw',
    comeback: 'Comeback', comebackSub: 'Double bricks for the lower half', final: 'Final sprint', finalSub: 'Double bricks for everyone', champion: 'Champion', crowned: 'Crowns: {n}', mvp: 'Top builders', next: 'Next round in {n}s', hall: 'Hall of crowns', nobody: 'No families yet',
    start: 'Go live', startSub: 'Portrait 9:16. Capture this window in OBS', noGl: 'WebGL2 is unavailable. Turn on hardware acceleration and reload',
    panel: 'Host console', send: 'Send', nick: 'Nickname', text: 'Chat text, e.g. Smith', sendChat: 'Simulate chat', sendGift: 'Simulate a gift', who: 'Gift goes to', sim: 'Auto audience', heat: 'Activity', events: 'Trigger', skip: 'Go to final sprint', end: 'End round now', restart: 'Restart round', length: 'Round length', min: '{n} min', view: 'Display', safe: 'Leave room for app UI', feed: 'Show chat', sound: 'Sound', lang: '中文', clans: 'Families in play', remove: 'Remove', hide: 'Press H to hide this console', empty: 'No families yet',
  },
};
const q = new URLSearchParams(location.search).get('lang');
let stored = null; try { stored = localStorage.getItem('skyline.lang'); } catch { /* 无存储权限 */ }
export let lang = D[q] ? q : D[stored] ? stored : 'zh';
export function setLang(l) { lang = l; document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en'; try { localStorage.setItem('skyline.lang', l); } catch { /* 忽略 */ } }
export function t(key, v) {
  const s = key.split('.').reduce((o, k) => o?.[k], D[lang]) ?? key;
  return v && typeof s === 'string' ? s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '') : s;
}
export const num = (n) => { n = Math.round(n); if (lang === 'zh') return n >= 10000 ? `${(n / 10000).toFixed(n < 1e5 ? 2 : 1)}万` : String(n); return n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e4 ? `${(n / 1e3).toFixed(1)}K` : n.toLocaleString('en-US'); };
