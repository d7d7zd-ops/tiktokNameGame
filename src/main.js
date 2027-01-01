import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/lilita-one/latin-ext-400.css';
import '@fontsource/zcool-qingke-huangyou/400.css';
import './ui/style.css';
import { ROUND, GIFTS } from './config.js';
import { Game } from './core/game.js';
import { Simulator } from './live/simulator.js';
import { World } from './world/world.js';
import { Hud } from './ui/hud.js';
import { Panel } from './ui/panel.js';
import { Sound } from './audio.js';
import { t, num, lang, setLang } from './i18n.js';

const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search);
setLang(lang);
const seconds = Math.min(3600, Math.max(30, Number(q.get('round')) || ROUND.seconds));
const game = new Game({ seconds }), sound = new Sound(), sim = new Simulator((e) => game.ingest(e), { lang });
if (q.get('sim') === '0') sim.running = false;
let world; try { world = new World($('scene'), { sound: (n) => sound.play(n) }); } catch (e) { $('go-sub').textContent = t('noGl'); throw e; }
const hud = new Hud($('hud'), game);
const { city, show, director } = world, view = (c) => city.view(c);
const wins = (() => { try { const w = JSON.parse(localStorage.getItem('skyline.wins')); return w && typeof w === 'object' && !Array.isArray(w) ? w : {}; } catch { return {}; } })();

