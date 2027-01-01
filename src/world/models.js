import * as THREE from 'three';
import { Kit, K, mat4 } from './kit.js';
import { LEVELS } from '../config.js';

const CREAM = '#fff0da', WOOD = '#9a6238', DARK = '#3b3550', STONE = '#cbbfb6', LEAF = ['#4fae5b', '#6cc25a', '#379a68'];

function windowBox(k, x, y, z, w, h, ry = 0, frame = CREAM) {
  const s = Math.sin(ry), c = Math.cos(ry);
  k.box(w + 0.1, h + 0.1, 0.06, x, y - 0.05, z, frame, K.color, ry);
  k.box(w, h, 0.08, x + s * 0.02, y, z + c * 0.02, '#fff', K.window, ry);
}

// ---------- 各等级的标准层 ----------
function curtain(n, W, H, { slab = '#e9e4ef', bays = 4, neon = false, fin = null, gold = false, seed = 3 } = {}) {
  const k = new Kit(seed), a = W / 2, side = W * Math.tan(Math.PI / n);
  k.prism(n, W * 0.97, H * 0.82, H * 0.12, '#2c3350');
  k.prism(n, W * 1.05, H * 0.14, 0, slab, gold ? K.gold : K.tint);
  if (neon) k.prism(n, W * 1.07, H * 0.05, H * 0.045, '#fff', K.neon);
  const bw = side / bays;
  for (let i = 0; i < n; i++) {
    const ry = (i / n) * Math.PI * 2, s = Math.sin(ry), c = Math.cos(ry);
    for (let j = 0; j < bays; j++) {
      const t = (j + 0.5) * bw - side / 2;
      k.box(bw * 0.8, H * 0.68, 0.06, s * a * 0.985 + c * t, H * 0.2, c * a * 0.985 - s * t, '#fff', K.window, ry);
    }
    if (fin) for (let j = 0; j <= bays; j += fin) {
      const t = j * bw - side / 2;
      k.box(0.09, H, 0.13, s * a + c * t * 0.98, 0, c * a - s * t * 0.98, slab, gold ? K.gold : K.clan, ry);
    }
  }
  return k.build();
}

