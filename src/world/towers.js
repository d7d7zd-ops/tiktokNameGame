import * as THREE from 'three';
import { Kit, K, mat4, clamp } from './kit.js';
import { LEVELS } from '../config.js';

// 写字楼（4 级）起，每个家族一种专属楼型。tier 0~3 = 写字楼 / 摩天大厦 / 霓虹巨塔 / 通天神塔
const STEEL = '#a9afb8', CONC = '#aaa59c', GOLD = '#cdb17f', BLACK = '#23262c', WHITE = '#dcdad4', LIME = '#cfc2a8';
const TAU = Math.PI * 2, GROW = [1, 1.08, 1.22, 1.4];

// ---------- 平面轮廓（逆时针点列） ----------
const rect = (w, d = w, x = 0, z = 0) => [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
const circle = (n, w, x = 0, z = 0) => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * TAU, r = w / 2 / Math.cos(Math.PI / n); return [x + Math.cos(a) * r, z + Math.sin(a) * r]; });
const rsq = (w, c, x = 0, z = 0, m = 3) => [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([sx, sz, q]) => Array.from({ length: m + 1 }, (_, i) => { const a = (q + i / m) * (Math.PI / 2); return [x + sx * (w / 2 - c) + Math.cos(a) * c, z + sz * (w / 2 - c) + Math.sin(a) * c]; }));
const notch = (w, n) => { const a = w / 2, b = a - n; return [[b, -a], [b, -b], [a, -b], [a, b], [b, b], [b, a], [-b, a], [-b, b], [-a, b], [-a, -b], [-b, -b], [-b, -a]]; };
// 三翼长短不一，逐段旋转 120° 就得到螺旋退台
const lobe = (w) => [0, 1, 2].flatMap((q) => { const h = w * 0.15, r = (w / 2) * [1, 0.84, 0.68][q]; return [[h * 1.75, -h], [r - h * 0.5, -h], [r, -h * 0.45], [r, h * 0.45], [r - h * 0.5, h], [h * 1.75, h]].map(([x, z]) => { const a = (q / 3) * TAU + Math.PI / 2; return [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)]; }); });
const scale = (pts, s) => pts.map(([x, z]) => [x * s, z * s]);

// 把平面拉伸成一层：楼板 + 层间板 + 玻璃 + 竖挺 + 灯带
function ext(k, pts, H, y, { glass = '#2f5378', sp = 0.1, slab = STEEL, slabK = K.metal, fin = 0, finN = 1, finW = 0.04, finC = STEEL, finK = K.metal, led, panel, out = 0 } = {}) {
  const area = pts.reduce((s, [x, z], i) => { const [x2, z2] = pts[(i + 1) % pts.length]; return s + x * z2 - x2 * z; }, 0); if (area < 0) pts = [...pts].reverse();
  k.add(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: H, bevelEnabled: false }), mat4(0, y, 0, -Math.PI / 2), CONC, K.concrete);
  pts.forEach(([ax, az], i) => {
    const [bx, bz] = pts[(i + 1) % pts.length], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), nx = dz / L, nz = -dx / L, ry = Math.atan2(nx, nz), mx = (ax + bx) / 2, mz = (az + bz) / 2, clan = panel?.(i, L);
    k.add(new THREE.PlaneGeometry(L, H * (1 - sp)), mat4(mx + nx * 0.012, y + H * (sp + (1 - sp) / 2), mz + nz * 0.012, 0, ry), glass, clan ? K.facade : K.glass, L, H * (1 - sp));
    k.box(L + 0.02, H * sp, 0.05 + out, mx + nx * (out / 2), y, mz + nz * (out / 2), slab, slabK, ry);
    if (fin && L > 0.25) for (let j = 0; j < finN; j++) { const t = (j + 0.5) / finN; k.box(finW, H, fin, ax + dx * t + (nx * fin) / 2, y, az + dz * t + (nz * fin) / 2, finC, finK, ry); }
    if (led?.(i, L)) k.box(0.05, H, 0.05, ax + nx * 0.03, y, az + nz * 0.03, '#fff', K.neon, ry);
  });
}
const mast = (k, y, h, r, c = STEEL, x = 0, z = 0) => { k.cyl(r, r * 0.5, h * 0.55, 10, x, y, z, c, K.metal); k.cyl(r * 0.45, r * 0.1, h * 0.45, 8, x, y + h * 0.55, z, c, K.metal); k.ball(0.06, x, y + h, z, '#ff3020', K.glow); };
const ringLed = (k, w, y, n = 32, r = 0.03) => k.add(new THREE.TorusGeometry(w / 2, r, 5, n), mat4(0, y, 0, Math.PI / 2), '#fff', K.neon);
const mech = (k, x, y, z) => { k.box(0.5, 0.3, 0.4, x, y, z, '#9fa3a6', K.metal); k.cyl(0.13, 0.13, 0.05, 14, x, y + 0.3, z, BLACK, K.metal); };
const bush = (k, x, y, z, s, c = '#56762f') => k.add(new THREE.IcosahedronGeometry(s, 1), mat4(x, y, z, k.r() * 3, k.r() * 3, 0, 1, 0.85, 1), c, K.leaf);
const strut = (k, a, b, w, c, kd) => { const d = b.clone().sub(a); k.add(new THREE.BoxGeometry(w, d.length(), w), new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), c, kd); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// 每隔 m 层一段，段内等宽
const step = (i, n, m, cut, min) => 1 - (cut * Math.floor(i / m)) / Math.max(min, Math.ceil(n / m) - 1);