// ---------- 逻辑事件 → 画面 / 声音 ----------
game
  .on('roundStart', () => { city.clear(); city.order = []; show.clear(); director.release(); hud.clear(); sim.reset(); sound.tension = 0; })
  .on('chat', (e) => hud.chat(e))
  .on('join', ({ clan, player, isNew }) => {
    sound.play('join');
    if (isNew) { city.arrange(game.ranking, 0, true); if (game.ranking.length <= 3 || game.elapsed > 20) hud.announce(t('newClan', { s: clan.name }), t('newClanSub'), { color: clan.color, prio: 1, dur: 1.4 }); }
    const v = view(clan); if (v) hud.pop(world.project(v.build.x, v.build.y, v.build.z), `${player.name} ${t('joined', { s: clan.name })}`, clan.color);
  })
  .on('bricks', ({ clan, player, amount, source, gift, count }) => {
    const v = view(clan); if (!v) return;
    if (gift !== 'whale' && gift !== 'dragon') city.throwBricks(clan, Math.min(26, 1 + Math.floor(Math.log2(amount + 1) * (source === 'gift' ? 2 : 0.8))), world.launch(), source === 'gift');
    sound.play('brick');
    if (source === 'join') return;
    if (source === 'gift' || amount > 10 || Math.random() < 0.3) { const p = world.project(v.build.x, v.build.y, v.build.z); hud.pop(p, `${player.name} +${num(amount)}`, clan.color, source === 'gift' && GIFTS[gift].bricks * count > 400); }
  })
  .on('gift', ({ player, clan, gift, count }) => {
    hud.toast(player, gift, count); const v = view(clan); if (!v) return;
    if (gift === 'rose') show.rose(v); else if (gift === 'heart') show.heart(v); else if (gift === 'donut') show.donut(v);
    else if (gift === 'whale') { show.whale(v); director.focus(v, { dur: 6.4, prio: 4, style: 'full' }); hud.announce(t('gift.whale'), `${player.name} → ${clan.name}`, { color: clan.color, prio: 4, dur: 3, icon: gift }); sound.play('whale'); }
    else if (gift === 'dragon') { show.dragon(v); director.focus(v, { dur: 8.4, prio: 6, style: 'full' }); hud.flash('#ffcf5a'); hud.announce(t('gift.dragon'), `${player.name} → ${clan.name}`, { color: '#ffc23a', prio: 6, dur: 4, icon: gift }); sound.play('dragon'); }
    if (GIFTS[gift].coins >= 30) sound.play('gift');
  })
  .on('pending', ({ name, gift }) => hud.announce(t('pending', { n: name, g: t(`gift.${gift}`) }), '', { prio: 2, dur: 2.4, icon: gift }))
  .on('shield', ({ clan }) => { const v = view(clan); if (v) show.shield(v); hud.announce(t('shielded', { s: clan.name }), '', { color: '#6fdcff', prio: 1, dur: 1.5, icon: 'shield' }); })
  .on('attack', ({ clan, target, blocked, amount }) => {
    const a = view(clan), b = view(target); if (!a || !b) return;
    director.versus(a, b, 2.9, 3); show.punch(a, b, blocked, () => hud.pop(world.project(b.build.x, b.build.y, b.build.z), blocked ? t('gift.shield') : `-${num(amount)}`, '#ff5340', true));
    hud.announce(blocked ? t('block', { o: target.name }) : t('hit', { s: clan.name }), blocked ? '' : t('hitSub', { o: target.name, n: num(amount) }), { color: clan.color, prio: 3, icon: 'glove' });
  })
  .on('level', ({ clan, level, up }) => {
    const v = view(clan); if (!v || !up) return;
    show.levelUp(v, level); if (level < 3) return;
    sound.play('level'); director.focus(v, { dur: level >= 5 ? 3.6 : 2.6, prio: level >= 6 ? 3 : 1, style: level >= 5 ? 'rise' : 'top' });
    hud.announce(t(`lv.${level}`), t('levelUp', { s: clan.name }), { color: clan.color, prio: level >= 5 ? 3 : 1, dur: 1.9 });
  })
  .on('overtake', ({ clan, over, first }) => {
    sim.provoke(over.name);
    if (!first) { if (clan.rank < 5 && game.elapsed > 25) { sound.play('over'); hud.announce(t('over', { s: clan.name, o: over.name }), '', { color: clan.color, prio: 1, dur: 1.3 }); } return; }
    city.arrange(game.ranking, 0, true); const v = view(clan); if (!v || game.elapsed < 8) return;
    show.throne(v); director.focus(v, { dur: 4, prio: 5, style: 'top' }); hud.flash(clan.color); sound.play('throne'); hud.announce(t('throne', { s: clan.name }), t('throneSub', { o: over.name }), { color: '#ffc23a', prio: 5, dur: 2.8 });
  })
  .on('eventStart', (ev) => { sound.play('alarm'); hud.announce(t(ev.type), t(`${ev.type}Sub`), { color: ev.type === 'duel' ? ev.a.color : '#ffd04a', prio: 4, dur: 2.2 }); if (ev.type === 'duel') director.versus(view(ev.a), view(ev.b), 7, 4); })
  .on('eventEnd', ({ event, winner, amount }) => {
    if (event.type === 'comeback' || game.phase !== 'live') return;
    if (!winner) { if (event.type === 'duel') hud.announce(t('duelDraw'), '', { prio: 3 }); return; }
    const v = view(winner); hud.announce(t(`${event.type}Win`, { s: winner.name }), t(`${event.type}WinSub`, { n: num(amount) }), { color: winner.color, prio: 4, dur: 2.6 }); sound.play('throne');
    if (v) { director.focus(v, { dur: 3.4, prio: 4, style: 'top' }); show.confetti(v.top, 120); for (let i = 0; i < 3; i++) show.after(i * 0.25, () => show.firework(v.top)); city.throwBricks(winner, 24, world.launch(), true); }
  })
  .on('final', () => { sound.play('alarm'); sound.tension = 1; hud.flash('#ff6aa0'); hud.announce(t('final'), t('finalSub'), { color: '#ff7ab0', prio: 7, dur: 2.8 }); })
  .on('clanRemoved', ({ clan }) => { city.remove(clan); city.order = city.order.filter((c) => c !== clan); })
  .on('roundEnd', (r) => {
    sound.tension = 0; sound.play('throne'); hud.flash('#ffd98a');
    if (r.champion) {
      const n = r.champion.name; wins[n] = (Object.hasOwn(wins, n) ? wins[n] : 0) + 1; try { localStorage.setItem('skyline.wins', JSON.stringify(wins)); } catch { /* 无存储权限时只保留本次 */ }
      city.arrange(game.ranking, 0, true); const v = view(r.champion);
      if (v) { director.release(); director.focus(v, { dur: ROUND.resultSeconds, prio: 99, style: 'result' }); show.beam(v, v.color, 5, 3, 110); for (let i = 0; i < 22; i++) show.after(0.3 + i * 0.5, () => show.firework(v.top.clone().add({ x: (Math.random() - 0.5) * 16, y: Math.random() * 7 - 2, z: -3 }))); }
    }
    hud.result(r, wins);
  });
hud.onTick = (s) => sound.play('tick', s <= 3 ? 1 : 0);

