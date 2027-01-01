import * as THREE from 'three';
import { Kit, K, mat4 } from './kit.js';
import { LEVELS } from '../config.js';

const WOOD = '#7d5a3c', DARK = '#2b2d33', STEEL = '#a9afb8', WHITE = '#d9d6cf', CONC = '#b4afa6', STONE = '#c6b89f';

// 在边长 2a 的立面上按 (t, y) 放零件；i 为朝向 0~3
const at = (i, a, t) => { const ry = (i * Math.PI) / 2, s = Math.sin(ry), c = Math.cos(ry); return [s * a + c * t, c * a - s * t, ry]; };
// 真实的窗：外框、窗台、内凹玻璃
function win(k, i, a, t, y, w, h, frame = WHITE, sill = STONE) {
  const [x, z, ry] = at(i, a + 0.005, t), [x1, z1] = at(i, a + 0.03, t);
  k.box(w, h, 0.02, x, y, z, '#fff', K.window, ry);
  for (const q of [-1, 1]) { const [fx, fz] = at(i, a + 0.02, t + (q * (w + 0.04)) / 2); k.box(0.04, h + 0.08, 0.06, fx, y - 0.04, fz, frame, K.plaster, ry); }
  k.box(w + 0.08, 0.04, 0.06, x1, y + h, z1, frame, K.plaster, ry); k.box(w + 0.16, 0.045, 0.12, x1, y - 0.05, z1, sill, K.concrete, ry);
}
function door(k, a, t, w, h, color) { const [x, z] = at(0, a + 0.02, t); k.box(w + 0.14, h + 0.07, 0.05, x, 0, z, WHITE, K.plaster); k.box(w, h, 0.08, x, 0, z, color, K.wood); k.ball(0.022, x + w * 0.36, h * 0.48, z + 0.05, '#c9b27a', K.metal); k.box(w + 0.4, 0.07, 0.34, x, 0, z + 0.16, CONC, K.concrete); }

// ---------- 高层标准层：真实比例约 4m 层高、25m 面宽 ----------
function round(n, W, H, { slab = CONC, slabK = K.metal, sp = 0.1, fin = 0, led = false } = {}) {
  const k = new Kit(n + W * 10), a = W / 2, side = W * Math.tan(Math.PI / n);
  k.prism(n, W * 0.985, H, 0, '#20242b'); k.prism(n, W * 1.012, H * sp, 0, slab, slabK);
  for (let i = 0; i < n; i++) { const ry = (i / n) * Math.PI * 2, s = Math.sin(ry), c = Math.cos(ry);
    k.box(side, H * (1 - sp), 0.02, s * a, H * sp, c * a, '#fff', K.glass, ry);
    if (fin) { const e = ry + Math.PI / n, r = a / Math.cos(Math.PI / n); k.box(0.045, H, fin, Math.sin(e) * (r + fin / 2 - 0.02), 0, Math.cos(e) * (r + fin / 2 - 0.02), led && i % 4 === 0 ? '#fff' : slab, led && i % 4 === 0 ? K.neon : K.metal, e); } }
  return k.build();
}
// 矩形或带凹角的平面；cols 为外露柱/竖挺
function square(W, H, { notch = 0, slab = CONC, slabK = K.concrete, sp = 0.3, cols = 0, colW = 0.08, colD = 0.06, colK = K.concrete, colC = slab, led = false } = {}) {
  const k = new Kit(W * 100 + cols + notch * 31), w = W - notch * 2;
  const mass = (x, z, y, h, c, kd) => { k.box(x, h, z, 0, y, 0, c, kd); };
  mass(W * 0.99, w * 0.99, 0, H, '#20242b', K.color); if (notch) mass(w * 0.99, W * 0.99, 0, H, '#20242b', K.color);
  mass(W + 0.03, w + 0.03, 0, H * sp, slab, slabK); if (notch) mass(w + 0.03, W + 0.03, 0, H * sp, slab, slabK);
  for (let i = 0; i < 4; i++) {
    const [x, z, ry] = at(i, W / 2, 0); k.box(w, H * (1 - sp), 0.02, x, H * sp, z, '#fff', K.glass, ry);
    if (notch) for (const q of [-1, 1]) { const [nx, nz] = at(i, w / 2, q * (w / 2 + notch / 2)); k.box(notch, H * (1 - sp), 0.02, nx, H * sp, nz, '#fff', K.glass, ry); }
    for (let j = 0; j <= cols && cols; j++) { const [cx, cz] = at(i, W / 2 + colD / 2 - 0.01, (j / cols - 0.5) * (w - colW)); k.box(colW, H, colD, cx, 0, cz, colC, colK, ry); }
    if (led) for (const q of [-1, 1]) { const [lx, lz] = at(i, W / 2 + 0.02, q * (w / 2 - 0.02)); k.box(0.04, H, 0.04, lx, 0, lz, '#fff', K.neon, ry); }
  }
  return k.build();
}

