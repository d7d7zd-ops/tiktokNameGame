import { ROUND, LEVELS, TOP_BRICKS, ACTIONS, GIFTS, DUEL_STAKE, RUSH_BONUS, RUSH_BONUS_MIN, CLAN_COLORS, MAX_ISLANDS } from '../config.js';
import { parseSurname, isWork } from './surname.js';

export class Emitter {
  #m = new Map();
  on(type, fn) { (this.#m.get(type) ?? this.#m.set(type, []).get(type)).push(fn); return this; }
  emit(type, data) { for (const fn of this.#m.get(type) ?? []) fn(data); }
}

export function levelOf(bricks) {
  let l = 0;
  while (l + 1 < LEVELS.length && bricks >= LEVELS[l + 1].bricks) l++;
  return l;
}

// 砖数 → 楼层（等级内对数插值，越高越难，但永远在涨）
export function floorsOf(bricks) {
  const l = levelOf(bricks), a = LEVELS[l], b = LEVELS[l + 1];
  if (b) {
    const lo = Math.max(a.bricks, 10), k = Math.log(Math.max(bricks, lo) / lo) / Math.log(b.bricks / lo);
    return a.floors + (b.floors - a.floors) * k;
  }
  const k = Math.log(bricks / a.bricks) / Math.log(TOP_BRICKS / a.bricks);
  return a.floors + 29 * (k <= 1 ? k : 1 + Math.log2(k) * 0.9);
}

/**
 * 纯逻辑：不依赖 three / DOM。唯一输入是 ingest(liveEvent) 和 tick(dt)。
 * liveEvent: { type:'chat'|'like'|'gift'|'follow'|'share', user:{id,name}, text?, count?, gift? }
 */
export class Game extends Emitter {
  constructor({ seconds = ROUND.seconds, rng = Math.random } = {}) {
    super();
    this.seconds = seconds;
    this.rng = rng;
    this.round = 0;
    this.phase = 'idle';
    this.time = 0;
    this.#reset();
  }

  #reset() {
    this.clans = new Map();
    this.players = new Map();
    this.pending = new Map();
    this.ranking = [];
    this.event = null;
    this.final = false;
    this.elapsed = 0;
    this.nextEvent = 0;
    this.colorIdx = Math.floor(this.rng() * CLAN_COLORS.length);
    this.rankTimer = 0;
  }

  start() {
    this.#reset();
    this.round++;
    this.phase = 'live';
    this.emit('roundStart', { round: this.round });
  }

  get left() { return Math.max(0, this.seconds - this.elapsed); }
  get progress() { return Math.min(1, this.elapsed / this.seconds); }

  multiplier(clan) {
    let m = this.final ? 2 : 1;
    if (this.event?.type === 'comeback' && this.event.clans.has(clan)) m *= 2;
    return m;
  }

  // ---------- 直播事件入口 ----------
  ingest(e) {
    if (this.phase !== 'live' || !e?.user?.id) return;
    const id = String(e.user.id);
    const name = String(e.user.name || id).slice(0, 24);
    let p = this.players.get(id);

    if (e.type === 'chat') {
      const text = String(e.text ?? '').slice(0, 120);
      if (!p) {
        const s = parseSurname(text);
        if (s) p = this.#join(id, name, s);
        this.emit('chat', { name, text, clan: p?.clan });
        return;
      }
      this.emit('chat', { name, text, clan: p.clan });
      if (this.time - p.lastChat < ACTIONS.chatCooldown) return;
      p.lastChat = this.time;
      const work = isWork(text) || parseSurname(text) === p.clan.name;
      this.#add(p, work ? ACTIONS.work : ACTIONS.chat, 'chat');
      return;
    }
    if (!p) { // 还没选姓氏：礼物先存着，报上姓氏后补发，不让观众白送
      if (e.type === 'gift' && Object.hasOwn(GIFTS, e.gift)) {
        const list = this.pending.get(id) ?? [];
        list.push(e);
        this.pending.set(id, list);
        this.emit('pending', { name, gift: e.gift });
      }
      return;
    }
    const n = Math.max(1, Math.min(9999, Math.floor(Number(e.count) || 1)));
    if (e.type === 'like') this.#add(p, n * ACTIONS.like, 'like');
    else if (e.type === 'follow' || e.type === 'share') {
      if (p[e.type]) return; // 每局一次
      p[e.type] = true;
      this.#add(p, ACTIONS[e.type], e.type);
    } else if (e.type === 'gift' && Object.hasOwn(GIFTS, e.gift)) this.#gift(p, e.gift, n);
  }

  #join(id, name, surname) {
    let clan = this.clans.get(surname);
    const isNew = !clan;
    if (isNew) {
      clan = {
        name: surname, color: CLAN_COLORS[this.colorIdx++ % CLAN_COLORS.length],
        bricks: 0, level: 0, members: 0, rank: this.clans.size, shieldUntil: 0, window: 0,
        seed: [...surname].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7),
      };
      this.clans.set(surname, clan);
      this.ranking.push(clan);
    }
    const p = { id, name, clan, bricks: 0, coins: 0, lastChat: this.time };
    this.players.set(id, p);
    clan.members++;
    this.emit('join', { player: p, clan, isNew });
    this.#add(p, ACTIONS.join, 'join');
    const held = this.pending.get(id);
    if (held) { this.pending.delete(id); for (const e of held) this.ingest(e); }
    return p;
  }

  #add(p, base, source, extra) {
    const amount = base * this.multiplier(p.clan);
    p.bricks += amount;
    this.#credit(p.clan, amount);
    this.emit('bricks', { player: p, clan: p.clan, amount, source, ...extra });
  }

