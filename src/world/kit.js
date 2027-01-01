import * as THREE from 'three';

// 面片类型：同一个材质画完整个世界，靠 aKind 区分表现
export const K = { color: 0, window: 1, clan: 2, neon: 3, lamp: 4, tint: 5, gold: 6, glow: 7, sign: 8 };

export const uniforms = { uNight: { value: 0 }, uLit: { value: 0.4 }, uTime: { value: 0 } };

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const toy = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });
toy.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, uniforms);
  s.vertexShader = s.vertexShader
    .replace('#include <common>', `#include <common>
      attribute float aKind; attribute float aCell; attribute vec3 iClan; attribute vec2 iFx;
      flat varying float vKind; flat varying float vCell; flat varying vec3 vClan; flat varying vec2 vFx;`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vKind = aKind; vCell = aCell; vClan = iClan; vFx = iFx;`);
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>
      uniform float uNight, uLit, uTime;
      flat varying float vKind; flat varying float vCell; flat varying vec3 vClan; flat varying vec2 vFx;
      float h1(float x){ return fract(sin(x * 91.345) * 47453.5453); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      int kind = int(vKind + 0.5);
      float cell = h1(floor(vCell * 997.0 + 0.5) * 0.37 + vFx.x * 13.7);
      if (kind == 1) diffuseColor.rgb = mix(vec3(0.05, 0.13, 0.24), vClan * 0.5, 0.35);
      else if (kind == 2) diffuseColor.rgb = vClan;
      else if (kind == 3) diffuseColor.rgb = vClan * 0.6;
      else if (kind == 5) diffuseColor.rgb = mix(vColor.rgb, vClan, 0.55);
      else if (kind == 6) diffuseColor.rgb = vec3(1.0, 0.62, 0.16);`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      if (kind == 1) roughnessFactor = 0.14; else if (kind == 6) roughnessFactor = 0.28;`)
    .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      if (kind == 1) metalnessFactor = 0.55; else if (kind == 6) metalnessFactor = 0.9;`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (kind == 1) {
        float on = step(cell, uLit);
        vec3 warm = mix(vec3(1.0, 0.62, 0.26), vec3(1.0, 0.86, 0.62), h1(cell * 7.0));
        totalEmissiveRadiance += on * mix(warm, vClan, 0.3) * (0.1 + 0.95 * uNight) * (0.45 + 0.75 * h1(cell * 3.0));
      } else if (kind == 3) totalEmissiveRadiance += vClan * (0.35 + 1.35 * uNight) * (0.85 + 0.15 * sin(uTime * 3.0 + vFx.x * 9.0));
      else if (kind == 4) totalEmissiveRadiance += vec3(1.0, 0.68, 0.3) * (0.25 + 1.3 * uNight);
      else if (kind == 6) totalEmissiveRadiance += vec3(0.5, 0.24, 0.03) * (0.35 + 0.5 * uNight);
      else if (kind == 7) totalEmissiveRadiance += vColor.rgb * 1.5;
      else if (kind == 8) totalEmissiveRadiance += vColor.rgb * (0.35 + 0.45 * uNight);
      totalEmissiveRadiance += mix(vClan, vec3(1.0), 0.45) * vFx.y * 0.9;`);
};

const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

// 把许多小零件合并成一个几何体
export class Kit {
  constructor(seed = 1) { this.pos = []; this.nor = []; this.col = []; this.kind = []; this.cell = []; this.r = rng(seed); }
  add(geo, m, color = '#fff', kind = K.color) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (m) g.applyMatrix4(m);
    g.computeVertexNormals();
    _c.set(color);
    const cell = this.r(), p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) {
      this.pos.push(p[i], p[i + 1], p[i + 2]); this.nor.push(n[i], n[i + 1], n[i + 2]);
      this.col.push(_c.r, _c.g, _c.b); this.kind.push(kind); this.cell.push(cell);
    }
    g.dispose();
    return this;
  }
  box(w, h, d, x, y, z, color, kind, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d), mat4(x, y + h / 2, z, 0, ry), color, kind); }
  // n 边棱柱，w 为对边距离，平面朝 ±z
  prism(n, w, h, y, color, kind, top = w, ry = 0) {
    const k = 0.5 / Math.cos(Math.PI / n);
    return this.add(new THREE.CylinderGeometry(top * k, w * k, h, n), mat4(0, y + h / 2, 0, 0, Math.PI / n + ry), color, kind);
  }
  ball(r, x, y, z, color, kind, sy = 1, detail = 1) { return this.add(new THREE.IcosahedronGeometry(r, detail), mat4(x, y, z, 0, 0, 0, 1, sy, 1), color, kind); }
  cone(r, h, n, x, y, z, color, kind, ry = 0) { return this.add(new THREE.ConeGeometry(r, h, n), mat4(x, y + h / 2, z, 0, ry), color, kind); }
  cyl(r0, r1, h, n, x, y, z, color, kind) { return this.add(new THREE.CylinderGeometry(r1, r0, h, n), mat4(x, y + h / 2, z), color, kind); }
  gable(w, h, d, x, y, z, color, kind) {
    const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
    return this.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), mat4(x, y, z - d / 2), color, kind);
  }
  build() {
    const g = new THREE.BufferGeometry();
    const f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.pos, 3)); g.setAttribute('normal', f(this.nor, 3)); g.setAttribute('color', f(this.col, 3));
    g.setAttribute('aKind', f(this.kind, 1)); g.setAttribute('aCell', f(this.cell, 1));
    return g;
  }
}

// 每帧重新填充的实例列表：begin → push… → end
export class Inst {
  constructor(scene, geo, cap, { shadow = true, mat = toy } = {}) {
    this.cap = cap; this.n = 0;
    this.clan = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage);
    this.fx = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iClan', this.clan); geo.setAttribute('iFx', this.fx);
    this.mesh = new THREE.InstancedMesh(geo, mat, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false; this.mesh.count = 0;
    this.mesh.castShadow = this.mesh.receiveShadow = shadow;
    scene.add(this.mesh);
  }
  begin() { this.n = 0; }
  push(m, color, seed = 0, flash = 0) {
    if (this.n >= this.cap) return;
    const i = this.n++;
    m.toArray(this.mesh.instanceMatrix.array, i * 16);
    if (color) { this.clan.array[i * 3] = color.r; this.clan.array[i * 3 + 1] = color.g; this.clan.array[i * 3 + 2] = color.b; }
    this.fx.array[i * 2] = seed; this.fx.array[i * 2 + 1] = flash;
  }
  end() {
    this.mesh.count = this.n; this.mesh.visible = this.n > 0;
    for (const [a, k] of [[this.mesh.instanceMatrix, 16], [this.clan, 3], [this.fx, 2]]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * k); a.needsUpdate = true; }
  }
}

// 复用临时对象的 TRS 组合
export function trs(out, x, y, z, rx, ry, rz, sx, sy, sz) {
  _e.set(rx, ry, rz); return out.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.set(sx, sy, sz));
}
export const tmpM = () => _m;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = { out: (t) => 1 - (1 - t) ** 3, io: (t) => t * t * (3 - 2 * t), back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  bounce: (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; } };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