export function floorGeos() {
  const h = LEVELS.map((l) => l.hf), out = [];
  { // 夯土茅屋：土墙、木柱、石基
    const k = new Kit(1), H = h[0]; k.box(2.5, H, 1.8, 0, 0, 0, '#b08a62', K.plaster); k.box(2.62, 0.2, 1.92, 0, 0, 0, '#8d857a', K.brick);
    for (const x of [-1.24, -0.42, 0.42, 1.24]) for (const z of [-0.91, 0.91]) k.cyl(0.05, 0.045, H, 7, x, 0, z, WOOD, K.wood);
    for (const z of [-0.92, 0.92]) k.box(2.6, 0.07, 0.07, 0, H - 0.1, z, WOOD, K.wood);
    door(k, 0.9, -0.05, 0.42, 0.74, '#5b402a'); win(k, 0, 0.9, 0.82, 0.4, 0.38, 0.32, WOOD, WOOD); win(k, 0, 0.9, -0.85, 0.4, 0.34, 0.32, WOOD, WOOD); win(k, 1, 1.25, 0, 0.4, 0.42, 0.32, WOOD, WOOD); win(k, 3, 1.25, 0, 0.4, 0.42, 0.32, WOOD, WOOD); out.push([k.build()]);
  }
  { // 砖砌平房：门廊、窗台、落水管
    const k = new Kit(2), H = h[1]; k.box(3.5, H, 2.3, 0, 0, 0, '#a4593f', K.brick); k.box(3.58, 0.16, 2.38, 0, 0, 0, '#8d8880', K.concrete); k.box(3.56, 0.07, 2.36, 0, H - 0.07, 0, WHITE, K.plaster);
    door(k, 1.15, 0, 0.46, 0.78, '#4a3a30'); for (const x of [-0.42, 0.42]) k.cyl(0.045, 0.04, 0.95, 10, x, 0, 1.62, WHITE, K.plaster); k.box(1.1, 0.07, 0.62, 0, 0.95, 1.42, WHITE, K.plaster); k.gable(1.2, 0.24, 0.66, 0, 1.01, 1.42, '#5a5c62', K.tile);
    for (const x of [-1.2, 1.2]) { win(k, 0, 1.15, x, 0.36, 0.62, 0.46); win(k, 2, 1.15, x, 0.36, 0.62, 0.46); } win(k, 1, 1.75, 0, 0.36, 0.6, 0.46); win(k, 3, 1.75, 0, 0.36, 0.6, 0.46); for (const x of [-1.72, 1.72]) k.cyl(0.022, 0.022, H, 6, x, 0, 1.19, STEEL, K.metal); out.push([k.build()]);
  }
  { // 砖石小洋楼：角石、腰线、竖窗
    const k = new Kit(3), H = h[2], W = 2.7; k.box(W, H, W, 0, 0, 0, '#96654c', K.brick); k.box(W + 0.12, 0.07, W + 0.12, 0, 0, 0, STONE, K.concrete);
    for (const x of [-1, 1]) for (const z of [-1, 1]) for (let j = 0; j < 5; j++) k.box(j % 2 ? 0.2 : 0.28, H / 5 - 0.012, j % 2 ? 0.28 : 0.2, x * (W / 2 - 0.08), (j * H) / 5, z * (W / 2 - 0.08), STONE, K.concrete);
    for (let i = 0; i < 4; i++) for (const t of [-0.8, 0, 0.8]) { win(k, i, W / 2, t, 0.2, 0.36, 0.46, WHITE); const [x, z, ry] = at(i, W / 2 + 0.03, t); k.box(0.52, 0.06, 0.1, x, 0.71, z, STONE, K.concrete, ry); } out.push([k.build()]);
  }
  { // 住宅楼：阳台玻璃栏板、空调外机
    const k = new Kit(4), H = h[3], W = 2.9, a = W / 2; k.box(W, H, W, 0, 0, 0, '#c9bda9', K.plaster); k.box(W + 0.03, 0.06, W + 0.03, 0, 0, 0, '#8f8a83', K.concrete);
    for (let i = 0; i < 4; i++) { if (i % 2) for (const t of [-1.0, -0.35, 0.35, 1.0]) { const [x, z, ry] = at(i, a + 0.005, t); k.box(0.32, 0.3, 0.02, x, 0.15, z, '#fff', K.window, ry); const [ax, az] = at(i, a + 0.06, t + 0.25); k.box(0.13, 0.11, 0.1, ax, 0.1, az, '#d4d4d0', K.metal, ry); }
      else for (const t of [-0.95, 0, 0.95]) { const [x, z, ry] = at(i, a + 0.005, t), [bx, bz] = at(i, a + 0.15, t), [rx, rz] = at(i, a + 0.29, t); k.box(0.66, 0.4, 0.02, x, 0.08, z, '#fff', K.window, ry); k.box(0.84, 0.05, 0.32, bx, 0.02, bz, '#a39d94', K.concrete, ry); k.box(0.82, 0.15, 0.015, rx, 0.07, rz, '#8fa6b0', K.metal, ry); k.box(0.84, 0.02, 0.03, rx, 0.22, rz, STEEL, K.metal, ry); for (const q of [-0.42, 0.42]) { const [wx, wz] = at(i, a + 0.15, t + q); k.box(0.035, H, 0.32, wx, 0, wz, '#b6ab99', K.plaster, ry); } } }
    out.push([k.build()]);
  }
  out.push([square(2.9, h[4], { sp: 0.34, cols: 6, colW: 0.1, colD: 0.07, slab: '#b9b2a6' }), round(20, 3.0, h[4], { sp: 0.3, slab: '#c4c6c8' })]);
  out.push([square(3.2, h[5], { sp: 0.08, slab: '#8d949e', slabK: K.metal, cols: 12, colW: 0.03, colD: 0.1, colK: K.metal, colC: '#b9c0c8' }), round(24, 3.3, h[5], { sp: 0.09, fin: 0.08, slab: STEEL })]);
  out.push([square(3.6, h[6], { notch: 0.42, sp: 0.07, slab: '#7f8792', slabK: K.metal, cols: 6, colW: 0.035, colD: 0.07, colK: K.metal, colC: '#aab2bc', led: true }), round(24, 3.7, h[6], { sp: 0.07, fin: 0.09, slab: '#9aa3ae', led: true })]);
  out.push([square(4.0, h[7], { notch: 0.55, sp: 0.1, slab: '#b79a6c', slabK: K.metal, cols: 8, colW: 0.05, colD: 0.13, colK: K.metal, colC: '#cdb17f', led: true }), round(32, 4.0, h[7], { sp: 0.1, fin: 0.13, slab: '#c4a878', led: true })]);
  return out;
}