// ---------- 控制台 ----------
let manual = 0;
const panel = new Panel($('panel'), {
  chat: (name, text) => { // 固定昵称沿用同一观众；留空则每条都是新观众
    const id = name ? `host:${name}` : `host:#${++manual}`; game.ingest({ type: 'chat', user: { id, name: name || `${lang === 'zh' ? '观众' : 'viewer'}${manual}` }, text });
  },
  gift: (gift, s) => { if (!game.clans.has(s)) return; const user = { id: `patron:${s}`, name: lang === 'zh' ? `${s}家贵客` : `${s} patron` }; if (!game.players.has(user.id)) game.ingest({ type: 'chat', user, text: `#${s}` }); game.ingest({ type: 'gift', user, gift, count: 1 }); },
  sim: (o) => Object.assign(sim, o), event: (e) => game.startEvent(e, e === 'duel' ? 25 : 20), skip: () => game.skipTo(Math.min(ROUND.finalSeconds, game.seconds / 3)), end: () => game.skipTo(0), restart: () => game.start(),
  length: (s) => { game.seconds = s; game.start(); }, safe: (on) => { $('stage').classList.toggle('safe', on); layout(); }, feed: (on) => $('stage').classList.toggle('nofeed', !on), sound: (on) => sound.toggle(on),
  lang: (l) => { setLang(l); sim.lang = l; sim.reset(); hud.static(); panel.render(); applyText(); }, remove: (n) => game.removeClan(n),
});
function applyText() { document.title = t('title'); $('go').textContent = t('start'); $('go-sub').textContent = t('startSub'); $('go-title').textContent = t('title'); $('panel-toggle').ariaLabel = t('panel'); }
const togglePanel = () => { document.body.classList.toggle('nopanel'); layout(); };
$('panel-toggle').onclick = togglePanel;
addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'h' && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) togglePanel(); });

// ---------- 布局：竖屏 9:16 舞台 ----------
const obs = q.has('obs');
if (obs || innerWidth < 820) document.body.classList.add('nopanel');
document.body.classList.toggle('obs', obs);
function layout() {
  const open = !document.body.classList.contains('nopanel') && innerWidth >= 820, W = innerWidth - (open ? 340 : 0), H = innerHeight;
  let w = W, h = H; if (W / H > 0.64) w = Math.round((H * 9) / 16); else if (W / H < 0.44) h = Math.round(W / 0.44);
  const s = $('stage'); s.style.width = `${w}px`; s.style.height = `${h}px`; s.style.setProperty('--u', `${w / 100}px`);
  const safe = s.classList.contains('safe'), pad = safe ? 0.07 : 0, foot = safe ? 0.22 : 0; s.style.setProperty('--pt', `${h * pad}px`); s.style.setProperty('--pb', `${h * foot}px`);
  const u = w / 100; director.safe.top = 1 - (2 * (h * pad + 31 * u)) / h; director.safe.bottom = -1 + (2 * (h * foot + (safe ? 12 : 30) * u)) / h;
  world.resize(w, h);
}
addEventListener('resize', layout); layout(); applyText();

// ---------- 主循环 ----------
let last = performance.now(), started = false;
function step(raw) {
  const dt = Math.min(0.1, raw);
  if (started) { sim.tick(dt, game.progress, game.final); game.tick(dt); }
  else if (sim.running && game.elapsed < game.seconds * 0.4) { const k = game.elapsed < 45 ? 4 : 1; sim.tick(dt * k, 0.1, false); game.tick(dt * k); } // 开播前的演示城市，正式开局时清空
  world.update(dt, raw, { progress: game.phase === 'result' ? 1 : game.progress, live: game.phase === 'live', gameTime: game.time, ranking: game.ranking });
  director.event = !!game.event; hud.update(dt, world); panel.update(game.ranking);
}
function frame(now) { const raw = (now - last) / 1000; last = now; step(raw); requestAnimationFrame(frame); }
director.locked = true; game.start();
function go() { if (started) return; started = true; director.locked = false; $('intro').classList.add('out'); document.body.classList.add('on'); sound.start(); game.round = 0; game.start(); }
$('go').onclick = go;
Promise.race([Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('40px "ZCOOL QingKe HuangYou"', '姓氏天际线')]), new Promise((r) => setTimeout(r, 2500))]).catch(() => {}).finally(() => {
  $('go').disabled = false; if (obs || q.has('auto')) go(); requestAnimationFrame((n) => { last = n; frame(n); });
});

// 接入真实直播：适配器只需调用 skyline.ingest(event)，格式见 README
window.skyline = { ingest: (e) => game.ingest(e), game, sim, world, step };
