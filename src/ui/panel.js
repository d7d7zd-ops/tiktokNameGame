import { GIFTS } from '../config.js';
import { t, lang } from '../i18n.js';
import { el, giftIcon } from './dom.js';

// 主播/调试控制台：模拟弹幕、礼物和场控
export class Panel {
  constructor(root, api) { this.root = root; this.api = api; this.seq = 0; this.vals = { nick: '', text: '', heat: 1, sim: true, safe: false, feed: true, sound: true, len: 300, who: '' }; this.render(); }
  #field(id, label, node) { node.id = id; const l = el('label', '', label, node); l.htmlFor = id; return l; }
  render() {
    const v = this.vals, api = this.api, btn = (txt, fn, cls = '') => { const b = el('button', cls, txt); b.type = 'button'; b.onclick = fn; return b; };
    const input = (ph, key) => { const i = el('input'); i.placeholder = ph; i.value = v[key]; i.maxLength = 40; i.oninput = () => { v[key] = i.value; }; return i; };
    const check = (id, key, label, fn) => { const c = el('input'); c.type = 'checkbox'; c.id = id; c.checked = v[key]; c.onchange = () => { v[key] = c.checked; fn(c.checked); }; const l = el('label', 'chk', c, label); l.htmlFor = id; return l; };
    const text = input(t('text'), 'text'), nick = input(t('nick'), 'nick'), form = el('form', 'line', this.#field('p-nick', t('nick'), nick), this.#field('p-text', t('sendChat'), text), el('button', 'pri', t('send')));
    form.onsubmit = (e) => { e.preventDefault(); if (text.value.trim()) api.chat(nick.value.trim(), text.value); text.value = v.text = ''; };
    this.who = el('select'); this.who.onchange = () => { v.who = this.who.value; };
    const heat = el('input'); Object.assign(heat, { type: 'range', min: 0.2, max: 4, step: 0.1, value: v.heat }); heat.oninput = () => { v.heat = +heat.value; api.sim({ intensity: v.heat }); };
    const len = el('select', '', [60, 180, 300, 600].map((s) => { const o = el('option', '', t('min', { n: s / 60 })); o.value = s; return o; })); len.value = v.len; len.onchange = () => { v.len = +len.value; api.length(v.len); };
    this.clans = el('ul', 'clans'); this.key = null;
    this.root.replaceChildren(
      el('h1', '', t('panel')), form,
      el('section', '', this.#field('p-who', t('who'), this.who), el('div', 'gifts', Object.keys(GIFTS).map((k) => { const b = btn('', () => api.gift(k, this.who.value)); b.append(giftIcon(k), el('span', '', t(`gift.${k}`)), el('small', '', t('coins', { n: GIFTS[k].coins }))); return b; }))),
      el('section', '', check('p-sim', 'sim', t('sim'), (on) => api.sim({ running: on })), this.#field('p-heat', t('heat'), heat)),
      el('section', '', el('h2', '', t('events')), el('div', 'btns', btn(t('duel'), () => api.event('duel')), btn(t('rush'), () => api.event('rush')), btn(t('comeback'), () => api.event('comeback')), btn(t('skip'), () => api.skip()), btn(t('end'), () => api.end()), btn(t('restart'), () => api.restart())), this.#field('p-len', t('length'), len)),
      el('section', '', el('h2', '', t('view')), el('div', 'btns', check('p-safe', 'safe', t('safe'), api.safe), check('p-feed', 'feed', t('feed'), api.feed), check('p-sound', 'sound', t('sound'), api.sound), btn(t('lang'), () => api.lang(lang === 'zh' ? 'en' : 'zh')))),
      el('section', '', el('h2', '', t('clans')), this.clans), el('p', 'note', t('hide')));
  }
  update(ranking) {
    const key = ranking.map((c) => c.name).sort().join('|'); if (key === this.key) return; this.key = key;
    const sorted = [...ranking].sort((a, b) => a.name.localeCompare(b.name));
    this.who.replaceChildren(...sorted.map((c) => { const o = el('option', '', c.name); o.value = c.name; return o; })); if (sorted.some((c) => c.name === this.vals.who)) this.who.value = this.vals.who;
    this.clans.replaceChildren(...(sorted.length ? sorted.map((c) => { const b = el('button', '', t('remove')); b.type = 'button'; b.onclick = () => this.api.remove(c.name); const li = el('li', '', el('b', '', c.name), b); li.style.setProperty('--c', c.color); return li; }) : [el('li', 'none', t('empty'))]));
  }
}