const mech = (k, x, y, z) => { k.box(0.42, 0.26, 0.34, x, y, z, '#a8abad', K.metal); k.cyl(0.11, 0.11, 0.05, 14, x - 0.09, y + 0.26, z, DARK, K.metal); k.cyl(0.11, 0.11, 0.05, 14, x + 0.11, y + 0.26, z, DARK, K.metal); };
const mast = (k, y, h, r) => { k.cyl(r, r * 0.55, h * 0.5, 10, 0, y, 0, STEEL, K.metal); k.cyl(r * 0.5, r * 0.12, h * 0.5, 8, 0, y + h * 0.5, 0, STEEL, K.metal); k.ball(0.07, 0, y + h, 0, '#ff3020', K.glow); };
export const CROWN_H = [];
export function crownGeos() {
  const out = [], eaves = (k, w, h, d, color, kind, ry) => { const g = new Kit(7); g.gable(w, h, d, 0, 0, 0, color, kind); const m = mat4(0, 0, 0, 0, ry); const b = g.build(); b.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b.attributes.position.count * 2), 2)); k.add(b, m, color, kind); };
  { const k = new Kit(21); eaves(k, 2.7, 1.25, 3.2, '#b0935c', K.thatch, Math.PI / 2); k.add(new THREE.CylinderGeometry(0.12, 0.12, 3.3, 8), mat4(0, 1.2, 0, 0, 0, Math.PI / 2), '#8a6f42', K.thatch); k.box(3.1, 0.05, 2.5, 0, -0.03, 0, WOOD, K.wood); out.push(k.build()); }
  { const k = new Kit(22); eaves(k, 2.9, 1.0, 3.9, '#6b6f78', K.tile, Math.PI / 2); k.box(3.9, 0.07, 0.14, 0, 0.96, 0, '#53565d', K.concrete); k.box(3.9, 0.06, 2.9, 0, -0.05, 0, WHITE, K.plaster); k.box(0.36, 0.95, 0.3, 1.05, 0.35, -0.5, '#96553f', K.brick); k.box(0.44, 0.07, 0.38, 1.05, 1.3, -0.5, '#8d8880', K.concrete); out.push(k.build()); }
  { const k = new Kit(23); k.box(2.96, 0.12, 2.96, 0, 0, 0, STONE, K.concrete); k.prism(4, 2.86, 0.95, 0.12, '#4d525c', K.tile, 1.5); k.box(1.56, 0.07, 1.56, 0, 1.07, 0, '#6f7378', K.metal);
    for (let i = 0; i < 4; i++) { const [x, z, ry] = at(i, 1.05, 0); k.box(0.52, 0.56, 0.5, x, 0.2, z, STONE, K.concrete, ry); win(k, i, 1.3, 0, 0.3, 0.3, 0.34); const [rx, rz] = at(i, 1.05, 0); k.box(0.62, 0.07, 0.6, rx, 0.76, rz, '#4d525c', K.metal, ry); } for (const x of [-0.5, 0.5]) { k.box(0.26, 0.6, 0.36, x, 1.1, -0.3, '#8a5340', K.brick); k.box(0.32, 0.06, 0.42, x, 1.7, -0.3, CONC, K.concrete); } out.push(k.build()); }
  { const k = new Kit(24); k.box(2.95, 0.05, 2.95, 0, 0, 0, '#77746e', K.paving); for (let i = 0; i < 4; i++) { const [x, z, ry] = at(i, 1.43, 0); k.box(2.95, 0.24, 0.07, x, 0, z, '#b9ae9b', K.plaster, ry); } k.box(1.1, 0.62, 0.8, -0.5, 0.05, -0.5, '#b9ae9b', K.plaster); k.box(1.2, 0.05, 0.9, -0.5, 0.67, -0.5, CONC, K.concrete);
    k.cyl(0.26, 0.26, 0.5, 18, 0.85, 0.2, -0.75, STEEL, K.metal); k.cone(0.27, 0.1, 18, 0.85, 0.7, -0.75, STEEL, K.metal); mech(k, 0.75, 0.06, 0.55); mech(k, 0.15, 0.06, 0.8); for (let j = 0; j < 3; j++) k.add(new THREE.BoxGeometry(0.44, 0.03, 0.7), mat4(-1.0 + j * 0.5, 0.25, 0.75, 0.5), '#16233f', K.metal); k.cyl(0.015, 0.01, 1.1, 5, -0.8, 0.7, -0.6, STEEL, K.metal); out.push(k.build()); }
  { const k = new Kit(25); k.prism(4, 2.86, 0.06, 0, '#77746e', K.paving); for (let i = 0; i < 4; i++) { const [x, z, ry] = at(i, 1.4, 0); k.box(2.86, 0.3, 0.08, x, 0, z, '#aaa499', K.concrete, ry); } k.box(1.7, 0.7, 1.5, 0, 0.05, -0.3, '#8c9096', K.metal); k.box(1.8, 0.06, 1.6, 0, 0.75, -0.3, CONC, K.concrete);
    for (const x of [-0.9, 0, 0.9]) mech(k, x, 0.06, 0.85); k.cyl(0.62, 0.62, 0.05, 32, 0, 0.9, -0.3, '#5d6066', K.concrete); for (const a of [0, 1.57, 3.14, 4.71]) k.cyl(0.03, 0.03, 0.12, 6, Math.cos(a) * 0.5, 0.8, -0.3 + Math.sin(a) * 0.5, STEEL, K.metal); k.add(new THREE.TorusGeometry(0.5, 0.018, 4, 36), mat4(0, 0.96, -0.3, Math.PI / 2), '#e8e4da'); for (const x of [-0.12, 0.12]) k.box(0.045, 0.012, 0.38, x, 0.951, -0.3, '#e8e4da'); k.box(0.24, 0.012, 0.045, 0, 0.951, -0.3, '#e8e4da'); for (const x of [-1.2, 1.2]) { k.cyl(0.02, 0.01, 1.3, 5, x, 0.2, -1.2, STEEL, K.metal); k.ball(0.05, x, 1.52, -1.2, '#ff3020', K.glow); } out.push(k.build()); }
  { const k = new Kit(26); k.prism(24, 3.0, 0.5, 0, '#8d949e', K.metal); let y = 0.5; for (const [w, h] of [[2.5, 0.8], [1.9, 0.75], [1.25, 0.65]]) { k.prism(20, w, h, y, '#20242b'); for (let i = 0; i < 20; i++) { const ry = (i / 20) * Math.PI * 2; k.box(w * Math.tan(Math.PI / 20) * 2 * 0.5, h * 0.86, 0.02, Math.sin(ry) * w / 2, y, Math.cos(ry) * w / 2, '#fff', K.glass, ry); } k.prism(20, w * 1.04, h * 0.12, y + h * 0.88, STEEL, K.metal); y += h; } k.prism(20, 1.27, 0.04, y - 0.66, '#fff', K.neon); mast(k, y, 3.0, 0.16); out.push(k.build()); }
  { const k = new Kit(27); k.prism(24, 3.3, 0.35, 0, '#7f8792', K.metal); k.prism(24, 2.2, 1.9, 0.3, '#20242b', K.metal, 1.1); // 敞开式格栅塔冠
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, hh = 2.7 + 0.9 * Math.cos(a); k.add(new THREE.BoxGeometry(0.06, hh, 0.16), mat4(0, 0, 0, 0, a).multiply(mat4(0, hh / 2 + 0.2, 1.42, -0.13)), '#aab2bc', K.metal); } for (const [y, r] of [[0.9, 1.5], [1.7, 1.38]]) k.add(new THREE.TorusGeometry(r, 0.035, 5, 48), mat4(0, y, 0, Math.PI / 2), '#aab2bc', K.metal); k.add(new THREE.TorusGeometry(1.56, 0.035, 5, 48), mat4(0, 0.42, 0, Math.PI / 2), '#fff', K.neon); mast(k, 2.1, 3.9, 0.2); out.push(k.build()); }
  { const k = new Kit(28); let y = 0; // 层层收分的装饰艺术塔冠
    for (const [w, h] of [[3.5, 1.1], [2.75, 1.05], [2.0, 1.0], [1.3, 0.95]]) { k.prism(8, w * 0.97, h, y, '#20242b'); for (let i = 0; i < 8; i++) { const ry = (i / 8) * Math.PI * 2, sw = w * Math.tan(Math.PI / 8), s = Math.sin(ry), c = Math.cos(ry); k.box(sw, h * 0.84, 0.02, s * w / 2, y, c * w / 2, '#fff', K.glass, ry); for (let j = 0; j < 5; j++) { const t = (j / 4 - 0.5) * sw; k.box(0.045, h * 1.12, 0.1, s * (w / 2 + 0.03) + c * t, y, c * (w / 2 + 0.03) - s * t, '#cdb17f', K.metal, ry); } } k.prism(8, w * 1.05, 0.1, y + h * 0.86, '#d9bd88', K.metal); k.prism(8, w * 1.06, 0.03, y + h * 0.96, '#fff', K.neon); y += h; }
    k.prism(8, 0.9, 1.1, y, '#cdb17f', K.metal, 0.3); mast(k, y + 1.0, 3.2, 0.15); out.push(k.build()); }
  for (const [i, g] of out.entries()) { g.computeBoundingBox(); CROWN_H[i] = g.boundingBox.max.y; }
  return out;
}

