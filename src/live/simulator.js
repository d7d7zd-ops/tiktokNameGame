import { GIFTS } from '../config.js';

// 弹幕模拟器：只通过 emit(liveEvent) 与游戏交互，和将来真实 API 的适配器完全同构。
const SUR = {
  zh: [['李', 10], ['王', 10], ['张', 9], ['陈', 8], ['刘', 7], ['林', 6], ['黄', 5], ['赵', 4], ['欧阳', 3], ['NGUYEN', 3], ['SMITH', 3], ['KIM', 2], ['周', 2], ['吴', 2], ['诸葛', 1]],
  en: [['SMITH', 9], ['NGUYEN', 9], ['GARCIA', 8], ['LEE', 8], ['KHAN', 7], ['SILVA', 6], ['KIM', 6], ['JONES', 5], ['SANTOS', 4], ['WILSON', 3], ['李', 3], ['PATEL', 3], ['MÜLLER', 2], ['ROSSI', 2]],
};
const NICK = {
  zh: ['晚风', '阿泽', '小满', '老周不吃鱼', '橘子汽水', '北岛', '阿May', '大橙子', '夜航船', '小鹿乱撞', '一颗糖', '江湖夜雨', '阿强', '草莓塔', '七月', '豆浆油条', '星河', '老陈聊车', '奶盖', '西瓜头', '阿宁', '山野', '麦芽', '南巷', '小胖虎', '凌晨三点', '青柠', '阿布', '木木', '半糖'],
  en: ['mia.x', 'jakeonair', 'lunaa', 'bigdan', 'noor', 'its_kev', 'tash', 'ollie', 'rey.v', 'zoe_k', 'marcoo', 'ivy', 'thuy.ng', 'dre', 'sunny', 'leoo', 'kayla', 'finn', 'priya', 'alexx', 'rosie', 'tomtom', 'juno', 'benji', 'carla', 'hana', 'max.p', 'ana', 'sam.w', 'eli'],
};
const TALK = {
  zh: ['冲啊', '别让他们超了', '再来再来', '我们家要第一', '太好看了吧', '快搬砖', '差一点点', '主播666', '这楼也太高了', '兄弟们顶住', '后面追上来了'],
  en: ['lets goooo', 'dont let them pass', 'we need more bricks', 'so pretty', 'we are so close', 'hold the top', 'nooo they passed us', 'this tower is insane', 'family wake up', 'one more push'],
};

export class Simulator {
  constructor(emit, { lang = 'zh', rng = Math.random } = {}) {
    Object.assign(this, { emit, lang, rng, intensity: 1, running: true, seq: 0 });
    this.reset();
  }

  reset() { this.bots = []; this.t = 0; this.acc = 0; this.joinAcc = 0; this.queue = []; }
  pick(a) { return a[Math.floor(this.rng() * a.length)]; }
  #weighted(list) {
    let r = this.rng() * list.reduce((s, x) => s + x[1], 0);
    for (const [v, w] of list) if ((r -= w) <= 0) return v;
    return list[0][0];
  }

  #spawn() {
    const id = `bot-${++this.seq}`;
    const roll = this.rng();
    const b = {
      user: { id, name: this.pick(NICK[this.lang]) + (this.rng() < 0.4 ? Math.floor(this.rng() * 90 + 10) : '') },
      surname: this.#weighted(SUR[this.lang]),
      wallet: roll < 0.05 ? 3 : roll < 0.2 ? 2 : roll < 0.55 ? 1 : 0,
      pace: 0.5 + this.rng(),
    };
    this.bots.push(b);
    this.emit({ type: 'chat', user: b.user, text: b.surname });
    if (this.rng() < 0.12) this.#later(1 + this.rng() * 3, { type: 'follow', user: b.user });
  }

  #later(delay, e) { this.queue.push({ at: this.t + delay, e }); }

  #giftFor(b, progress) {
    const r = this.rng();
    if (b.wallet === 3) {
      if (r < 0.03 && progress > 0.45) return 'dragon';
      if (r < 0.16 && progress > 0.2) return 'whale';
      if (r < 0.42) return 'glove';
      if (r < 0.6) return 'shield';
      return 'donut';
    }
    if (b.wallet === 2) return r < 0.07 ? 'glove' : r < 0.17 ? 'shield' : r < 0.5 ? 'donut' : 'heart';
    return r < 0.06 ? 'donut' : r < 0.35 ? 'heart' : 'rose';
  }

  // 被超越的姓氏会有人“报复性”送礼，还原直播间的拉锯感
  provoke(surname) {
    if (!this.running) return;
    const fans = this.bots.filter((b) => b.surname === surname && b.wallet > 0);
    const b = fans.length && this.rng() < 0.5 * this.intensity ? this.pick(fans) : null;
    if (b) this.#later(2 + this.rng() * 6, { type: 'gift', user: b.user, gift: this.#giftFor(b, 0.3), count: 1 });
  }

  tick(dt, progress, final) {
    if (!this.running) return;
    this.t += dt;
    this.queue = this.queue.filter((q) => (q.at <= this.t ? (this.emit(q.e), false) : true));
    const k = this.intensity;
    this.joinAcc += dt * k * (this.t < 12 ? 2.2 : this.bots.length < 160 ? 0.55 : 0);
    while (this.joinAcc >= 1) { this.joinAcc--; this.#spawn(); }
    if (!this.bots.length) return;
    this.acc += dt * k * Math.min(9, 1.5 + this.bots.length * 0.06) * (final ? 1.6 : 1);
    while (this.acc >= 1) { this.acc--; this.#act(this.pick(this.bots), progress); }
  }

  #act(b, progress) {
    const r = this.rng();
    if (r < 0.42) this.emit({ type: 'like', user: b.user, count: 3 + Math.floor(this.rng() * 22 * b.pace) });
    else if (r < 0.68) this.emit({ type: 'chat', user: b.user, text: this.rng() < 0.5 ? b.surname : '1' });
    else if (r < 0.82) this.emit({ type: 'chat', user: b.user, text: this.pick(TALK[this.lang]) });
    else if (r < 0.84) this.emit({ type: 'share', user: b.user });
    else if (b.wallet) {
      const gift = this.#giftFor(b, progress);
      const count = GIFTS[gift].coins <= 5 ? this.pick([1, 1, 3, 5, 10]) : 1;
      this.emit({ type: 'gift', user: b.user, gift, count });
    }
  }
}
