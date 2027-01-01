import * as THREE from 'three';
import { LEVELS, MAX_ISLANDS, MAX_RENDER_FLOORS } from '../config.js';
import { floorsOf } from '../core/game.js';
import { Inst, trs, clamp, damp, ease, rng, mat4 } from './kit.js';
import { floorGeos, crownGeos, podiumGeo, islandGeo, propGeos, CROWN_H } from './models.js';
import { buildSign } from './sign.js';

// 合影式站位：冠军居中最高，名次越低越靠前靠下，竖屏里互不遮挡
export const SLOTS = [[0, 5, -13], [-8.6, 2.4, -7], [8.6, 2.4, -7], [-4.7, -2.6, 2], [4.7, -2.6, 2], [-9.6, -6, 9], [0, -6.6, 9.5], [9.6, -6, 9], [-5, -10, 16], [5, -10, 16]].map((p) => new THREE.Vector3(...p));
const HEADROOM = LEVELS.map((l) => l.hf);
const A = new THREE.Matrix4(), B = new THREE.Matrix4(), R = new THREE.Matrix4(), V = new THREE.Vector3();
const WHITE = new THREE.Color('#fff'), FLAME = new THREE.Color('#ff9a3c'), GOLD = new THREE.Color('#ffc545');

// 每层的收分/扭转，五种天际线性格由姓氏决定
function profile(style, level, i, n) {
  if (level < 4) return [1, 0];
  const u = i / Math.max(8, n - 1);
  switch (style) {
    case 0: return [1.06 - 0.13 * Math.floor(u * 3.999), 0];
    case 1: return [1.04 - 0.24 * u, i * 0.05];
    case 2: return [1.14 - 0.46 * u, 0];
    case 3: return [0.72 + 0.4 * Math.sin(Math.PI * (0.22 + u * 0.72)), 0];
    default: { const b = Math.floor(i / 5); return [(b % 2 ? 0.86 : 1.04) - 0.1 * u, (b % 2) * (Math.PI / 4)]; }
  }
}

export class City {
  constructor(scene, fx) {
    this.scene = scene; this.fx = fx; this.views = new Map(); this.order = []; this.settle = 0; this.time = 0; this.spread = 1; this.signScale = 1;
    const N = MAX_ISLANDS + 4, I = (g, c, o) => new Inst(scene, g, c, o);
    this.props = propGeos();
    this.floors = floorGeos().map((v, l) => v.map((g) => I(g, l < 2 ? N : l === 2 ? N * 7 : Math.min(N, 12) * (l < 5 ? 30 : l < 7 ? 72 : MAX_RENDER_FLOORS))));
    this.crowns = crownGeos().map((g) => I(g, N));
    this.podium = I(podiumGeo(), N);
    this.islands = [0, 1, 2, 3].map((t) => I(islandGeo(t), N));
    const P = this.props;
    this.p = { worker: I(P.worker, 140, { shadow: false }), crane: I(P.crane, N), crown: I(P.crown, 2, { shadow: false }), halo: I(P.halo, 40, { shadow: false }), balloon: I(P.balloon, 6), bird: I(P.bird, 40, { shadow: false }),
      lantern: I(P.lantern, 90, { shadow: false }), car: I(P.car, 120, { shadow: false }), brick: I(P.brick, 420, { shadow: false }), donut: I(P.donut, 6), glove: I(P.glove, 4), whale: I(P.whale, 2), scale: I(P.scale, 160, { shadow: false }), dragonHead: I(P.dragonHead, 2, { shadow: false }) };
    this.p.bird.mesh.material = this.p.bird.mesh.material.clone(); this.p.bird.mesh.material.onBeforeCompile = this.p.car.mesh.material.onBeforeCompile; this.p.bird.mesh.material.side = THREE.DoubleSide;
    this.all = [...this.floors.flat(), ...this.crowns, this.podium, ...this.islands, ...Object.values(this.p)];
    const r = rng(5);
    this.lanterns = Array.from({ length: 80 }, () => ({ x: (r() - 0.5) * 90, z: -50 + r() * 70, o: r() * 70, v: 1 + r() * 1.3, s: 0.6 + r() * 0.8 }));
    this.bricks = [];
  }

  view(clan) { return this.views.get(clan); }

