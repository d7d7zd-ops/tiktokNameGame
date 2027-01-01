import * as THREE from 'three';
import { trs, clamp, ease } from './kit.js';

const A = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const q = new THREE.Quaternion(), S = new THREE.Vector3();
const C = Object.fromEntries(Object.entries({ white: '#fff', gold: '#ffc545', pink: '#ff6fa8', cyan: '#7fe9ff', red: '#ff5340', rose: '#ff3d6a', smoke: '#e8dcea' }).map(([k, v]) => [k, new THREE.Color(v)]));
const RAINBOW = ['#ff5a5f', '#ffb01f', '#ffe14d', '#3fd488', '#2fb9ff', '#a06bff'].map((c) => new THREE.Color(c));
const face = (m, pos, dir, s) => m.compose(pos, q.setFromUnitVectors(Z, dir), S.setScalar(s));

// 所有“大动作”特效：礼物、升级、攻击、护盾、登顶
export class Spectacle {
  constructor(scene, city, fx, hooks) {
    Object.assign(this, { scene, city, fx, hooks, list: [] });
    const ringGeo = new THREE.RingGeometry(0.72, 1, 64).rotateX(-Math.PI / 2);
    this.rings = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; scene.add(m); return m; });
    this.ri = 0;
    const beamMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color() }, a: { value: 0 }, t: { value: 0 } },
      vertexShader: 'varying vec2 u; varying vec3 n; varying vec3 e; void main(){ u = uv; vec4 m = modelViewMatrix * vec4(position,1.); n = normalize(normalMatrix * normal); e = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
      fragmentShader: 'varying vec2 u; varying vec3 n; varying vec3 e; uniform vec3 c; uniform float a, t; void main(){ float f = pow(abs(dot(n, e)), 2.); float s = .7 + .3 * sin(u.x * 75. + t * 2.) * sin(u.y * 30. - t * 6.); gl_FragColor = vec4(c * f * s * pow(1. - u.y, 1.4) * a, 1.); }' });
    this.beams = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 32, 1, true).translate(0, 0.5, 0), beamMat()); m.visible = false; m.frustumCulled = false; scene.add(m); return m; });
    this.shields = new Map();
    this.shieldGeo = new THREE.CapsuleGeometry(1, 1, 10, 28);
  }

  run(dur, tick, end) { this.list.push({ t: 0, dur, tick, end }); }
  after(s, fn) { this.run(s, () => {}, fn); }
  clear() { this.list = []; for (const b of this.beams) b.visible = false; for (const [, m] of this.shields) this.#drop(m); this.shields.clear(); }
  #drop(m) { this.scene.remove(m); m.material.dispose(); }

  ring(pos, color, size = 8, dur = 0.9) {
    const m = this.rings[this.ri++ % this.rings.length], p = pos.clone(); m.visible = true; m.material.color.copy(color);
    this.run(dur, (k) => { m.position.copy(p); m.scale.setScalar(0.4 + ease.out(k) * size); m.material.opacity = (1 - k) * 0.9; }, () => { m.visible = false; });
  }
  beam(v, color, w = 3, dur = 2, h = 70) {
    const m = this.beams.find((b) => !b.visible); if (!m) return; m.visible = true; m.material.uniforms.c.value.copy(color);
    this.run(dur, (k, dt) => { m.position.copy(v.pos); m.scale.set(w * (0.6 + 0.4 * Math.sin(k * Math.PI)), h, w * (0.6 + 0.4 * Math.sin(k * Math.PI))); m.material.uniforms.a.value = Math.sin(k * Math.PI) * 0.6; m.material.uniforms.t.value += dt; }, () => { m.visible = false; });
  }
  firework(pos, colors = RAINBOW) {
    const c = colors[Math.floor(Math.random() * colors.length)], c2 = colors[Math.floor(Math.random() * colors.length)];
    this.fx.spark.burst(pos, 90, 11, [c, c, c2], { life: 1.7, size: 0.62, g: 3.2, drag: 1.5, shell: true, boost: 1.5 }); this.fx.spark.burst(pos, 24, 5, C.white, { life: 0.8, size: 0.8, shape: 2, drag: 2 }); this.hooks.sound('firework');
  }
  confetti(pos, n = 80) { this.fx.dust.burst(pos, n, 9, RAINBOW, { life: 3, size: 0.42, g: 3.4, drag: 1.6, shape: 1, up: 4 }); }

  levelUp(v, level) {
    v.flash = 1; this.ring(v.pos, v.color, 9); this.after(0.15, () => this.ring(v.pos, C.white, 7)); this.beam(v, v.color, 2.6 + level * 0.15, 1.5, 24 + level * 7);
    this.run(1.2, (k, dt) => { for (let i = 0; i < 90 * dt; i++) { const a = k * 22 + i; this.fx.spark.add(v.pos.x + Math.cos(a) * 2.9, v.pos.y + k * v.topY, v.pos.z + Math.sin(a) * 2.9, 0, 1.5, 0, i % 2 ? v.color : C.white, { life: 0.9, size: 0.6, shape: 2 }); } }, () => { this.confetti(v.top, 40 + level * 12); if (level >= 4) this.firework(v.top); });
  }
  throne(v) { v.flash = 1; this.beam(v, C.gold, 4.4, 3.4, 95); for (let i = 0; i < 4; i++) this.after(0.3 + i * 0.22, () => this.ring(v.pos, C.gold, 13)); for (let i = 0; i < 5; i++) this.after(0.5 + i * 0.35, () => this.firework(P.copy(v.top).add(Q.set((Math.random() - 0.5) * 14, Math.random() * 6, -2)), [C.gold, v.color, C.white])); this.hooks.shake(0.5); }

  rose(v) { this.fx.dust.burst(v.build, 14, 4, [C.rose, C.pink], { life: 1.6, size: 0.4, g: 2, drag: 1.4, shape: 1, up: 2 }); }
  heart(v) { for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI * 2, x = 16 * Math.sin(a) ** 3 / 7, y = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 7; this.fx.spark.add(v.top.x + x * 0.3, v.top.y + 1.5 + y * 0.3, v.top.z + 1, x * 1.7, y * 1.7, 0, C.rose, { life: 1.3, size: 0.7, drag: 2.2, boost: 1.5 }); } }
  donut(v) {
    this.run(1.7, (k) => { const h = v.topY + 9, y = k < 0.5 ? h * (1 - ease.io(k * 2)) + 0.6 : h * ease.io((k - 0.5) * 2) * 0.8 + 0.6, s = 3.3 * Math.sin(Math.min(1, k * 6) * Math.PI / 2) * (k > 0.9 ? (1 - k) * 10 : 1); trs(A, v.pos.x, v.pos.y + y, v.pos.z, 0, k * 11, 0, s, s, s); this.city.p.donut.push(A, v.color, 0, 0.1); P.set(v.pos.x, v.pos.y + y, v.pos.z); this.fx.spark.burst(P, 2, 5, RAINBOW, { life: 0.7, size: 0.5, flat: 0.2 }); }, () => { v.flash = 0.8; this.ring(v.build, C.pink, 7); this.confetti(v.top, 50); });
  }
  shield(v) {
    let m = this.shields.get(v); if (m) { m.userData.born = 0; return; }
    m = new THREE.Mesh(this.shieldGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: v.color.clone().lerp(C.cyan, 0.6) }, a: { value: 0 }, t: { value: 0 } },
      vertexShader: 'varying vec3 n,e,w; void main(){ vec4 m = modelViewMatrix * vec4(position,1.); n = normalize(normalMatrix * normal); e = normalize(-m.xyz); w = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * m; }',
      fragmentShader: `varying vec3 n,e,w; uniform vec3 c; uniform float a,t; float hx(vec2 p){ p *= vec2(1., 1.1547); p.x += mod(floor(p.y), 2.) * .5; p = abs(fract(p) - .5); return smoothstep(.40, .49, max(p.x * .9 + p.y * .5, p.y)); }
        void main(){ float f = pow(1. - abs(dot(n, e)), 2.2); float g = hx(vec2(atan(n.x, n.z) * 2.6, w.y * .8)); float s = smoothstep(.12, 0., abs(fract(w.y * .05 - t * .35) - .5)); gl_FragColor = vec4(c * (f * .4 + g * (.05 + f * .3) + s * .1) * a, 1.); }` }));
    m.userData = { born: 0 }; m.frustumCulled = false; this.scene.add(m); this.shields.set(v, m); this.ring(v.pos, C.cyan, 9);
  }
  punch(a, b, blocked, done) {
    const from = a.build.clone(), to = new THREE.Vector3(), prev = new THREE.Vector3(), dir = new THREE.Vector3(0, 0, 1);
    this.run(1.35, (k) => {
      to.copy(b.pos); to.y += b.topY * 0.55 * 0.9;
      if (k < 0.3) { P.copy(from); P.y += 2.5 + ease.back(k / 0.3) * 1.5; dir.subVectors(to, P).normalize(); face(A, P, dir, 1.9 * ease.back(k / 0.3)); } // 蓄力
      else { const e = ((k - 0.3) / 0.7) ** 2.4; Q.copy(from); Q.y += 4; P.lerpVectors(Q, to, e); P.y += Math.sin(e * Math.PI) * 5; if (prev.lengthSq() && prev.distanceToSquared(P) > 1e-6) dir.subVectors(P, prev).normalize(); face(A, P, dir, 1.9); this.fx.spark.burst(P, 4, 1.6, [C.red, C.gold], { life: 0.7, size: 0.9 }); this.fx.dust.burst(P, 1, 0.8, C.smoke, { life: 1, size: 1 }); }
      prev.copy(P); this.city.p.glove.push(A, a.color);
    }, () => {
      this.ring(P.copy(to), blocked ? C.cyan : C.red, 9, 0.6); this.hooks.sound(blocked ? 'block' : 'punch'); this.hooks.shake(blocked ? 0.4 : 0.9);
      this.fx.spark.burst(to, 60, 10, blocked ? [C.cyan, C.white] : [C.gold, C.red, C.white], { life: 0.9, size: 0.7 });
      if (!blocked) { b.shake = 1; b.flash = 0.6; this.fx.dust.burst(to, 50, 8, [b.color, C.smoke, b.color], { life: 2, size: 0.55, g: 12, shape: 1, up: 3 }); this.fx.dust.burst(to, 14, 3.5, C.smoke, { life: 1.6, size: 2.2, drag: 1.5 }); this.city.throwBricks(a.clan, 16, to, true); }
      done?.();
    });
  }
  whale(v) {
    const spin = Math.random() < 0.5 ? 1 : -1, pos = (k, o) => { const a = -2.6 + k * 7.4, r = 9 - Math.sin(k * Math.PI) * 2.2; return o.set(v.pos.x + Math.cos(a) * r * spin, v.pos.y - 9 + (v.topY + 13) * ease.io(Math.min(1, k * 1.35)) + (k > 0.8 ? (k - 0.8) * 60 : 0), v.pos.z + Math.sin(a) * r); };
    let drop = 0;
    this.run(6.2, (k, dt) => {
      pos(k, P); pos(Math.min(1.02, k + 0.01), Q); Q.sub(P).normalize(); const t = k * 6.2, s = 1.35 * clamp(k * 8) * clamp((1 - k) * 8);
      face(A, P, Q, 1); const yaw = Math.atan2(Q.x, Q.z), pitch = -Math.asin(Q.y) + Math.sin(t * 3.4) * 0.13; trs(A, P.x, P.y, P.z, pitch, yaw, 0, s, s, s); this.city.p.whale.push(A, v.color, 0, 0.05);
      for (let i = 0; i < 70 * dt; i++) this.fx.spark.add(P.x + (Math.random() - 0.5) * 3, P.y - 0.5, P.z + (Math.random() - 0.5) * 3, 0, -1.4, 0, i % 3 ? C.cyan : C.white, { life: 1.8, size: 0.6, shape: 2, g: 1 });
      drop += dt; if (k > 0.2 && k < 0.85 && drop > 0.11) { drop = 0; this.city.throwBricks(v.clan, 4, P, true); }
    }, () => { this.ring(v.build, C.cyan, 12); this.firework(v.top, [C.cyan, v.color, C.white]); });
  }
  dragon(v) {
    const SEG = 64, at = (d, o) => { const h = v.topY + 7, turns = Math.max(2.4, h / 9), u = clamp(d, 0, 1), a = u * turns * Math.PI * 2, r = 4.1 * (v.wide ?? 1) - u * 1.1 + Math.sin(d * 40) * 0.12; if (d > 1) return o.set(v.pos.x + Math.cos(a + (d - 1) * 9) * (3 + (d - 1) * 9), v.pos.y + h + (d - 1) * 42, v.pos.z + Math.sin(a + (d - 1) * 9) * (3 + (d - 1) * 9)); return o.set(v.pos.x + Math.cos(a) * r, v.pos.y - 7 + u * (h + 7) + Math.min(0, d) * 40, v.pos.z + Math.sin(a) * r); };
    this.beam(v, C.gold, 5, 7, 100); this.hooks.shake(0.6);
    const len = Math.max(0.3, Math.min(0.62, 34 / (v.topY + 26))); let drop = 0;
    this.run(7.6, (k, dt) => {
      const head = -0.1 + k * 1.62;
      for (let i = SEG; i >= 1; i--) { const d = head - (i / SEG) * len; at(d, P); at(d + 0.01, Q); Q.sub(P).normalize(); face(A, P, Q, (i < 6 ? 0.85 + i * 0.06 : 1.2 * (1 - ((i - 6) / SEG) ** 1.6 * 0.85)) * 1.15); this.city.p.scale.push(A, C.gold, i, 0.12 + 0.3 * Math.max(0, Math.sin(k * 40 - i * 0.4))); if (Math.random() < dt * 2.2) this.fx.spark.add(P.x, P.y, P.z, (Math.random() - 0.5) * 2, 0.4, (Math.random() - 0.5) * 2, i % 2 ? C.gold : C.red, { life: 1.2, size: 0.8 }); }
      at(head, P); at(head + 0.012, Q); Q.sub(P).normalize(); face(A, P, Q, 1.5); this.city.p.dragonHead.push(A, C.gold, 0, 0.1); this.fx.spark.burst(P, 3, 3, [C.gold, C.red], { life: 0.8, size: 0.9 });
      drop += dt; if (k > 0.15 && k < 0.8 && drop > 0.1) { drop = 0; this.city.throwBricks(v.clan, 5, P, true); }
    }, () => { for (let i = 0; i < 6; i++) this.after(i * 0.18, () => this.firework(Q.copy(v.top).add(P.set((Math.random() - 0.5) * 12, Math.random() * 7, 0)), [C.gold, C.red, v.color])); this.ring(v.build, C.gold, 16); });
  }

  update(dt, gameTime) {
    const run = this.list; this.list = [];
    for (const f of run) { f.t += dt; const k = Math.min(1, f.t / f.dur); f.tick(k, dt); if (k < 1) this.list.push(f); else f.end?.(); }
    for (const [v, m] of this.shields) {
      const on = v.clan.shieldUntil > gameTime && !v.gone, u = m.material.uniforms; m.userData.born += dt; u.t.value += dt; u.a.value += ((on ? 1 : 0) - u.a.value) * Math.min(1, dt * 5);
      const h = v.topY * 0.5; m.position.set(v.pos.x, v.pos.y + h, v.pos.z); m.scale.set(3.7 * (v.wide ?? 1), (v.topY + 3) / 3, 3.7 * (v.wide ?? 1));
      if (!on && u.a.value < 0.03) { this.#drop(m); this.shields.delete(v); }
    }
  }
}