// 裙楼：石材柱廊 + 通高玻璃大堂 + 雨棚
export function podiumGeo() {
  const k = new Kit(31), W = 4.3, H = 0.95; k.box(W - 0.2, H, W - 0.2, 0, 0, 0, '#20242b'); k.box(W, 0.2, W, 0, H - 0.2, 0, '#b8ab95', K.concrete); k.box(W + 0.3, 0.07, W + 0.3, 0, 0, 0, '#a9a49b', K.paving);
  for (let i = 0; i < 4; i++) { const [x, z, ry] = at(i, W / 2 - 0.09, 0); k.box(W - 0.2, H - 0.2, 0.02, x, 0.02, z, '#fff', K.glass, ry); for (let j = 0; j <= 7; j++) { const [cx, cz] = at(i, W / 2 - 0.06, (j / 7 - 0.5) * (W - 0.14)); k.box(0.14, H - 0.15, 0.14, cx, 0, cz, '#b8ab95', K.concrete, ry); } const [lx, lz] = at(i, W / 2 + 0.005, 0); k.box(W - 0.1, 0.03, 0.02, lx, H - 0.14, lz, '#fff', K.neon, ry); }
  k.box(1.5, 0.05, 0.6, 0, 0.66, W / 2 + 0.25, STEEL, K.metal); for (const x of [-0.65, 0.65]) k.cyl(0.025, 0.025, 0.66, 8, x, 0, W / 2 + 0.48, STEEL, K.metal); k.box(1.4, 0.015, 0.5, 0, 0.645, W / 2 + 0.25, '#fff', K.lamp); return k.build();
}