export function floorGeos() {
  const h = LEVELS.map((l) => l.hf), out = [];
  { // 茅屋
    const k = new Kit(1);
    k.box(2, h[0], 1.8, 0, 0, 0, '#c98f55');
    for (let i = -4; i <= 4; i++) { k.box(0.07, h[0], 0.07, i * 0.24, 0, 0.91, WOOD); k.box(0.07, h[0], 0.07, i * 0.24, 0, -0.91, WOOD); }
    k.box(0.52, 0.74, 0.1, -0.35, 0, 0.94, '#5c3a22'); windowBox(k, 0.5, 0.36, 0.96, 0.4, 0.34, 0, WOOD);
    windowBox(k, 1.02, 0.36, 0, 0.5, 0.34, Math.PI / 2, WOOD); windowBox(k, -1.02, 0.36, 0, 0.5, 0.34, -Math.PI / 2, WOOD);
    out.push([k.build()]);
  }
  { // 平房
    const k = new Kit(2), H = h[1];
    k.box(3.3, H, 2.3, 0, 0, 0, CREAM); k.box(3.42, 0.22, 2.42, 0, 0, 0, '#b0765a');
    k.box(0.56, 0.82, 0.1, 0, 0, 1.16, '#fff', K.clan); k.box(1.1, 0.08, 0.6, 0, 0.9, 1.4, '#fff', K.clan); k.box(0.07, 0.9, 0.07, -0.48, 0, 1.62, '#fff'); k.box(0.07, 0.9, 0.07, 0.48, 0, 1.62, '#fff');
    for (const x of [-1.1, 1.1]) { windowBox(k, x, 0.38, 1.17, 0.6, 0.42); windowBox(k, x, 0.38, -1.17, 0.6, 0.42, Math.PI); }
    windowBox(k, 1.67, 0.38, 0, 0.7, 0.42, Math.PI / 2); windowBox(k, -1.67, 0.38, 0, 0.7, 0.42, -Math.PI / 2);
    out.push([k.build()]);
  }
  { // 小洋楼
    const k = new Kit(3), H = h[2], W = 2.7;
    k.box(W, H, W, 0, 0, 0, '#ffe3c2'); k.box(W + 0.18, 0.1, W + 0.18, 0, 0, 0, '#fff');
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(0.16, H, 0.16, s * W / 2, 0, t * W / 2, '#fff');
    for (let i = 0; i < 4; i++) { const ry = i * Math.PI / 2, s = Math.sin(ry), c = Math.cos(ry);
      for (const t of [-0.75, 0, 0.75]) { const x = s * (W / 2 + 0.02) + c * t, z = c * (W / 2 + 0.02) - s * t; windowBox(k, x, 0.24, z, 0.36, 0.42, ry, '#fff');
        for (const q of [-0.29, 0.29]) k.box(0.13, 0.46, 0.05, x + c * q, 0.22, z - s * q, '#fff', K.clan, ry); } }
    out.push([k.build()]);
  }
  { // 公寓：带阳台
    const k = new Kit(4), H = h[3], W = 2.9;
    k.box(W, H, W, 0, 0, 0, '#f6ead9'); k.box(W + 0.08, 0.07, W + 0.08, 0, 0, 0, '#d8c8b8');
    for (let i = 0; i < 4; i++) { const ry = i * Math.PI / 2, s = Math.sin(ry), c = Math.cos(ry), a = W / 2;
      for (const t of [-0.95, 0, 0.95]) k.box(0.6, 0.36, 0.05, s * (a + 0.01) + c * t, 0.11, c * (a + 0.01) - s * t, '#fff', K.window, ry);
      if (i % 2 === 0) for (const t of [-0.95, 0.95]) { const x = (o) => s * (a + o) + c * t, z = (o) => c * (a + o) - s * t;
        k.box(0.82, 0.05, 0.34, x(0.17), 0.02, z(0.17), '#fff', K.color, ry); k.box(0.82, 0.17, 0.04, x(0.33), 0.05, z(0.33), '#fff', K.clan, ry); } }
    out.push([k.build()]);
  }
  out.push([curtain(4, 2.9, h[4], { bays: 5, slab: '#f4eee6', seed: 5 }), curtain(8, 3.0, h[4], { bays: 2, slab: '#f4eee6', seed: 6 })]);
  out.push([curtain(4, 3.2, h[5], { bays: 5, fin: 5, slab: '#dfe6f2', seed: 7 }), curtain(8, 3.3, h[5], { bays: 2, fin: 2, slab: '#dfe6f2', seed: 8 })]);
  out.push([curtain(4, 3.6, h[6], { bays: 6, neon: true, fin: 3, slab: '#54507a', seed: 9 }), curtain(6, 3.6, h[6], { bays: 3, neon: true, fin: 3, slab: '#54507a', seed: 10 })]);
  out.push([curtain(4, 4.1, h[7], { bays: 6, gold: true, fin: 3, slab: '#ffd890', neon: true, seed: 11 }), curtain(8, 4.1, h[7], { bays: 3, gold: true, fin: 3, slab: '#ffd890', neon: true, seed: 12 })]);
  return out;
}

