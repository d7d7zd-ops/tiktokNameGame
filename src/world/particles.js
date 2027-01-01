import * as THREE from 'three';

// CPU 模拟的粒子池。shape: 0 柔光点 1 方片 2 星芒
export class Particles {
  constructor(scene, cap, additive) {
    Object.assign(this, { cap, i: 0, pos: new Float32Array(cap * 3), col: new Float32Array(cap * 4), dat: new Float32Array(cap * 3), vel: new Float32Array(cap * 3), life: new Float32Array(cap), max: new Float32Array(cap).fill(1), g: new Float32Array(cap), drag: new Float32Array(cap), size: new Float32Array(cap) });
    const g = new THREE.BufferGeometry();
    this.attrs = [['position', this.pos, 3], ['aCol', this.col, 4], ['aDat', this.dat, 3]].map(([n, a, k]) => { const t = new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, t); return t; });
    this.uScale = { value: 1000 };
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uScale: this.uScale },
      vertexShader: 'attribute vec4 aCol; attribute vec3 aDat; varying vec4 vC; varying vec2 vS; uniform float uScale; void main(){ vC = aCol; vS = aDat.yz; vec4 m = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m; gl_PointSize = aCol.a <= 0. ? 0. : min(160., aDat.x * uScale / -m.z); }',
      fragmentShader: `varying vec4 vC; varying vec2 vS; void main(){ vec2 p = gl_PointCoord - .5; float c = cos(vS.y), s = sin(vS.y); p = mat2(c, s, -s, c) * p; float a;
        if (vS.x < .5) { a = smoothstep(.5, 0., length(p)); a *= a; } else if (vS.x < 1.5) { a = step(abs(p.x), .32) * step(abs(p.y), .2 * abs(cos(vS.y * 2.3)) + .05); }
        else { vec2 q = abs(p); a = smoothstep(.5, 0., length(p)) * smoothstep(.06, .0, min(q.x, q.y)) + smoothstep(.16, 0., length(p)); }
        if (a * vC.a < .01) discard; gl_FragColor = vec4(vC.rgb, a * vC.a); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    scene.add(this.mesh);
  }
  add(x, y, z, vx, vy, vz, color, { life = 1, size = 0.3, g = 0, drag = 0.5, shape = 0, boost = 1 } = {}) {
    const i = this.i = (this.i + 1) % this.cap, j = i * 3;
    this.pos[j] = x; this.pos[j + 1] = y; this.pos[j + 2] = z; this.vel[j] = vx; this.vel[j + 1] = vy; this.vel[j + 2] = vz;
    this.col[i * 4] = color.r * boost; this.col[i * 4 + 1] = color.g * boost; this.col[i * 4 + 2] = color.b * boost; this.col[i * 4 + 3] = 1;
    this.life[i] = this.max[i] = life; this.g[i] = g; this.drag[i] = drag; this.size[i] = size; this.dat[j + 1] = shape; this.dat[j + 2] = Math.random() * 6;
  }
  burst(p, n, speed, color, o = {}) {
    for (let k = 0; k < n; k++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u), v = speed * (o.shell ? 0.9 + Math.random() * 0.15 : 0.3 + Math.random() * 0.8);
      this.add(p.x, p.y, p.z, Math.cos(a) * s * v, u * v * (o.flat ?? 1) + (o.up ?? 0), Math.sin(a) * s * v, Array.isArray(color) ? color[k % color.length] : color, { ...o, life: (o.life ?? 1) * (0.6 + Math.random() * 0.6) });
    }
  }
  update(dt) {
    for (let i = 0; i < this.cap; i++) {
      if (this.life[i] <= 0) continue;
      const j = i * 3, d = Math.exp(-this.drag[i] * dt); this.life[i] -= dt;
      this.vel[j] *= d; this.vel[j + 1] = this.vel[j + 1] * d - this.g[i] * dt; this.vel[j + 2] *= d;
      this.pos[j] += this.vel[j] * dt; this.pos[j + 1] += this.vel[j + 1] * dt; this.pos[j + 2] += this.vel[j + 2] * dt;
      const k = Math.max(0, this.life[i] / this.max[i]); this.col[i * 4 + 3] = Math.min(1, k * 2); this.dat[j] = this.size[i] * (0.4 + 0.6 * k); this.dat[j + 2] += dt * 4;
    }
    for (const a of this.attrs) a.needsUpdate = true;
  }
}