// ---------- 浮空岛：细分岩体，草地与铺装 ----------
export function islandGeo(tier) {
  const k = new Kit(40 + tier), r = k.r, R = 3.55, N = 56, J = 16, ph = [r() * 6, r() * 6, r() * 6];
  const pt = (i, j) => { const a = (i % N) / N * Math.PI * 2, v = j / J, rag = 1 + 0.06 * Math.sin(a * 3 + ph[0]) + 0.05 * Math.sin(a * 7 + ph[1] + v * 5) + 0.05 * Math.sin(a * 13 + ph[2] - v * 9); const y = -6.3 * v ** 1.15 * (1 + 0.1 * (1 - v) * Math.sin(a * 2 + ph[1])), s = (1 - v) ** 0.72 * (1 - 0.16 * Math.sin(v * 3.1)) + 0.02, ledge = 1 + 0.07 * Math.sin(v * 21 + Math.sin(a * 2) * 2); return new THREE.Vector3(Math.cos(a) * R * s * rag * ledge, y, Math.sin(a) * R * s * rag * ledge); };
  const tri = (a, b, c, col, kind) => k.add(new THREE.BufferGeometry().setFromPoints([a, b, c]), null, col, kind), top = tier < 2 ? [null, K.grass] : ['#a39d94', K.paving];
  for (let j = 0; j < J; j++) for (let i = 0; i < N; i++) { const a = pt(i, j), b = pt(i + 1, j), c = pt(i, j + 1), d = pt(i + 1, j + 1); tri(a, b, c, '#9a8a78', K.rock); tri(b, d, c, '#9a8a78', K.rock); }
  const mid = new THREE.Vector3(0, 0.02, 0); for (let i = 0; i < N; i++) tri(pt(i + 1, 0), pt(i, 0), mid, top[0] ?? '#fff', top[1]);
  for (let i = 0; i < 7; i++) { const a = r() * 7, d = 2.7 + r() * 1.3; k.ball(0.1 + r() * 0.2, Math.cos(a) * d, -2 - r() * 3, Math.sin(a) * d, '#8d7f70', K.rock, 0.8); }
  const blob = (x, y, z, s, c) => { const g = new THREE.IcosahedronGeometry(s, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), n = 1 + 0.16 * Math.sin(v.x * 17 / s * 0.3 + x) * Math.sin(v.y * 21 / s * 0.3) + 0.12 * Math.sin(v.z * 27 / s * 0.3 + z); p.setXYZ(i, v.x * n, v.y * n * 0.85, v.z * n); } k.add(g, mat4(x, y, z), c, K.leaf); };
  const tree = (x, z, s) => { k.cyl(0.05 * s, 0.03 * s, 0.6 * s, 7, x, 0, z, '#5a4634', K.wood); const c = ['#5c7a34', '#4c6b2e', '#6b8138'][Math.floor(r() * 3)]; for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(), d = i ? 0.2 * s : 0; blob(x + Math.cos(a) * d, (0.66 + r() * 0.4) * s, z + Math.sin(a) * d, (0.2 + r() * 0.1) * s, c); } };
  const spots = tier < 2 ? [[2.5, 1.35], [-2.5, 1.5], [2.35, -1.7], [-2.3, -1.9], [0.3, -2.75], [-2.9, -0.2], [2.9, -0.2]] : [[2.65, 1.5], [-2.65, 1.5], [2.5, -1.75], [-2.5, -1.75], [1.3, 2.8], [-1.3, 2.8]];
  spots.forEach(([x, z]) => { const s = tier < 2 ? 0.95 + r() * 0.5 : 0.6 + r() * 0.15; if (tier >= 2) k.cyl(0.2, 0.2, 0.09, 14, x, 0, z, CONC, K.concrete); tree(x, z, s); });
  if (tier === 0) k.box(0.45, 0.03, 1.9, 0, 0.01, 2.1, '#8f7d63', K.plaster); else if (tier === 1) { k.prism(40, 4.9, 0.03, 0, '#a59c90', K.paving); k.box(0.7, 0.035, 1.2, 0, 0, 2.8, '#a59c90', K.paving); }
  for (let i = 0; i < 26; i++) { if (tier < 2 && Math.abs(i - 6.5) < 1.2) continue; const a = (i / 26) * Math.PI * 2; if (tier === 0) { if (i % 2) k.box(0.05, 0.28, 0.05, Math.cos(a) * 3.15, 0, Math.sin(a) * 3.15, WOOD, K.wood); } else k.cyl(0.014, 0.014, 0.24, 5, Math.cos(a) * 3.25, 0, Math.sin(a) * 3.25, STEEL, K.metal); }
  if (tier) { k.add(new THREE.TorusGeometry(3.25, 0.014, 4, 64), mat4(0, 0.24, 0, Math.PI / 2), STEEL, K.metal); for (const a of [0.9, 2.2, 3.9, 5.4]) { const x = Math.cos(a) * 2.95, z = Math.sin(a) * 2.95; k.cyl(0.022, 0.016, 0.72, 6, x, 0, z, DARK, K.metal); k.box(0.22, 0.03, 0.08, x, 0.72, z, DARK, K.metal, -a); k.box(0.18, 0.015, 0.06, x, 0.705, z, '#fff', K.lamp, -a); } }
  return k.build();
}