export function crownGeos() {
  const out = [];
  { const k = new Kit(21);
    k.cone(1.95, 0.95, 4, 0, -0.05, 0, '#e3b65a', K.color, Math.PI / 4); k.cone(1.5, 1.0, 4, 0, 0.25, 0, '#f0cb72', K.color, Math.PI / 4); k.cone(0.9, 0.85, 4, 0, 0.72, 0, '#d9a74a', K.color, Math.PI / 4);
    k.cyl(0.03, 0.03, 0.7, 4, 0, 1.4, 0, WOOD); k.box(0.42, 0.26, 0.03, 0.22, 1.82, 0, '#fff', K.clan); out.push(k.build()); }
  { const k = new Kit(22);
    k.gable(2.9, 1.0, 3.7, 0, 0, 0, '#fff', K.clan); const g = k; // 屋脊
    g.box(0.16, 0.1, 3.8, 0, 0.97, 0, '#fff'); g.box(0.36, 0.9, 0.36, 0.75, 0.35, -0.9, '#b0765a'); g.box(0.46, 0.1, 0.46, 0.75, 1.22, -0.9, '#fff');
    const r = k.build(); r.applyMatrix4(mat4(0, 0, 0, 0, Math.PI / 2)); out.push(r); }
  { const k = new Kit(23);
    k.box(3.0, 0.12, 3.0, 0, 0, 0, '#fff'); k.prism(4, 2.9, 0.9, 0.12, '#fff', K.clan, 1.7); k.box(1.74, 0.1, 1.74, 0, 1.0, 0, '#fff');
    for (let i = 0; i < 4; i++) { const ry = i * Math.PI / 2, s = Math.sin(ry), c = Math.cos(ry); k.box(0.6, 0.6, 0.5, s * 1.1, 0.2, c * 1.1, CREAM, K.color, ry); k.box(0.34, 0.36, 0.06, s * 1.36, 0.3, c * 1.36, '#fff', K.window, ry); }
    k.box(0.3, 0.7, 0.3, 0.6, 1, -0.5, '#b0765a'); out.push(k.build()); }
  { const k = new Kit(24);
    k.box(3.05, 0.16, 3.05, 0, 0, 0, '#fff'); k.box(2.75, 0.06, 2.75, 0, 0.14, 0, '#77c266');
    k.cyl(0.42, 0.42, 0.55, 10, -0.75, 0.5, -0.75, WOOD); k.cone(0.52, 0.35, 10, -0.75, 1.05, -0.75, '#fff', K.clan); for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) k.box(0.06, 0.5, 0.06, -0.75 + a * 0.28, 0.1, -0.75 + b * 0.28, DARK);
    for (const [x, z, r] of [[0.8, 0.8, 0.4], [0.95, -0.6, 0.32], [-0.7, 0.9, 0.35]]) { k.cyl(0.05, 0.05, 0.35, 5, x, 0.15, z, WOOD); k.ball(r, x, 0.65, z, LEAF[1]); } out.push(k.build()); }
  { const k = new Kit(25);
    k.prism(4, 2.9, 0.3, 0, '#f4eee6', K.tint); k.prism(4, 1.9, 0.55, 0.3, '#fff', K.clan); k.prism(4, 1.6, 0.4, 0.85, '#dfe6f2');
    k.box(1.3, 0.08, 1.3, 0, 1.25, 0, DARK); for (const s of [-1, 1]) k.box(0.06, 1.7, 0.06, s * 0.45, 1.25, 0, DARK); k.ball(0.11, 0.45, 3, 0, '#f43', K.glow); k.ball(0.11, -0.45, 3, 0, '#f43', K.glow); out.push(k.build()); }
  { const k = new Kit(26);
    k.prism(8, 2.7, 0.5, 0, '#dfe6f2', K.tint); k.prism(8, 2.2, 0.8, 0.5, '#fff', K.window, 1.7); k.prism(8, 1.75, 0.12, 1.3, '#fff', K.neon); k.prism(8, 1.3, 1.1, 1.4, '#dfe6f2', K.clan, 0.5);
    k.cyl(0.14, 0.02, 2.6, 6, 0, 2.5, 0, '#fff'); k.ball(0.15, 0, 5.1, 0, '#f43', K.glow); out.push(k.build()); }
  { const k = new Kit(27);
    k.prism(6, 3.1, 0.5, 0, '#54507a'); k.prism(6, 3.2, 0.1, 0.5, '#fff', K.neon);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.add(new THREE.BoxGeometry(0.16, 2.6, 0.5), mat4(Math.sin(a) * 1.0, 1.7, Math.cos(a) * 1.0, 0, a, 0).multiply(mat4(0, 0, 0, -0.42)), '#fff', K.clan); }
    k.prism(6, 1.3, 2.4, 0.6, '#fff', K.window, 0.5); k.add(new THREE.TorusGeometry(0.95, 0.07, 6, 24), mat4(0, 2.9, 0, Math.PI / 2), '#fff', K.neon);
    k.cyl(0.16, 0.02, 3, 6, 0, 3, 0, '#fff'); k.ball(0.18, 0, 6, 0, '#9ff', K.glow); out.push(k.build()); }
  { const k = new Kit(28);
    k.prism(8, 3.7, 0.4, 0, '#fff', K.gold);
    for (let i = 0; i < 3; i++) { const w = 3.1 - i * 0.85, y = 0.4 + i * 1.15; k.prism(8, w * 0.72, 0.75, y, '#fff', K.window); k.prism(8, w * 1.12, 0.4, y + 0.75, '#fff', K.clan, w * 0.6); k.prism(8, w * 1.14, 0.07, y + 0.72, '#fff', K.gold); }
    k.cyl(0.2, 0.03, 2.4, 8, 0, 3.8, 0, '#fff', K.gold); k.add(new THREE.OctahedronGeometry(0.5, 0), mat4(0, 6.5, 0, 0, 0, 0, 1, 1.5, 1), '#bff6ff', K.glow); out.push(k.build()); }
  return out;
}
export const CROWN_H = [2.1, 1.3, 1.6, 1.5, 3.1, 5.2, 6.1, 7.2];

