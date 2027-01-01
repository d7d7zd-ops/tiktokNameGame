import * as THREE from 'three';
import { damp, clamp, ease } from './kit.js';
import { SLOTS } from './city.js';

// 自动导播：默认全景缓慢摇摆，关键时刻切特写，保证画面总有事发生
export class Director {
  constructor(camera, city) { Object.assign(this, { camera, city, shot: null, cool: 0, shakeAmp: 0, t: 0, pos: new THREE.Vector3(0, 20, 70), look: new THREE.Vector3(0, 5, 0), wide: { pos: new THREE.Vector3(), look: new THREE.Vector3() }, D: 60, safe: { top: 0.5, bottom: -0.72 } }); }

  #wide(dt) {
    const pts = [], h = Math.max(6, ...[...this.city.views.values()].filter((v) => !v.gone).map((v) => v.topY));
    SLOTS.forEach((b, i) => { const s = { x: b.x * this.city.spread, y: b.y, z: b.z }, v = [...this.city.views.values()].find((x) => x.slot === i && !x.gone); if (i > 2 && !v) return; pts.push([s.x - 3.6, s.y - 2.5, s.z], [s.x + 3.6, s.y - 2.5, s.z], [s.x - 2.6, s.y + (v?.topY ?? 2) + 5, s.z], [s.x + 2.6, s.y + (v?.topY ?? 2) + 5, s.z]); });
    const yaw = Math.sin(this.t * 0.11) * 0.34, pitch = 0.235 - clamp(h / 50) * 0.11 + Math.sin(this.t * 0.07) * 0.03;
    const f = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)), r = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), u = new THREE.Vector3().crossVectors(r, f);
    const ty = Math.tan((this.camera.fov * Math.PI) / 360), tx = ty * this.camera.aspect * 0.97, P = pts.map((p) => { const q = new THREE.Vector3(...p); return [q.dot(r), q.dot(u), q.dot(f)]; });
    let lo = 10, hi = 320, shift = 0; // 二分出刚好装下全部岛屿、且避开 HUD 的距离
    for (let i = 0; i < 16; i++) { const D = (lo + hi) / 2; let a = -1e9, b = 1e9, ok = true; for (const [x, y, z] of P) { const d = D + z; if (d < 4 || Math.abs(x) > tx * d) { ok = false; break; } a = Math.max(a, y - ty * (this.safe.top - (this.event ? 0.1 : 0)) * d); b = Math.min(b, y - ty * this.safe.bottom * d); } if (ok && a <= b) { hi = D; shift = (a + b) / 2; } else lo = D; }
    this.D = damp(this.D, hi, 1.5, dt); this.S = damp(this.S ?? shift, shift, 1.5, dt);
    this.city.signScale = damp(this.city.signScale, this.shot ? 1 : clamp(this.D / 75, 1, 1.75), 2, dt);
    this.wide.pos.copy(u).multiplyScalar(this.S).addScaledVector(f, -this.D); this.wide.look.copy(this.wide.pos).addScaledVector(f, this.D); // 注视点放在场景中心，切镜头时才不会甩向天空
  }

  // style: top 顶部环绕 / rise 从地面升到塔尖 / full 整塔
  focus(v, { dur = 3, prio = 1, style = 'top' } = {}) {
    if (!v || this.locked || (this.shot && this.shot.prio >= prio) || (!this.shot && prio < 3 && this.cool > 0)) return false;
    this.shot = { v, dur, prio, style, t: 0, a0: (v.pos.x > 1 ? -0.5 : v.pos.x < -1 ? 0.5 : -0.4) };
    return true;
  }
  versus(a, b, dur, prio = 3) { if (a && b && !this.locked && !(this.shot && this.shot.prio >= prio)) this.shot = { v: a, b, dur, prio, style: 'versus', t: 0 }; }
  release() { this.shot = null; }
  shake(a) { this.shakeAmp = Math.max(this.shakeAmp, a); }

  update(dt) {
    this.t += dt; this.cool -= dt; this.#wide(dt);
    let P = this.wide.pos, L = this.wide.look, k = 2.4; const s = this.shot;
    if (s) {
      s.t += dt; const q = s.t / s.dur, v = s.v; P = new THREE.Vector3(); L = new THREE.Vector3();
      if (q >= 1 || v.gone) { this.shot = null; this.cool = 7; }
      const H = v.topY, a = s.a0 + q * 0.8, half = Math.tan((this.camera.fov * Math.PI) / 360);
      if (s.style === 'versus') { const b = s.b, mx = (v.pos.x + b.pos.x) / 2, mz = Math.max(v.pos.z, b.pos.z), top = Math.max(v.top.y, b.top.y), bot = Math.min(v.pos.y, b.pos.y), w = Math.abs(v.pos.x - b.pos.x) + 9, d = Math.max((top - bot + 7) / (2 * half * 0.62), w / (2 * half * this.camera.aspect)); L.set(mx, (top + bot) / 2 + 1, mz - 2); P.set(mx + Math.sin(s.t * 0.3) * 5, L.y + d * 0.16, mz + d); }
      else if (s.style === 'full') { const d = (H + 13) / (2 * half * 0.6); L.set(v.pos.x, v.pos.y + H * 0.5 + 1.5, v.pos.z); P.set(L.x + Math.sin(a) * d, L.y + d * 0.12, L.z + Math.cos(a) * d); }
      else if (s.style === 'result') { const d = (H + 9) / (2 * half * 0.44), b = a * 0.9 + Math.sin(s.t * 0.25) * 0.3; L.set(v.pos.x, v.pos.y + H * 0.5 + 2 - d * half * 0.44, v.pos.z); P.set(L.x + Math.sin(b) * d, L.y + d * 0.1, L.z + Math.cos(b) * d); }
      else if (s.style === 'rise') { const e = ease.io(clamp(q * 1.25)), y = v.pos.y + 2 + e * H; L.set(v.pos.x, y + 1.5, v.pos.z); P.set(L.x + Math.sin(a * 2) * 17, y + 7 - e * 9, L.z + Math.cos(a * 2) * 17); }
      else { const d = 19 + Math.min(8, H * 0.16); L.set(v.pos.x, v.top.y - 3.6, v.pos.z); P.set(L.x + Math.sin(a) * d, L.y + 4, L.z + Math.cos(a) * d); }
      k = 3.4;
    }
    const e = 1 - Math.exp(-k * dt); this.pos.lerp(P, e); this.look.lerp(L, e);
    this.camera.position.copy(this.pos); this.shakeAmp = Math.max(0, this.shakeAmp - dt * 1.5); const q = this.shakeAmp ** 2 * 0.9;
    this.camera.position.x += Math.sin(this.t * 53) * q; this.camera.position.y += Math.sin(this.t * 47 + 2) * q;
    this.camera.lookAt(this.look);
  }
}