  #credit(clan, amount) {
    clan.bricks = Math.max(0, clan.bricks + amount);
    if (amount > 0) clan.window += amount;
    const l = levelOf(clan.bricks);
    if (l !== clan.level) {
      const up = l > clan.level;
      clan.level = l;
      this.emit('level', { clan, level: l, up });
    }
  }

  #gift(p, key, count) {
    const g = GIFTS[key], clan = p.clan;
    p.coins += g.coins * count;
    this.emit('gift', { player: p, clan, gift: key, count });
    this.#add(p, g.bricks * count, 'gift', { gift: key, count });
    if (g.shield) {
      clan.shieldUntil = Math.max(this.time, clan.shieldUntil) + g.shield * count;
      this.emit('shield', { clan });
    }
    if (g.attack) this.#attack(p, g);
  }

  #attack(p, g) {
    // 打前一名；自己是第一则打第二
    this.#sort();
    const r = this.ranking, i = r.indexOf(p.clan);
    const target = i > 0 ? r[i - 1] : r[1];
    if (!target) return;
    if (target.shieldUntil > this.time) {
      target.shieldUntil = this.time; // 一拳换一盾
      this.emit('attack', { player: p, clan: p.clan, target, blocked: true, amount: 0 });
      return;
    }
    const amount = Math.round(Math.min(target.bricks * g.attack, g.attackCap));
    this.#credit(target, -amount);
    this.emit('attack', { player: p, clan: p.clan, target, blocked: false, amount });
  }

  removeClan(name) {
    const clan = this.clans.get(name);
    if (!clan) return;
    this.clans.delete(name);
    this.ranking = this.ranking.filter((c) => c !== clan);
    for (const [id, p] of this.players) if (p.clan === clan) this.players.delete(id);
    const ev = this.event;
    if (ev?.type === 'duel' && (ev.a === clan || ev.b === clan)) { this.event = null; this.emit('eventEnd', { event: ev, winner: null }); }
    this.ranking.forEach((c, i) => { c.rank = i; });
    this.emit('clanRemoved', { clan });
  }

  // ---------- 时间推进 ----------
  tick(dt) {
    this.time += dt;
    if (this.phase === 'result') {
      this.resultLeft -= dt;
      if (this.resultLeft <= 0) this.start();
      return;
    }
    if (this.phase !== 'live') return;
    this.elapsed += dt;
    this.rankTimer -= dt;
    if (this.rankTimer <= 0) { this.rankTimer = 0.25; this.#updateRanks(); }
    this.#tickEvents();
    if (!this.final && this.left <= Math.min(ROUND.finalSeconds, this.seconds / 3)) {
      this.final = true;
      this.emit('final', {});
    }
    if (this.left <= 0) this.#finish();
  }

  #sort() { this.ranking.sort((a, b) => b.bricks - a.bricks || a.rank - b.rank); }

  #updateRanks() {
    this.#sort();
    const ups = [];
    this.ranking.forEach((c, i) => {
      if (i < c.rank && i < MAX_ISLANDS) ups.push({ clan: c, rank: i, over: this.ranking[i + 1], first: i === 0 });
      c.rank = i;
    });
    for (const u of ups) if (u.over) this.emit('overtake', u);
  }

  #tickEvents() {
    const ev = this.event;
    if (ev) {
      if (this.time >= ev.until) this.#endEvent(ev);
      return;
    }
    const next = ROUND.events[this.nextEvent];
    if (next && this.progress >= next.at && !this.final) {
      this.nextEvent++;
      this.startEvent(next.type, next.seconds);
    }
  }

  startEvent(type, seconds = 20) {
    if (this.phase !== 'live' || this.event) return false;
    this.#updateRanks();
    const r = this.ranking;
    if (r.length < 2) return false;
    seconds = Math.min(seconds, this.seconds / 6);
    const ev = { type, until: this.time + seconds, seconds };
    if (type === 'duel') {
      let best = Infinity;
      for (let i = 0; i < Math.min(5, r.length - 1); i++) { // 前 6 名里差距最小的一对
        const ratio = r[i].bricks / Math.max(1, r[i + 1].bricks);
        if (ratio < best) { best = ratio; ev.a = r[i]; ev.b = r[i + 1]; }
      }
    }
    if (type === 'comeback') ev.clans = new Set(r.slice(Math.ceil(r.length / 2)));
    for (const c of r) c.window = 0;
    this.event = ev;
    this.emit('eventStart', ev);
    return true;
  }

  #endEvent(ev) {
    this.event = null;
    let winner = null, amount = 0;
    if (ev.type === 'rush') {
      winner = this.ranking.reduce((m, c) => (c.window > (m?.window ?? 0) ? c : m), null);
      if (winner) { amount = Math.round(Math.max(RUSH_BONUS_MIN, winner.bricks * RUSH_BONUS)); this.#credit(winner, amount); }
    } else if (ev.type === 'duel' && ev.a.window !== ev.b.window) {
      winner = ev.a.window > ev.b.window ? ev.a : ev.b;
      const loser = winner === ev.a ? ev.b : ev.a;
      amount = Math.round(loser.bricks * DUEL_STAKE);
      this.#credit(loser, -amount);
      this.#credit(winner, amount);
    }
    this.emit('eventEnd', { event: ev, winner, amount });
  }

  topPlayers(n = 3, clan) {
    return [...this.players.values()].filter((p) => !clan || p.clan === clan).sort((a, b) => b.bricks - a.bricks).slice(0, n);
  }

  #finish() {
    if (this.event) this.#endEvent(this.event);
    this.#updateRanks();
    this.phase = 'result';
    this.resultLeft = ROUND.resultSeconds;
    this.emit('roundEnd', { podium: this.ranking.slice(0, 3), mvps: this.topPlayers(3), champion: this.ranking[0] ?? null });
  }

  skipTo(left) { if (this.phase === 'live') this.elapsed = Math.max(this.elapsed, this.seconds - left); }
}
