import { GIFTS, LEVELS } from '../config.js';
import { floorsOf } from '../core/game.js';
import { t, num } from '../i18n.js';
import { el, giftIcon } from './dom.js';
import { SLOTS } from '../world/city.js';

const CROWN = '<svg viewBox="0 0 24 18" aria-hidden="true"><path d="M2 4l5 5 5-8 5 8 5-5-2 13H4z" fill="currentColor"/></svg>';
const html = (c, s) => { const e = el('span', c); e.innerHTML = s; return e; };
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export class Hud {
  constructor(root, game) {
    this.root = root; this.game = game; this.tags = new Map(); this.queue = []; this.busy = 0; this.slow = 0; this.toasts = [];
    const A = this.a = {};
    root.append(
      A.tags = el('div', 'tags'), A.pops = el('div', 'pops'),
      el('header', 'top', el('div', 'brand', A.title = el('b'), A.round = el('small')), A.timer = el('div', 'timer', '5:00'), A.mult = el('div', 'mult')),
      A.chase = el('div', 'chase'),
      el('div', 'sides', el('section', 'board', A.boardT = el('h2'), A.board = el('ol')), el('section', 'heroes', A.heroT = el('h2'), A.heroes = el('ol'))),
      A.toast = el('div', 'toasts'), A.big = el('div', 'big'), A.feed = el('div', 'feed'),
      el('footer', 'foot', A.cta = el('div', 'cta', A.ctaM = el('b'), A.ctaS = el('small')), A.legend = el('ul', 'legend')),
      A.flash = el('div', 'flash'), A.count = el('div', 'count'), A.result = el('div', 'result'));
    this.static();
  }
  static() {
    const A = this.a; A.title.textContent = t('title'); A.mult.textContent = t('x2'); A.boardT.textContent = t('board'); A.heroT.textContent = t('heroes'); A.ctaM.textContent = t('cta'); A.ctaS.textContent = t('ctaSub');
    A.legend.replaceChildren(...Object.keys(GIFTS).map((k) => { const li = el('li', `g-${k}`, giftIcon(k), el('b', '', t(`fx.${k}`)), el('small', '', t('coins', { n: GIFTS[k].coins }))); return li; }));
    for (const x of this.tags.values()) x.el.remove(); this.tags.clear(); this.slow = 0;
  }
  clear() { this.a.feed.replaceChildren(); this.a.toast.replaceChildren(); this.a.pops.replaceChildren(); this.queue = []; this.toasts = []; }

  // ---------- 中央大字播报（按优先级排队） ----------
  announce(main, sub, { color = '#ffd04a', prio = 1, dur = 2.1, icon } = {}) {
    if (this.queue.length > 2) { this.queue.sort((a, b) => b.prio - a.prio); this.queue.length = 2; }
    this.queue.push({ main, sub, color, prio, dur, icon });
  }
  #big(dt) {
    this.busy -= dt; if (this.busy > 0 || !this.queue.length) return;
    this.queue.sort((a, b) => b.prio - a.prio); const q = this.queue.shift(); this.busy = q.dur + 0.15;
    const e = el('div', `bigin p${q.prio}`, q.icon ? giftIcon(q.icon) : null, el('b', '', q.main), q.sub ? el('span', '', q.sub) : null); e.style.setProperty('--c', q.color); e.style.setProperty('--d', `${q.dur}s`);
    this.a.big.replaceChildren(e);
  }
  toast(player, gift, count) { // 同一人同一礼物合并连击
    const key = `${player.id}/${gift}`, old = this.toasts.find((x) => x.key === key);
    if (old) { old.n += count; old.left = 3; old.c.textContent = `×${old.n}`; old.c.getAnimations().forEach((a) => a.cancel()); old.c.animate([{ transform: 'scale(1.9)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); return; }
    const c = el('em', '', `×${count}`), e = el('div', 'toast', el('div', '', el('b', '', player.name), el('small', '', `${player.clan.name} ${t('sent')} ${t(`gift.${gift}`)}`)), giftIcon(gift), c);
    e.style.setProperty('--c', player.clan.color); this.a.toast.append(e); this.toasts.push({ key, n: count, c, e, left: 3 });
    if (this.toasts.length > 3) this.toasts.shift().e.remove();
  }
  chat({ name, text, clan }) { const b = el('b', '', name), p = el('p', '', clan ? el('i', '', clan.name) : null, b, el('span', '', text)); if (clan) p.style.setProperty('--c', clan.color); this.a.feed.append(p); while (this.a.feed.children.length > 5) this.a.feed.firstChild.remove(); }
  pop(pos, text, color, big) { if (this.a.pops.children.length > 9) return; const e = el('span', big ? 'pop bigpop' : 'pop', text); e.style.left = `${pos.x + (Math.random() - 0.5) * 60}px`; e.style.top = `${pos.y}px`; e.style.setProperty('--c', color); e.onanimationend = () => e.remove(); this.a.pops.append(e); }
  flash(color = '#fff') { this.a.flash.style.background = color; this.a.flash.getAnimations().forEach((a) => a.cancel()); this.a.flash.animate([{ opacity: 0.55 }, { opacity: 0 }], { duration: 600, easing: 'ease-out' }); }

  // ---------- 岛屿名牌 ----------
  #tags(world) {
    const seen = new Set(), vis = this.game.phase === 'live' && !world.director.shot;
    const place = (key, x, y, z, make, fill) => {
      let q = this.tags.get(key); if (!q) { q = { el: make() }; this.tags.set(key, q); this.a.tags.append(q.el); } seen.add(key);
      const p = world.project(x, y, z); q.el.style.transform = `translate(-50%,0) translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; q.el.style.opacity = vis && p.ok ? 1 : 0; fill?.(q);
    };
    for (const [clan, v] of world.city.views) { if (v.gone) continue;
      place(clan, v.pos.x, v.pos.y - 0.5, v.pos.z + 3.9 * v.scale * (v.wide ?? 1), () => { const e = el('div', 'tag', el('i'), el('b', '', clan.name), el('span')); e.style.setProperty('--c', clan.color); return e; },
        (q) => { const s = `${v.slot}|${Math.floor(v.shown)}|${v.level}`; if (q.s === s) return; q.s = s; const [i, , f] = q.el.children; i.textContent = v.slot + 1; f.textContent = t('floor', { n: Math.floor(floorsOf(clan.bricks)) }); q.el.classList.toggle('first', v.slot === 0); }); }
    for (let i = world.city.order.length; i < 3 && this.game.phase === 'live'; i++) { const s = SLOTS[i]; place(`open${i}`, s.x * world.city.spread, s.y + 3, s.z, () => el('div', 'tag open', el('b', '', t('wait')), el('span', '', t('waitSub')))); }
    for (const [k, q] of this.tags) if (!seen.has(k)) { q.el.remove(); this.tags.delete(k); }
  }

  #nameChip(c) { const e = el('b', 'nm', c.name); e.style.setProperty('--c', c.color); return e; }
  #chase() {
    const g = this.game, r = [...g.ranking].sort((a, b) => b.bricks - a.bricks || a.rank - b.rank), ev = g.event, box = this.a.chase, left = ev ? Math.ceil(ev.until - g.time) : 0;
    box.className = `chase ${ev ? `ev ev-${ev.type}` : ''}`; box.hidden = g.phase !== 'live' || !r.length;
    if (!r.length) return;
    const bar = (pct, a, b) => { const e = el('div', 'bar', el('i')); e.firstChild.style.width = `${pct}%`; e.style.setProperty('--a', a); e.style.setProperty('--b', b); return e; };
    if (ev?.type === 'duel') {
      const a = ev.a.window, b = ev.b.window, p = a + b ? 12 + (76 * a) / (a + b) : 50;
      return box.replaceChildren(el('div', 'vs', this.#nameChip(ev.a), el('em', '', `${t('duel')} ${left}s`), this.#nameChip(ev.b)), bar(p, ev.a.color, ev.b.color), el('div', 'row', el('span', '', `+${num(a)}`), el('small', '', t('duelSub')), el('span', '', `+${num(b)}`)));
    }
    if (ev?.type === 'rush') { const top = [...r].sort((a, b) => b.window - a.window).slice(0, 3), m = Math.max(1, top[0].window); return box.replaceChildren(el('div', 'vs', el('em', '', `${t('rush')} ${left}s`), el('small', '', t('rushSub'))), ...top.map((c) => { const q = el('div', 'rline', this.#nameChip(c), bar((c.window / m) * 100, c.color, 'rgba(255,255,255,.14)'), el('span', '', `+${num(c.window)}`)); return q; })); }
    if (ev?.type === 'comeback') return box.replaceChildren(el('div', 'vs', el('em', '', `${t('comeback')} ${left}s`)), el('div', 'chips', [...ev.clans].slice(0, 6).map((c) => this.#nameChip(c))), el('small', '', t('comebackSub')));
    // 找前 5 名里最胶着的一对，直接告诉观众差多少、送什么能反超
    let best = null, ratio = 0; for (let i = 0; i < Math.min(4, r.length - 1); i++) { const q = r[i + 1].bricks / Math.max(1, r[i].bricks) + (i === 0 ? 0.12 : 0); if (q > ratio) { ratio = q; best = i; } }
    if (best === null) return box.replaceChildren(el('div', 'row', el('span', '', t('lead', { a: r[0].name }))));
    const a = r[best], b = r[best + 1], gap = a.bricks - b.bricks + 1, mul = g.multiplier(b); let pick = null;
    for (const k of ['rose', 'heart', 'donut', 'shield', 'whale', 'dragon']) { const c = Math.ceil(gap / (GIFTS[k].bricks * mul)); if (c <= 9 && (!pick || c * GIFTS[k].coins < pick.cost)) pick = { k, c, cost: c * GIFTS[k].coins }; }
    box.replaceChildren(el('div', 'row', el('span', '', t('chase', { a: a.name, b: b.name, n: num(gap) })), pick ? el('em', 'hint', giftIcon(pick.k), t('chaseGift', { c: pick.c, g: t(`gift.${pick.k}`) })) : null), bar((b.bricks / Math.max(1, a.bricks)) * 100, b.color, a.color));
  }
  #board() {
    const g = this.game, r = g.ranking.slice(0, 5), m = Math.max(1, r[0]?.bricks ?? 1);
    this.a.board.replaceChildren(...r.map((c, i) => { const li = el('li', i ? '' : 'first', i ? el('i', '', i + 1) : html('cr', CROWN), el('b', '', c.name), el('span', '', num(c.bricks)), el('u')); li.style.setProperty('--c', c.color); li.style.setProperty('--w', `${Math.max(4, (c.bricks / m) * 100)}%`); return li; }));
    this.a.heroes.replaceChildren(...g.topPlayers(4).map((p) => { const li = el('li', '', el('i', '', p.clan.name), el('b', '', p.name), el('span', '', num(p.bricks))); li.style.setProperty('--c', p.clan.color); return li; }));
  }

  result({ podium, mvps }, wins) {
    const box = this.a.result; box.hidden = false; this.queue = [];
    if (!podium.length) return box.replaceChildren(el('h2', '', t('nobody')), this.nextEl = el('p', 'next'));
    const [a] = podium, col = (c, i) => { const e = el('li', `pod p${i + 1}`, el('b', '', c.name), el('span', '', `${t('floor', { n: Math.floor(floorsOf(c.bricks)) })}`), el('small', '', t(`lv.${c.level}`)), el('div', '', String(i + 1))); e.style.setProperty('--c', c.color); return e; };
    const hall = Object.entries(wins).sort((x, y) => y[1] - x[1]).slice(0, 5);
    box.replaceChildren(el('h2', '', t('champion')), (() => { const e = el('div', 'champ', html('cr', CROWN), el('b', '', a.name), el('small', '', t('crowned', { n: wins[a.name] ?? 1 }))); e.style.setProperty('--c', a.color); return e; })(),
      el('ol', 'podium', [podium[1] && col(podium[1], 1), col(a, 0), podium[2] && col(podium[2], 2)]),
      el('div', 'cols', el('section', '', el('h3', '', t('mvp')), el('ol', '', mvps.map((p) => el('li', '', el('b', '', p.name), el('span', '', `${p.clan.name} ${num(p.bricks)}`))))), el('section', '', el('h3', '', t('hall')), el('ol', '', hall.map(([n, w]) => el('li', '', el('b', '', n), el('span', '', `×${w}`)))))), this.nextEl = el('p', 'next'));
  }

  update(dt, world) {
    const g = this.game, A = this.a; this.#big(dt); this.#tags(world);
    for (const x of this.toasts) { x.left -= dt; if (x.left <= 0) x.e.remove(); } this.toasts = this.toasts.filter((x) => x.left > 0);
    this.slow -= dt; if (this.slow > 0) return; this.slow = 0.25;
    A.round.textContent = t('round', { n: g.round }); A.timer.textContent = mmss(Math.ceil(g.left)); A.timer.classList.toggle('hot', g.final && g.phase === 'live'); A.mult.classList.toggle('on', g.final && g.phase === 'live');
    this.root.classList.toggle('ended', g.phase === 'result');
    if (g.phase === 'result') { if (this.nextEl) this.nextEl.textContent = t('next', { n: Math.max(0, Math.ceil(g.resultLeft)) }); } else A.result.hidden = true;
    const s = Math.ceil(g.left), c = g.phase === 'live' && s <= 10 && s > 0 ? String(s) : ''; if (A.count.textContent !== c) { A.count.textContent = c; if (c) { A.count.getAnimations().forEach((a) => a.cancel()); A.count.animate([{ transform: 'translate(-50%,-50%) scale(1.8)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0.95, offset: 0.25 }, { transform: 'translate(-50%,-50%) scale(.9)', opacity: 0 }], { duration: 950 }); this.onTick?.(s); } }
    this.#chase(); this.#board();
  }
}