// main/alt：标准层与特殊层；crown：塔冠；at(i,n)：第 i 层的 [宽, 转角, x, z, 用特殊层]
export const TYPES = [
  { // 扭转塔：圆角方形逐层旋转，灯带随之成螺旋
    key: 'twist', w: 2.8, plan: (w) => rsq(w, w * 0.24), at: (i, n) => [1 - 0.3 * (i / Math.max(20, n)), i * 0.027],
    opt: (t) => ({ glass: '#3d6c9c', sp: 0.12, slab: '#c3ccd6', led: (i) => i % (t > 1 ? 4 : 8) === 0 && t > 0, panel: (i, L) => L < 0.6 && i < 4, fin: t > 2 ? 0.07 : 0, finN: 5 }),
    crown: (k, W, t, o) => { let y = 0; for (let j = 0; j < 3 + t * 2; j++) { const s = 1 - (j / (3 + t * 2)) * 0.5, g = new Kit(j); const pts = scale(rsq(W, W * 0.24), s).map(([x, z]) => { const a = -j * 0.1; return [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)]; }); ext(k, pts, 0.38, y, { ...o, sp: 0.2 }); y += 0.38; } if (t) mast(k, y, 1.2 + t * 0.9, 0.14); else mech(k, 0, y, 0); } },
  { // 东方宝塔：八角平面，每六层一道飞檐
    key: 'pagoda', w: 3.6, plan: (w) => circle(8, w), at: (i, n) => [step(i, n, 6, 0.48, 3), 0, 0, 0, i % 6 === 5],
    opt: (t) => ({ glass: '#4a3320', sp: 0.16, slab: '#8c6239', fin: 0.08, finN: 4, finC: t > 2 ? GOLD : '#8c6239', panel: (i) => false }),
    alt: (k, W, H, t, o) => { ext(k, circle(8, W), H, 0, o); k.prism(8, W * 1.34, H * 0.5, H * 0.5, '#fff', K.clanTile, W * 1.0); k.prism(8, W * 1.36, 0.05, H * 0.47, GOLD, K.metal); if (t) k.prism(8, W * 1.3, 0.025, H * 0.43, '#fff', K.lamp); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU, r = (W * 1.36) / 2 / Math.cos(Math.PI / 8); k.add(new THREE.ConeGeometry(0.07, 0.42, 5), mat4(Math.cos(a) * r, H * 0.62, Math.sin(a) * r, 0, -a, -0.7), GOLD, K.metal); } },
    crown: (k, W, t) => { let y = 0, w = W; for (let j = 0; j <= 1 + Math.min(t, 2); j++) { k.prism(8, w * 0.8, 0.42, y, '#4a3320', K.glass); k.prism(8, w * 1.18, 0.62, y + 0.4, '#fff', K.clanTile, w * 0.42); k.prism(8, w * 1.2, 0.05, y + 0.38, GOLD, K.metal); y += 0.95; w *= 0.68; } for (let j = 0; j < 4 + t; j++) k.cyl(0.22 - j * 0.022, 0.22 - j * 0.022, 0.07, 12, 0, y + 0.05 + j * 0.17, 0, GOLD, K.gold); k.cyl(0.06, 0.02, 1.3 + t * 0.6, 8, 0, y, 0, GOLD, K.gold); } },
  { // 装饰艺术：石材竖线条，大退台，尖塔
    key: 'deco', w: 3.9, plan: (w) => notch(w, w * 0.11), at: (i, n) => { const u = i / Math.max(14, n); return [u < 0.3 ? 1 : u < 0.55 ? 0.82 : u < 0.78 ? 0.65 : 0.5, 0]; },
    opt: (t) => ({ glass: '#2b2f36', sp: 0.28, slab: '#6f675a', slabK: K.metal, fin: 0.13, finN: 6, finW: 0.17, finC: LIME, finK: K.stone, led: (i, L) => t > 1 && L > 1 && i % 2 === 0 }),
    crown: (k, W, t, o) => { let y = 0, w = W; for (let j = 0; j < 2 + t; j++) { ext(k, notch(w * 0.84, w * 0.1), 0.75, y, { ...o, sp: 0.15 }); k.box(w * 0.88, 0.07, w * 0.88, 0, y + 0.75, 0, LIME, K.stone); y += 0.8; w *= 0.72; } for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; k.box(0.1, 0.7, 0.3, Math.sin(a) * w * 0.4, y, Math.cos(a) * w * 0.4, '#fff', K.facade, a); } k.prism(8, w * 0.7, 0.9 + t * 0.25, y, t > 2 ? GOLD : STEEL, K.metal, 0.18); mast(k, y + 0.85 + t * 0.25, 1.0 + t * 0.8, 0.09, t > 2 ? GOLD : STEEL); } },
  { // 双子塔：两座圆角塔，空中连廊
    key: 'twin', w: 4.3, plan: (w) => null, at: (i) => [1, 0, 0, 0, i % 20 === 12 || i % 20 === 13],
    two: (w) => [-1, 1].map((s) => rsq(w * 0.4, w * 0.13, s * w * 0.3, 0)),
    opt: (t) => ({ glass: '#4f6675', sp: 0.24, slab: '#c9cfd4', out: 0.05, led: (i) => t > 1 && i % 8 === 0, panel: (i, L) => L > 0.5 && i === 3 }),
    alt: (k, W, H, t, o) => { for (const p of TYPES[3].two(W)) ext(k, p, H, 0, o); k.box(W * 0.3, H, 0.62, 0, 0, 0, '#4f6675', K.glass); k.box(W * 0.32, 0.06, 0.7, 0, 0, 0, '#fff', K.neon); k.box(W * 0.32, 0.06, 0.7, 0, H - 0.06, 0, STEEL, K.metal); },
    crown: (k, W, t, o) => { for (const s of [-1, 1]) { let y = 0; for (let j = 0; j < 2 + t; j++) { const w = W * 0.4 * (1 - j * 0.19); ext(k, rsq(w, w * 0.32, s * W * 0.3, 0), 0.5, y, o); y += 0.5; } k.cyl(0.24, 0.03, 0.7 + t * 0.3, 12, s * W * 0.3, y, 0, STEEL, K.metal); mast(k, y + 0.5 + t * 0.3, 0.8 + t * 0.7, 0.06, STEEL, s * W * 0.3); } } },
  { // 子弹形：圆形平面，菱形网格外骨架
    key: 'bullet', w: 3.7, plan: (w) => circle(16, w), at: (i, n) => { const u = i / Math.max(12, n); return [u < 0.42 ? 0.84 + 0.16 * Math.sin((u / 0.42) * (Math.PI / 2)) : 1 - 0.6 * ((u - 0.42) / 0.58) ** 2.3, (i % 2) * (TAU / 16), 0, 0, false]; },
    opt: (t) => ({ glass: '#27505c', sp: 0.05, slab: '#5a646b', panel: (i) => i % 5 === 1 }),
    extra: (k, W, H, t) => { const p = circle(16, W + 0.06); p.forEach(([x, z], i) => { const [x2, z2] = p[(i + 1) % 16], up = i % 2; strut(k, V(x, up ? 0 : H, z), V(x2, up ? H : 0, z2), 0.075, t > 0 && i % 4 < 2 ? '#fff' : WHITE, t > 0 && i % 4 < 2 ? K.neon : K.metal); }); },
    crown: (k, W, t, o) => { const r = W / 2, h = 1.3 + t * 0.55; k.add(new THREE.SphereGeometry(r, 16, 7, 0, TAU, 0, Math.PI / 2), mat4(0, 0, 0, 0, 0, 0, 1, h / r, 1), '#27505c', K.metal); for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const q = (a, e) => V(Math.cos(a) * Math.cos(e) * r * 1.01, Math.sin(e) * h * 1.01, Math.sin(a) * Math.cos(e) * r * 1.01), a = (i / 8) * TAU, d = TAU / 16, e0 = (j / 5) * 1.45, e1 = ((j + 1) / 5) * 1.45; strut(k, q(a + j * d, e0), q(a + (j + 1) * d, e1), 0.05, WHITE, t ? K.neon : K.metal); strut(k, q(a - j * d, e0), q(a - (j + 1) * d, e1), 0.05, WHITE, K.metal); } if (t > 1) mast(k, h, t * 0.8, 0.08); } },
  { // 开洞巨塔：扁板塔，顶部留出大方洞
    key: 'portal', w: 4.4, plan: (w) => rect(w, w * 0.46), at: (i, n) => { const u = i / Math.max(13, n); return [1 - 0.14 * u, 0, 0, 0, u > 0.74 && u < 0.92]; },
    opt: (t) => ({ glass: '#1b2733', sp: 0.08, slab: '#3d444d', fin: 0.06, finN: 8, finC: t > 2 ? GOLD : '#59626d', led: () => t > 0, panel: (i) => i % 2 === 1 }),
    alt: (k, W, H, t, o) => { for (const s of [-1, 1]) { ext(k, rect(W * 0.27, W * 0.46, s * W * 0.365, 0), H, 0, { ...o, finN: 2 }); k.box(0.02, H, W * 0.4, s * W * 0.226, 0, 0, '#fff', K.facade); for (const q of [-1, 1]) k.box(0.06, H, 0.06, s * W * 0.225, 0, q * W * 0.225, '#fff', K.neon); } },
    crown: (k, W, t, o) => { ext(k, rect(W, W * 0.46), 0.7 + t * 0.2, 0, o); const y = 0.7 + t * 0.2; k.box(W * 1.02, 0.07, W * 0.48, 0, y, 0, '#fff', K.neon); if (t > 1) for (const s of [-1, 1]) k.add(new THREE.BoxGeometry(W * 0.2, 1.5 + t * 0.3, W * 0.4), mat4(s * W * 0.36, y + 0.6, 0, 0, 0, s * 0.22), t > 2 ? GOLD : STEEL, K.metal); for (const s of [-1, 1]) mast(k, y, 1.2 + t * 0.75, 0.06, STEEL, s * W * 0.42); mech(k, 0, y + 0.06, 0); } },
  { // 错位方盒：七层一盒，左右前后错开
    key: 'boxes', w: 3.5, plan: (w) => rect(w), at: (i) => { const b = Math.floor(i / 7), a = b * 2.4, d = b ? 0.46 : 0; return [[1, 0.84, 1.04, 0.78, 0.94][b % 5], 0, Math.cos(a) * d, Math.sin(a) * d, i % 7 === 0]; },
    opt: (t) => ({ glass: '#55707f', sp: 0.2, slab: WHITE, slabK: K.plaster, out: 0.1, fin: 0.1, finN: 5, finW: 0.07, finC: t > 2 ? GOLD : WHITE, finK: t > 2 ? K.metal : K.plaster, panel: (i) => i === 1 }),
    alt: (k, W, H, t, o) => { ext(k, rect(W * 0.9), H, 0, { glass: '#55707f', sp: 0.05, panel: () => true }); k.box(W, 0.1, W, 0, H - 0.1, 0, WHITE, K.plaster); k.box(W * 0.98, 0.05, W * 0.98, 0, H - 0.15, 0, '#fff', t ? K.neon : K.lamp); },
    crown: (k, W, t, o) => { let y = 0; for (let j = 0; j < 1 + t; j++) { const w = W * (0.72 - j * 0.14), h = 0.85, q = j % 2 ? -0.3 : 0.3; ext(k, rect(w, w, q, -q), h, y, { ...o, finN: 3 }); k.box(w * 1.05, 0.05, w * 1.05, q, y, -q, '#fff', K.neon); y += h; } mech(k, 0, y, 0); if (t) mast(k, y, 0.8 + t * 0.6, 0.07); } },
  { // 空中森林：外挑露台与满楼绿植
    key: 'forest', w: 3.3, plan: (w) => rect(w), at: (i) => [1, ((i >> 1) % 2) * Math.PI, 0, 0, i % 2 === 1],
    opt: (t) => ({ glass: '#4b5a50', sp: 0.16, slab: '#b9b2a5', slabK: K.concrete, panel: () => false }),
    extra: (k, W, H, t) => TYPES[7].deck(k, W, H, t, 0), alt: (k, W, H, t, o) => { ext(k, rect(W), H, 0, o); TYPES[7].deck(k, W, H, t, 1); },
    deck: (k, W, H, t, odd) => { for (let i = 0; i < 4; i++) { const ry = (i * Math.PI) / 2, s = Math.sin(ry), c = Math.cos(ry), off = ((i + odd) % 2 ? 1 : -1) * W * 0.2, L = W * 0.56, P = (a, q) => [s * (W / 2 + a) + c * (off + q), c * (W / 2 + a) - s * (off + q)], [x, z] = P(0.22, 0); k.box(L, 0.08, 0.5, x, 0, z, '#c9c2b4', K.concrete, ry); const [px, pz] = P(0.44, 0); k.box(L, 0.15, 0.07, px, 0.04, pz, i % 2 ? '#fff' : '#c9c2b4', i % 2 ? K.facade : K.concrete, ry); if (t) { const [lx, lz] = P(0.2, 0); k.box(L * 0.8, 0.02, 0.05, lx, -0.02, lz, '#fff', K.lamp, ry); } for (let j = 0; j < 4; j++) { const [bx, bz] = P(0.3, (j / 3 - 0.5) * L * 0.84); bush(k, bx, 0.17 + k.r() * 0.08, bz, 0.13 + k.r() * 0.08, ['#4b6b2a', '#66823a', '#3f6030'][j % 3]); } } },
    crown: (k, W, t) => { k.box(W, 0.14, W, 0, 0, 0, '#b9b2a5', K.concrete); k.box(W * 0.94, 0.05, W * 0.94, 0, 0.12, 0, '#fff', K.grass); let y = 0.14; for (let j = 0; j < t; j++) { const w = W * (0.62 - j * 0.15); k.box(w, 0.7, w, 0, y, 0, '#4b5a50', K.glass); k.box(w * 1.3, 0.1, w * 1.3, 0, y + 0.7, 0, '#c9c2b4', K.concrete); k.box(w * 1.32, 0.03, w * 1.32, 0, y + 0.68, 0, '#fff', K.neon); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; bush(k, Math.cos(a) * w * 0.57, y + 0.92, Math.sin(a) * w * 0.57, 0.18); } y += 0.8; } for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = W * 0.42; k.cyl(0.03, 0.02, 0.4, 5, Math.cos(a) * r, 0.14, Math.sin(a) * r, '#5a4634', K.wood); bush(k, Math.cos(a) * r, 0.66 + k.r() * 0.15, Math.sin(a) * r, 0.27); } k.cyl(0.05, 0.05, 0.5, 6, 0, y, 0, CONC, K.concrete); bush(k, 0, y + 0.85, 0, 0.5); } },
  { // 巨型斜撑：黑钢 X 支撑，分段收窄
    key: 'brace', w: 4.2, plan: (w) => rect(w), at: (i, n) => [step(i, n, 10, 0.46, 3), 0], brace: 10,
    opt: (t) => ({ glass: '#2a3038', sp: 0.14, slab: '#15171b', fin: 0.04, finN: 7, finC: '#33383f', panel: () => false }),
    crown: (k, W, t, o) => { ext(k, rect(W * 0.92), 0.6, 0, { ...o, panel: () => true }); let w = W * 0.92; for (let j = 0; j < t; j++) { ext(k, rect(w * 0.78), 0.7, 0.6 + j * 0.7, o); w *= 0.78; } const y = 0.6 + t * 0.7; mech(k, 0, y, 0); for (const s of [-1, 1]) mast(k, y, 2 + t * 1.1, 0.1, '#dfe2e6', s * w * 0.28); } },
  { // 三翼塔：三瓣平面，螺旋式退台
    key: 'trilobe', w: 5.2, plan: lobe, at: (i, n) => [step(i, n, 7, 0.56, 3), (Math.floor(i / 7) * TAU) / 3],
    opt: (t) => ({ glass: '#5b6470', sp: 0.14, slab: '#b9a98a', fin: 0.06, finN: 4, finC: t > 0 ? GOLD : STEEL, led: (i) => t > 0 && i % 6 === 2, panel: (i) => i % 6 === 2 }),
    crown: (k, W, t, o) => { let y = 0, w = W; for (let j = 0; j < 2 + t; j++) { w *= 0.74; ext(k, lobe(w), 0.75, y, { ...o, finN: 2 }); y += 0.75; } k.cyl(w * 0.16, w * 0.05, 1 + t * 0.5, 12, 0, y, 0, GOLD, K.metal); mast(k, y + 0.9 + t * 0.5, 1.2 + t * 0.9, 0.08, GOLD); } },
];