// ---------- 小物件 ----------
export function propGeos() {
  const P = {};
  { const k = new Kit(51); k.box(0.42, 0.2, 0.22, 0, -0.1, 0, '#b5573c', K.brick); P.brick = k.build(); }
  { // 工程无人机：四旋翼、航灯、吊运砖垛
    const k = new Kit(52); k.box(0.26, 0.09, 0.34, 0, 0, 0, '#3a3e45', K.metal); k.box(0.16, 0.05, 0.2, 0, 0.09, 0, '#fff', K.clan); k.ball(0.045, 0, 0, 0.2, '#111318', K.metal);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { k.box(0.3, 0.03, 0.04, x * 0.2, 0.05, z * 0.2, '#50555d', K.metal, -x * z * 0.78); k.cyl(0.035, 0.035, 0.07, 8, x * 0.31, 0.05, z * 0.31, DARK, K.metal); k.cyl(0.15, 0.15, 0.006, 18, x * 0.31, 0.125, z * 0.31, '#9aa0a8', K.metal); k.ball(0.022, x * 0.31, 0.035, z * 0.31, z > 0 ? '#50ff90' : '#ff4030', K.glow); }
    for (const x of [-0.11, 0.11]) k.box(0.008, 0.26, 0.008, x, -0.26, 0, DARK); k.box(0.36, 0.16, 0.24, 0, -0.42, 0, '#a4593f', K.brick); P.worker = k.build(); }
  { const k = new Kit(53), Y = '#d9a021', bar = (a, b, w = 0.03) => { const d = b.clone().sub(a), m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, 1, 1)); k.add(new THREE.BoxGeometry(w, d.length(), w), m, Y, K.metal); }, V = (x, y, z) => new THREE.Vector3(x, y, z); // 桁架塔吊
    const q = 0.1; for (const x of [-q, q]) for (const z of [-q, q]) bar(V(x, -0.6, z), V(x, 1.7, z)); for (let i = 0; i < 9; i++) { const y = -0.6 + i * 0.25, s = i % 2 ? 1 : -1; bar(V(-q * s, y, q), V(q * s, y + 0.25, q), 0.018); bar(V(-q * s, y, -q), V(q * s, y + 0.25, -q), 0.018); bar(V(q, y, -q * s), V(q, y + 0.25, q * s), 0.018); bar(V(-q, y, -q * s), V(-q, y + 0.25, q * s), 0.018); }
    bar(V(-0.7, 1.7, -0.08), V(2.6, 1.7, -0.08)); bar(V(-0.7, 1.7, 0.08), V(2.6, 1.7, 0.08)); bar(V(0.1, 1.88, 0), V(2.5, 1.84, 0)); for (let i = 0; i < 12; i++) { const x = 0.15 + i * 0.2; bar(V(x, 1.7, 0.08), V(x + 0.1, 1.86, 0), 0.016); bar(V(x + 0.1, 1.86, 0), V(x + 0.2, 1.7, -0.08), 0.016); } bar(V(0, 1.7, 0), V(0, 2.25, 0), 0.05); bar(V(0, 2.25, 0), V(2, 1.86, 0), 0.012); bar(V(0, 2.25, 0), V(-0.65, 1.72, 0), 0.012);
    k.box(0.2, 0.24, 0.18, 0.12, 1.42, 0.18, '#fff', K.window); k.box(0.32, 0.26, 0.22, -0.58, 1.42, 0, CONC, K.concrete); k.box(0.012, 1.0, 0.012, 2.1, 0.7, 0, DARK); k.box(0.4, 0.05, 0.08, 2.1, 0.66, 0, '#8a5a44', K.metal); k.ball(0.045, 0, 2.28, 0, '#ff3020', K.glow); P.crane = k.build(); }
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
  return P;
}