  #spawn(clan, slot) {
    const color = new THREE.Color(clan.color), p = SLOTS[slot];
    const v = { clan, color, slot, pos: new THREE.Vector3(p.x, -30, p.z), vel: new THREE.Vector3(), floors: [], shown: 0, level: clan.level, style: clan.seed % 5, shape: (clan.seed >>> 3) % 2, tier: 0, flash: 1, shake: 0, seed: clan.seed % 97, scale: 1, crownY: 0, topY: 2, top: new THREE.Vector3(), build: new THREE.Vector3(), phase: (clan.seed % 63) / 10, gone: false };
    v.sign = buildSign(this.scene, clan.name, color, this.props);
    this.views.set(clan, v);
    return v;
  }

  clear() { for (const v of this.views.values()) v.gone = true; }
  remove(clan) { const v = this.views.get(clan); if (v) v.gone = true; }

  // 排名 → 站位。首位立即换，其余每隔几秒结算一次，避免岛屿乱跳
  arrange(ranking, dt, force) {
    this.settle -= dt;
    const want = ranking.slice(0, MAX_ISLANDS), cur = this.order;
    const changed = want.length !== cur.length || want.some((c, i) => c !== cur[i]);
    if (!changed || !(force || this.settle <= 0 || want.length !== cur.length || want[0] !== cur[0])) return;
    this.settle = 3.5;
    for (const c of cur) if (!want.includes(c)) this.remove(c);
    this.order = want.slice();
    want.forEach((c, i) => { const v = this.views.get(c); if (v) { v.slot = i; v.gone = false; } else this.#spawn(c, i); });
  }

  throwBricks(clan, n, from, big) {
    const v = this.views.get(clan); if (!v) return;
    for (let i = 0; i < n && this.bricks.length < 400; i++) this.bricks.push({ v, t: -i * 0.035 - Math.random() * 0.1, d: 0.85 + Math.random() * 0.35, from: new THREE.Vector3(from.x + (Math.random() - 0.5) * 3, from.y + (Math.random() - 0.5) * 2, from.z + (Math.random() - 0.5) * 2), lift: 4 + Math.random() * 5, spin: Math.random() * 6, s: big ? 1.7 : 1.15, ox: Math.random() - 0.5, oz: Math.random() - 0.5 });
  }

  update(dt, t, camera, live) {
    this.time = t;
    for (const i of this.all) i.begin();
    const lead = this.order[0] && this.views.get(this.order[0]); this.spread = damp(this.spread, 1 + clamp(((lead?.topY ?? 0) - 14) / 34) * 0.5, 0.8, dt);
    const yaw = Math.atan2(camera.position.x, camera.position.z + 4);
    for (const [clan, v] of this.views) { this.#tower(v, dt, t, yaw, live); if (v.gone && v.pos.y < -34) { v.sign.userData.dispose(); this.views.delete(clan); } }
    this.#bricks(dt); this.#ambient(t, dt);
  }

  flush() { for (const i of this.all) i.end(); }

  #tower(v, dt, t, yaw, live) {
    const clan = v.clan, fx = this.fx;
    // --- 岛屿移动 ---
    const s = SLOTS[v.slot], tx = s.x * this.spread, ty = v.gone ? -42 : s.y + Math.sin(t * 0.7 + v.phase) * 0.28, tz = s.z, k = v.gone ? 1.2 : 7, c = v.gone ? 1.6 : 4.2;
    v.vel.x += ((tx - v.pos.x) * k - v.vel.x * c) * dt; v.vel.y += ((ty - v.pos.y) * k - v.vel.y * c) * dt; v.vel.z += ((tz - v.pos.z) * k - v.vel.z * c) * dt;
    v.pos.addScaledVector(v.vel, dt);
    v.flash = Math.max(0, v.flash - dt * 1.6); v.shake = Math.max(0, v.shake - dt * 1.3);
    const first = v.slot === 0 && !v.gone; v.scale = damp(v.scale, first ? 1.16 : 1, 3, dt);
    const sh = v.shake * 0.07;
    trs(R, v.pos.x, v.pos.y, v.pos.z, v.vel.z * 0.012 + Math.sin(t * 31) * sh, Math.sin(t * 0.16 + v.phase) * 0.22 + 0.25, -v.vel.x * 0.014 + Math.sin(t * 27 + 1) * sh, v.scale, v.scale, v.scale);
    const tier = v.level < 2 ? 0 : v.level < 4 ? 1 : v.level < 7 ? 2 : 3;
    if (tier !== v.tier) { v.tier = tier; v.flash = 1; }
    this.islands[tier].push(R, v.color, v.seed, v.flash * 0.25);

    // --- 楼层增减 ---
    const goal = Math.min(MAX_RENDER_FLOORS, floorsOf(clan.bricks)), gap = goal - v.shown;
    v.shown += Math.sign(gap) * Math.min(Math.abs(gap), dt * Math.max(2.5, Math.abs(gap) * 1.3));
    if (v.level !== clan.level) { // 换装波从底楼一路卷到楼顶
      v.level = clan.level; const step = Math.min(0.045, 1.1 / Math.max(1, v.floors.length));
      v.floors.forEach((f, i) => { f.from = f.level; f.level = v.level; f.flip = t + 0.15 + i * step; });
    }
    const n = Math.max(1, Math.floor(v.shown + 1e-6));
    while (v.floors.length < n) v.floors.push({ level: v.level, from: v.level, born: t, flip: -9 });
    while (v.floors.length > n) { v.floors.pop(); V.set(v.pos.x, v.build.y, v.pos.z); fx.dust.burst(V, 10, 4, [v.color, WHITE], { life: 1.2, size: 0.4, g: 9, shape: 1 }); }

    // --- 逐层摆放 ---
    let y = 0.06, wTop = 1, rTop = 0, lvTop = v.level, N = v.floors.length;
    const high = v.floors[0].level >= 3;
    if (high) { trs(A, 0, 0, 0, 0, 0, 0, 1, 1, 1); this.podium.push(B.multiplyMatrices(R, A), v.color, v.seed, v.flash * 0.5); y = 0.5; }
    for (let i = 0; i < N; i++) {
      const f = v.floors[i], age = t - f.born, fk = (t - f.flip) / 0.4, lv = fk < 0.45 && f.flip > 0 ? f.from : f.level;
      let [w, r] = profile(v.style, lv, i, N), drop = 0, fl = v.flash * 0.35;
      if (age < 0.5) { const q = age / 0.5; drop = (1 - ease.bounce(q)) * 2.6; w *= 1 + 0.18 * (1 - q); fl += (1 - q) * 0.9; }
      if (fk > 0 && fk < 1) { const q = Math.sin(fk * Math.PI); w *= 1 + q * 0.28; r += ease.io(fk) * Math.PI / 2 - Math.PI / 2 * (fk > 0.45 ? 1 : 0); fl += q * 1.3; }
      const hf = HEADROOM[lv], sway = (i / 100) ** 2 * Math.sin(t * 0.9 + v.phase) * 0.35;
      trs(A, sway, y + drop, 0, 0, r, 0, w, 1, w);
      const set = this.floors[lv]; set[v.shape % set.length].push(B.multiplyMatrices(R, A), v.color, v.seed + i, fl);
      y += hf * clamp(age / 0.3 + 0.2); wTop = w; rTop = r; lvTop = lv;
    }
    v.crownY = damp(v.crownY || y, y, 16, dt);
    const sq = 1 + v.flash * 0.15, kx = lvTop < 4 ? 1 : wTop; // 低楼层屋顶保持原尺寸
    trs(A, 0, v.crownY, 0, 0, rTop, 0, kx * sq, 1 / sq, kx * sq); this.crowns[lvTop].push(B.multiplyMatrices(R, A), v.color, v.seed, v.flash * 0.6);
    v.topY = (v.crownY + CROWN_H[lvTop]) * v.scale;
    v.build.set(0, v.crownY, 0).applyMatrix4(R);
    if (lvTop === 7) for (let i = 0; i < 3; i++) { trs(A, 0, v.crownY + 1.2 + i * 1.7, 0, Math.sin(t * 0.8 + i * 2) * 0.16, t * (i % 2 ? -0.7 : 0.9), Math.cos(t * 0.7 + i) * 0.16, 3.1 - i * 0.55, 3.1 - i * 0.55, 3.1 - i * 0.55); this.p.halo.push(B.multiplyMatrices(R, A), v.color, i); }
    if (live && lvTop >= 2 && lvTop < 7) { trs(A, 1.25 * wTop, v.crownY + 0.4, -0.9 * wTop, 0, Math.sin(t * 0.35 + v.phase) * 1.3 - 0.6, 0, 1, 1, 1); this.p.crane.push(B.multiplyMatrices(R, A), v.color, v.seed); }
    if (lvTop >= 5) for (let i = 0; i < 8; i++) { // 空中车流
      const d = i % 2 ? 1 : -1, a = t * (0.35 + (i % 3) * 0.12) * d + i * 1.7, rad = 3.2 + (i % 3) * 0.5; trs(A, Math.cos(a) * rad, 3 + ((i * 3.7 + v.seed) % Math.max(4, v.crownY - 3)), Math.sin(a) * rad, 0, -a + (d > 0 ? Math.PI : 0), 0, 1, 1, 1); this.p.car.push(B.multiplyMatrices(R, A), i % 3 ? v.color : WHITE, i); }

    // --- 喷气小工人：真实成员的化身，围着施工面忙碌 ---
    const wn = live && !v.gone ? Math.min(9, clan.members) : 0;
    for (let i = 0; i < wn; i++) {
      const a = t * (0.5 + (i % 3) * 0.13) * (i % 2 ? 1 : -1) + i * 2.4, rad = 2.9 + (i % 3) * 0.55, wy = Math.max(0.9, v.crownY - 0.6 - (i % 4) * 1.1 + Math.sin(t * 2 + i) * 0.25), dir = i % 2 ? 1 : -1;
      trs(A, Math.cos(a) * rad, wy, Math.sin(a) * rad, 0.2, -a + (dir > 0 ? 0 : Math.PI), 0, 1.25, 1.25, 1.25); B.multiplyMatrices(R, A); this.p.worker.push(B, v.color, i);
      if (Math.random() < dt * 9) { V.setFromMatrixPosition(B); fx.spark.add(V.x, V.y - 0.35, V.z, 0, -1.2, 0, FLAME, { life: 0.45, size: 0.35 }); }
    }

    // --- 体素姓氏招牌 + 王冠 ---
    const g = v.sign, sy = v.topY + g.userData.half * this.signScale + 0.35 + Math.sin(t * 1.3 + v.phase) * 0.12, pulse = 1 + v.flash * 0.25;
    g.position.set(v.pos.x, v.pos.y + sy, v.pos.z); g.rotation.set(0, yaw + Math.sin(t * 0.8 + v.phase) * 0.12, 0); g.scale.setScalar((first ? 1.3 : 1) * pulse * this.signScale);
    v.top.set(v.pos.x, g.position.y + g.userData.half * g.scale.x, v.pos.z);
    if (first && clan.bricks > 0) {
      trs(A, v.pos.x, v.top.y + 0.25, v.pos.z, 0, t * 0.9, 0, 1.15, 1.15, 1.15); this.p.crown.push(A, v.color);
      if (Math.random() < dt * 14) fx.spark.add(v.pos.x + (Math.random() - 0.5) * 3, v.top.y + Math.random() * 1.6, v.pos.z + Math.random(), 0, 0.5, 0, GOLD, { life: 1.1, size: 0.5, shape: 2 });
    }
    if (v.level >= 7 && Math.random() < dt * 16) { const a = Math.random() * 7; fx.spark.add(v.pos.x + Math.cos(a) * 3.2, v.pos.y + Math.random() * v.topY, v.pos.z + Math.sin(a) * 3.2, 0, 1.4, 0, GOLD, { life: 1.6, size: 0.4, shape: 2 }); }
  }

  #bricks(dt) {
    const out = [];
    for (const b of this.bricks) {
      b.t += dt; if (b.t < 0) { out.push(b); continue; }
      const k = b.t / b.d, v = b.v;
      if (k >= 1 || v.gone) { v.flash = Math.max(v.flash, 0.22); this.fx.spark.burst(v.build, 3, 3.2, [v.color, WHITE], { life: 0.5, size: 0.4 }); continue; }
      const e = k * k * (1.6 - 0.6 * k), x = b.from.x + (v.build.x + b.ox * 2 - b.from.x) * e, z = b.from.z + (v.build.z + b.oz * 2 - b.from.z) * e, y = b.from.y + (v.build.y + 0.3 - b.from.y) * k + Math.sin(k * Math.PI) * b.lift;
      trs(A, x, y, z, b.spin + b.t * 7, b.t * 5, 0, b.s, b.s, b.s); this.p.brick.push(A, v.color, b.spin, 0.35);
      if (Math.random() < dt * 26) this.fx.spark.add(x, y, z, 0, 0, 0, v.color, { life: 0.5, size: 0.55 });
      out.push(b);
    }
    this.bricks = out;
  }

  #ambient(t) {
    for (let i = 0; i < 4; i++) { const a = t * 0.02 + i * 1.7; trs(A, Math.cos(a) * (26 + i * 5), 6 + i * 8 + Math.sin(t * 0.3 + i) * 1.5, -34 + Math.sin(a) * 12, 0, a, Math.sin(t * 0.5 + i) * 0.05, 1.5, 1.5, 1.5); this.p.balloon.push(A, this.#pal(i)); }
    for (let i = 0; i < 26; i++) { const g = i % 2, a = -t * (0.11 + g * 0.03) + g * 3 + (i >> 1) * 0.045, off = ((i >> 1) % 2 ? 1 : -1) * (i >> 1) * 0.38, rad = 24 + g * 9 + off; trs(A, Math.cos(a) * rad, 17 + g * 11 + Math.sin(t * 0.8 + i) * 0.5, Math.sin(a) * rad - 12, 0, -a, 0, 0.75, 0.3 + Math.sin(t * 9 + i) * 2.4, 0.75); this.p.bird.push(A, WHITE); }
    const nk = clamp((this.night - 0.45) * 2.2);
    if (nk > 0) for (const l of this.lanterns) { const y = ((t * l.v + l.o) % 74) - 20, s = l.s * nk * clamp((56 - y) / 12); trs(A, l.x + Math.sin(t * 0.3 + l.o) * 1.5, y, l.z, 0, l.o, 0, s, s, s); this.p.lantern.push(A, WHITE); }
  }
  #pal(i) { return (this._pal ??= ['#ff6f61', '#ffb01f', '#21b8d6', '#8d63ff'].map((c) => new THREE.Color(c)))[i]; }
}
