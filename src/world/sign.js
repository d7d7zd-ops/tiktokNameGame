import * as THREE from 'three';
import { Inst, mat4 } from './kit.js';

// 把任意文字栅格化成体素砖块：不依赖 3D 字体，中文、韩文、带重音的拉丁字母都能立起来
export function buildSign(parent, text, color, geos) {
  const chars = [...text], cjk = /[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text);
  const px = cjk ? 26 : 20, pad = 3, cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true });
  const font = `900 ${px}px ${cjk ? '' : '"Lilita One", '}"PingFang SC", "Microsoft YaHei", "Noto Sans SC", "WenQuanYi Zen Hei", sans-serif`;
  x.font = font;
  const gap = cjk ? 1 : 1.5, widths = chars.map((c) => x.measureText(c).width + gap), W = Math.ceil(widths.reduce((a, b) => a + b, 0)) + pad * 2, H = Math.ceil(px * 1.35) + pad * 2;
  cv.width = W; cv.height = H; x.font = font; x.textBaseline = 'middle'; x.fillStyle = '#fff';
  let cx = pad; chars.forEach((c, i) => { x.fillText(c, cx, H / 2); cx += widths[i]; });
  const d = x.getImageData(0, 0, W, H).data, on = (i, j) => i >= 0 && j >= 0 && i < W && j < H && d[(j * W + i) * 4 + 3] > 115;
  const face = [], back = [];
  let y0 = H, y1 = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    if (on(i, j)) { face.push([i, j]); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
    let near = false; for (let a = -2; a <= 2 && !near; a++) for (let b = -2; b <= 2 && !near; b++) near = a * a + b * b < 7 && on(i + a, j + b);
    if (near) back.push([i, j]);
  }
  const s = Math.min((cjk ? 2.7 : 1.9) / Math.max(8, y1 - y0 + 1), 6.4 / W), group = new THREE.Group(), cMid = (y0 + y1) / 2;
  const put = (geo, list, z, dz, c) => {
    const inst = new Inst(group, geo.clone(), Math.max(1, list.length), { shadow: false }); inst.begin();
    for (const [i, j] of list) inst.push(mat4((i - W / 2 + 0.5) * s, (cMid - j) * s, z, 0, 0, 0, s * 0.96, s * 0.96, dz), c, i * 0.01);
    inst.end(); return inst;
  };
  const parts = [put(geos.voxelGlow, face, 0.16, 0.3, color), put(geos.voxel, back, 0, 0.34, color.clone().multiplyScalar(0.55))];
  parent.add(group);
  group.userData = { half: ((y1 - y0) / 2 + 2) * s, width: W * s, dispose: () => { parent.remove(group); for (const p of parts) { p.mesh.geometry.dispose(); p.mesh.dispose(); } } };
  return group;
}