// 裙楼（4 级以上压在一层外面的大堂）
export function podiumGeo() {
  const k = new Kit(31), W = 3.9;
  k.box(W, 0.9, W, 0, 0, 0, '#efe6dc', K.tint); k.box(W + 0.2, 0.14, W + 0.2, 0, 0.9, 0, '#fff', K.clan);
  for (let i = 0; i < 4; i++) { const ry = i * Math.PI / 2, s = Math.sin(ry), c = Math.cos(ry); for (const t of [-1.35, -0.45, 0.45, 1.35]) k.box(0.7, 0.6, 0.06, s * (W / 2) + c * t, 0.12, c * (W / 2) - s * t, '#fff', K.lamp, ry); }
  return k.build();
}

// ---------- 浮空岛 ----------
export function islandGeo(tier) {
  const k = new Kit(40 + tier), r = k.r, R = 3.5, N = 18, rings = [[0, 1], [-0.45, 1.05], [-1.3, 0.9], [-2.5, 0.66], [-3.9, 0.38], [-5.2, 0.14]];
  const pts = rings.map(([y, s], j) => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2, n = j < 1 ? 1 : 0.84 + r() * 0.32; return new THREE.Vector3(Math.cos(a) * R * s * n, y + (j > 1 ? (r() - 0.5) * 0.7 : 0), Math.sin(a) * R * s * n); }));
  const cols = [['#7fc65a', '#c9855f', '#a8654f', '#8a4f4c', '#6d4048'], ['#63b86a', '#c08a72', '#9c6a66', '#7e5260', '#5f4056'], ['#8f8aa8', '#8f7f9c', '#74658a', '#5c4f78', '#483e66'], ['#ffd27a', '#b78fd0', '#8f6bb5', '#6d5097', '#4d3b7a']][tier];
  const tri = (a, b, c, col, kind) => k.add(new THREE.BufferGeometry().setFromPoints([a, b, c]), null, col, kind);
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) { const i2 = (i + 1) % N, a = pts[j][i], b = pts[j][i2], c = pts[j + 1][i], d = pts[j + 1][i2]; tri(a, b, c, cols[j]); tri(b, d, c, cols[j]); }
  const tip = new THREE.Vector3(0, -6.1, 0), mid = new THREE.Vector3(0, 0.02, 0);
  for (let i = 0; i < N; i++) { const i2 = (i + 1) % N; tri(pts[5][i], pts[5][i2], tip, cols[4]); tri(pts[0][i2], pts[0][i], mid, tier < 2 ? LEAF[tier] : tier === 2 ? '#c9c4d8' : '#f3dca8'); }
  // 悬浮碎石
  for (let i = 0; i < 6; i++) { const a = r() * 7, d = 3 + r() * 1.4; k.ball(0.14 + r() * 0.24, Math.cos(a) * d, -1.6 - r() * 2.6, Math.sin(a) * d, cols[2], K.color, 0.8, 0); }
  const tree = (x, z, s) => { k.cyl(0.07 * s, 0.05 * s, 0.5 * s, 5, x, 0, z, WOOD); if (r() < 0.5) { k.cone(0.42 * s, 0.7 * s, 7, x, 0.4 * s, z, LEAF[2]); k.cone(0.32 * s, 0.6 * s, 7, x, 0.8 * s, z, LEAF[0]); } else { k.ball(0.4 * s, x, 0.8 * s, z, LEAF[Math.floor(r() * 3)], K.color, 1.1); k.ball(0.26 * s, x + 0.2 * s, 1.1 * s, z, LEAF[1]); } };
  const spots = [[2.6, 1.3], [-2.6, 1.5], [2.5, -1.7], [-2.4, -1.9], [0.4, -2.9], [-3, -0.2], [3.05, -0.1]];
  spots.slice(0, [6, 7, 4, 4][tier]).forEach(([x, z]) => tree(x, z, 0.8 + r() * 0.5));
  if (tier === 0) { for (let i = -7; i <= 7; i++) { const a = Math.PI / 2 + i * 0.16; if (Math.abs(i) < 2) continue; k.box(0.1, 0.34, 0.1, Math.cos(a) * 3.15, 0, Math.sin(a) * 3.15, '#fff'); } k.box(0.5, 0.05, 2, 0, 0, 2.2, '#e8cfa0'); }
  else { k.prism(24, 5.1, 0.06, 0, tier === 3 ? '#fff' : '#e6dcd2', tier === 3 ? K.gold : K.color); k.box(0.9, 0.08, 2.2, 0, 0, 2.3, '#f2e8de');
    for (const a of [0.9, 2.2, 3.9, 5.4]) { const x = Math.cos(a) * 2.95, z = Math.sin(a) * 2.95; k.cyl(0.035, 0.035, 0.8, 5, x, 0, z, DARK); k.ball(0.12, x, 0.88, z, '#fff', K.lamp); } }
  if (tier >= 2) k.add(new THREE.TorusGeometry(3.42, 0.06, 5, 48), mat4(0, 0.08, 0, Math.PI / 2), '#fff', K.neon);
  return k.build();
}