function build(type, tier) {
  const T = TYPES[type], W = T.w * GROW[tier], H = LEVELS[4 + tier].hf, o = T.opt(tier), seed = 200 + type * 10 + tier, mk = (fn) => { const k = new Kit(seed); fn(k); return k.build(); };
  const plans = (s = 1) => (T.two ? T.two(W).map((p) => p.map(([x, z]) => [x, z * s])) : [scale(T.plan(W), s)]);
  const g = { W, H };
  g.main = mk((k) => { for (const p of plans()) ext(k, p, H, 0, o); T.extra?.(k, W, H, tier); });
  if (T.alt) g.alt = mk((k) => T.alt(k, W, H, tier, o));
  if (tier > 1 && type !== 7) g.garden = mk((k) => { // 空中花园层：内缩、亮灯、绿植环绕
    for (const p of plans(0.86)) { ext(k, p, H, 0, { glass: '#7d6a4c', sp: 0.04 }); p.forEach(([x, z], i) => { const [x2, z2] = p[(i + 1) % p.length], L = Math.hypot(x2 - x, z2 - z); for (let j = 0; j < Math.max(1, Math.round(L / 0.55)); j++) { const q = (j + 0.5) / Math.max(1, Math.round(L / 0.55)); bush(k, (x + (x2 - x) * q) * 1.07, 0.16, (z + (z2 - z) * q) * 1.07, 0.15); } }); }
    for (const p of plans()) ext(k, p, 0.05, 0, { sp: 1, slab: tier > 2 ? GOLD : STEEL }); });
  if (T.brace) g.brace = mk((k) => { const h = H * T.brace, a = W / 2 + 0.05; for (let i = 0; i < 4; i++) { const ry = (i * Math.PI) / 2, P = (t, y, e = 0) => V(Math.sin(ry) * (a + e) + Math.cos(ry) * t, y, Math.cos(ry) * (a + e) - Math.sin(ry) * t); for (const s of [-1, 1]) { strut(k, P(-s * a, 0), P(s * a, h), 0.17, '#15171b', K.metal); strut(k, P(-s * a, 0, 0.09), P(s * a, h, 0.09), tier ? 0.06 : 0.04, '#fff', tier ? K.neon : K.facade); } strut(k, P(-a, 0), P(-a, h), 0.19, '#15171b', K.metal); strut(k, P(-a, h - 0.06), P(a, h - 0.06), 0.16, '#fff', K.facade); } });
  g.crown = mk((k) => T.crown(k, W, tier, o)); g.crown.computeBoundingBox(); g.crownH = g.crown.boundingBox.max.y;
  return g;
}
export const buildTowers = () => TYPES.map((_, type) => [0, 1, 2, 3].map((tier) => build(type, tier)));

// 第 i 层用哪种几何体、放在哪
export function layout(type, tier, i, n) {
  const [w, r = 0, x = 0, z = 0, alt = false] = TYPES[type].at(i, n);
  return { w: clamp(w, 0.2, 1.1), r, x, z, part: alt ? 'alt' : tier > 1 && type !== 7 && i % 18 === 16 ? 'garden' : 'main' };
}