// ---------- 小物件 ----------
export function propGeos() {
  const P = {};
  { const k = new Kit(51); k.box(0.42, 0.22, 0.24, 0, -0.11, 0, '#fff', K.clan); for (const x of [-0.1, 0.1]) k.cyl(0.065, 0.065, 0.06, 8, x, 0.11, 0, '#fff', K.clan); P.brick = k.build(); }
  { // 喷气背包小工人
    const k = new Kit(52); k.ball(0.2, 0, 0.36, 0, '#ffd3a8'); k.add(new THREE.SphereGeometry(0.225, 10, 6, 0, 7, 0, 1.5), mat4(0, 0.38, 0), '#ffc72e'); k.cyl(0.27, 0.27, 0.035, 12, 0, 0.38, 0.03, '#ffc72e');
    k.box(0.05, 0.07, 0.03, -0.08, 0.3, 0.18, '#2c2038'); k.box(0.05, 0.07, 0.03, 0.08, 0.3, 0.18, '#2c2038'); k.box(0.3, 0.28, 0.2, 0, -0.08, 0, '#fff', K.clan); k.box(0.11, 0.17, 0.13, -0.08, -0.24, 0, '#3a4a8a'); k.box(0.11, 0.17, 0.13, 0.08, -0.24, 0, '#3a4a8a');
    k.box(0.08, 0.08, 0.3, -0.2, 0.06, 0.12, '#ffd3a8'); k.box(0.08, 0.08, 0.3, 0.2, 0.06, 0.12, '#ffd3a8'); k.box(0.42, 0.2, 0.22, 0, 0.02, 0.36, '#fff', K.clan); k.cyl(0.07, 0.07, 0.3, 7, -0.09, -0.08, -0.17, '#dde'); k.cyl(0.07, 0.07, 0.3, 7, 0.09, -0.08, -0.17, '#dde');
    k.add(new THREE.ConeGeometry(0.06, 0.24, 6), mat4(-0.09, -0.2, -0.17, Math.PI), '#ff9a3c', K.glow); k.add(new THREE.ConeGeometry(0.06, 0.24, 6), mat4(0.09, -0.2, -0.17, Math.PI), '#ff9a3c', K.glow); P.worker = k.build(); }
  { const k = new Kit(53), Y = '#ffc02e'; // 塔吊
    k.box(0.16, 2.3, 0.16, 0, -0.6, 0, Y); for (let i = 0; i < 5; i++) k.box(0.24, 0.05, 0.24, 0, -0.4 + i * 0.45, 0, Y); k.box(3.1, 0.12, 0.14, 1.05, 1.65, 0, Y); k.box(0.3, 0.3, 0.26, 0.05, 1.3, 0.16, '#fff', K.window); k.box(0.45, 0.36, 0.3, -0.5, 1.4, 0, DARK); k.box(0.1, 0.5, 0.1, 0, 1.7, 0, Y);
    k.box(0.025, 1.0, 0.025, 2.2, 0.65, 0, DARK); k.box(0.42, 0.24, 0.3, 2.2, 0.42, 0, '#fff', K.clan); k.ball(0.07, 2.6, 1.84, 0, '#f43', K.glow); P.crane = k.build(); }
  { const k = new Kit(54); for (let i = 0; i < 12; i++) k.add(new THREE.SphereGeometry(1.5, 3, 10, (i / 12) * Math.PI * 2, Math.PI / 6), mat4(0, 2.4, 0, 0, 0, 0, 1, 1.12, 1), ['#fff3e0', '#fff'][i % 2], i % 2 ? K.clan : K.color);
    k.cyl(0.3, 0.45, 0.5, 8, 0, 0.5, 0, '#fff', K.clan); k.box(0.55, 0.4, 0.55, 0, -0.35, 0, WOOD); for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) k.box(0.03, 0.6, 0.03, a * 0.24, 0, b * 0.24, DARK); k.ball(0.16, 0, 0.3, 0, '#ffb04a', K.glow); P.balloon = k.build(); }
  { const k = new Kit(55); k.cyl(0.95, 1.05, 0.42, 20, 0, 0, 0, '#fff', K.gold); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; k.cone(0.3, 0.85, 4, Math.cos(a) * 0.86, 0.35, Math.sin(a) * 0.86, '#fff', K.gold, -a); k.ball(0.13, Math.cos(a) * 0.86, 1.26, Math.sin(a) * 0.86, i % 2 ? '#ff5d7e' : '#7fe9ff', K.glow); k.ball(0.11, Math.cos(a) * 1.05, 0.2, Math.sin(a) * 1.05, i % 2 ? '#7fe9ff' : '#ff5d7e', K.glow); } P.crown = k.build(); }
  { const k = new Kit(56); k.add(new THREE.TorusGeometry(1, 0.045, 6, 48), mat4(0, 0, 0, Math.PI / 2), '#fff', K.gold); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; k.add(new THREE.OctahedronGeometry(0.09), mat4(Math.cos(a), 0, Math.sin(a)), '#fff', K.neon); } P.halo = k.build(); }
  { const k = new Kit(57); k.add(new THREE.TorusGeometry(1, 0.34, 12, 32), mat4(0, 0, 0, Math.PI / 2), '#e0a060'); k.add(new THREE.TorusGeometry(1, 0.35, 10, 32), mat4(0, 0.07, 0, Math.PI / 2), '#ff8fbd'); for (let i = 0; i < 26; i++) { const a = k.r() * 7, d = 0.8 + k.r() * 0.4; k.box(0.05, 0.05, 0.16, Math.cos(a) * d, 0.37, Math.sin(a) * d, ['#fff', '#7fe9ff', '#ffe14d'][i % 3], K.glow, k.r() * 3); } P.donut = k.build(); }
  { const k = new Kit(58); // 拳套，朝 +z
    k.add(new THREE.SphereGeometry(1, 14, 12), mat4(0, 0, 0.5, 0, 0, 0, 1, 0.92, 1.1), '#f0343f'); k.add(new THREE.SphereGeometry(0.45, 10, 8), mat4(-0.85, 0.15, 0.25, 0, 0.3, 0, 0.8, 0.8, 1.4), '#d8283a'); k.add(new THREE.CylinderGeometry(0.66, 0.74, 0.8, 14), mat4(0, 0, -0.75, Math.PI / 2), '#fff'); k.add(new THREE.CylinderGeometry(0.77, 0.77, 0.2, 14), mat4(0, 0, -0.95, Math.PI / 2), '#fff', K.clan);
    for (const s of [-1, 1]) { k.add(new THREE.CylinderGeometry(0.22, 0.28, 0.9, 8), mat4(s * 0.85, 0, -0.9, Math.PI / 2), '#eee'); k.add(new THREE.ConeGeometry(0.24, 1.2, 8), mat4(s * 0.85, 0, -1.9, -Math.PI / 2), '#ffae42', K.glow); } P.glove = k.build(); }
  { // 天鲸（沿 +z 游动，尾鳍由实例分段摆动）
    const k = new Kit(59), prof = [[-3.6, 0.1], [-2.6, 0.42], [-1.4, 0.85], [0, 1.22], [1.3, 1.34], [2.4, 1.16], [3.1, 0.72], [3.45, 0.05]];
    const lathe = new THREE.LatheGeometry(prof.map(([y, r]) => new THREE.Vector2(r, y)), 16); k.add(lathe, mat4(0, 0, 0, Math.PI / 2, 0, 0), '#5b7fe0');
    k.add(new THREE.LatheGeometry(prof.map(([y, r]) => new THREE.Vector2(r * 0.97, y)), 16, Math.PI * 0.62, Math.PI * 0.76), mat4(0, -0.06, 0.05, Math.PI / 2, 0, 0, 1.0), '#eaf3ff');
    for (const s of [-1, 1]) { k.add(new THREE.SphereGeometry(1, 8, 6), mat4(s * 1.9, -0.5, 0.9, 0, s * 0.5, s * -0.35, 1.2, 0.1, 0.42), '#4a69cc'); k.add(new THREE.SphereGeometry(1, 8, 6), mat4(s * 0.72, 0.1, -3.85, 0, s * 0.6, 0, 0.85, 0.09, 0.42), '#4a69cc'); k.ball(0.11, s * 1.12, 0.12, 2.3, '#1b1638'); k.ball(0.04, s * 1.2, 0.17, 2.34, '#fff', K.glow); }
    for (let i = 0; i < 34; i++) { const z = -2.6 + k.r() * 5.2, a = 0.2 + k.r() * 2.7, r = z < 0 ? 1.22 + z * 0.3 : 1.28 - Math.max(0, z - 1.4) * 0.16; k.ball(0.035 + k.r() * 0.05, Math.cos(a) * r, Math.sin(a) * r, z, '#c8f4ff', K.glow, 1, 0); } P.whale = k.build(); }
  { const k = new Kit(60); // 龙身：鳞片 + 背鳍
    k.add(new THREE.SphereGeometry(0.55, 10, 8), mat4(0, 0, 0, 0, 0, 0, 1, 0.95, 1.1), '#fff', K.gold); k.add(new THREE.ConeGeometry(0.2, 0.7, 4), mat4(0, 0.65, -0.1, -0.5), '#ff5330', K.glow); k.add(new THREE.SphereGeometry(0.42, 8, 6), mat4(0, -0.24, 0), '#ffe9b0'); P.scale = k.build(); }
  { const k = new Kit(61); // 龙头，朝 +z
    k.add(new THREE.SphereGeometry(0.8, 12, 10), mat4(0, 0, 0, 0, 0, 0, 1, 0.85, 1.1), '#fff', K.gold); k.box(0.85, 0.4, 1.1, 0, -0.12, 0.95, '#fff', K.gold); k.box(0.7, 0.16, 0.9, 0, -0.44, 0.8, '#d6452e'); for (const s of [-1, 1]) { k.ball(0.17, s * 0.42, 0.42, 0.62, '#aef', K.glow); k.ball(0.14, s * 0.25, 0.3, 1.45, '#fff', K.gold);
      k.add(new THREE.ConeGeometry(0.14, 1.5, 6), mat4(s * 0.45, 0.95, -0.5, -0.9, 0, s * -0.3), '#fff6d8'); k.add(new THREE.ConeGeometry(0.28, 1.2, 4), mat4(s * 0.85, 0.1, -0.5, -1.4, s * 0.5, 0), '#ff5330', K.glow); k.add(new THREE.CylinderGeometry(0.02, 0.05, 2, 5), mat4(s * 0.75, -0.2, 1.3, -0.9, 0, s * -1.1), '#ffe9b0', K.glow); k.cone(0.07, 0.22, 5, s * 0.3, -0.5, 1.3, '#fff'); } P.dragonHead = k.build(); }
  { const k = new Kit(62); for (const s of [-1, 1]) k.add(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0.16), new THREE.Vector3(0, 0, -0.16), new THREE.Vector3(s * 0.6, 0.14, -0.05)]), null, '#fff'); P.bird = k.build(); }
  { const k = new Kit(63); k.cyl(0.24, 0.32, 0.6, 8, 0, 0, 0, '#ff8a3c', K.glow); P.lantern = k.build(); }
  { const k = new Kit(64); k.box(0.14, 0.09, 0.4, 0, 0, 0, '#fff', K.neon); P.car = k.build(); }
  { const k = new Kit(65); k.box(1, 1, 1, 0, -0.5, 0, '#fff', K.clan); P.voxel = k.build(); const g = new Kit(66); g.box(1, 1, 1, 0, -0.5, 0, '#fff8e8', K.sign); P.voxelGlow = g.build(); }
  return P;
}
