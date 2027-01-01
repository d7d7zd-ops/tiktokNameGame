import * as THREE from 'three';
import { uniforms, clamp, rng } from './kit.js';

// 一局 = 一个黄昏到极光之夜，紧张感随天色推进
const KEYS = [
  { at: 0,    top: '#1673d6', mid: '#58bdf0', hor: '#ffd3a0', lit: '#fff6ea', shade: '#a99ade', sun: '#ffdca0', si: 3.4, hemi: 1.1, sunY: 0.3, night: 0.05, stars: 0, aur: 0 },
  { at: 0.28, top: '#3a54c4', mid: '#ee7f98', hor: '#ffb765', lit: '#ffd9b8', shade: '#9a76b8', sun: '#ffb070', si: 3.2, hemi: 0.95, sunY: 0.13, night: 0.28, stars: 0.05, aur: 0 },
  { at: 0.5,  top: '#2b2f86', mid: '#a04a9c', hor: '#ff8f78', lit: '#f0a0a8', shade: '#5f4a9a', sun: '#ff8f80', si: 2.3, hemi: 0.8, sunY: 0.05, night: 0.65, stars: 0.5, aur: 0.1 },
  { at: 0.76, top: '#0e1648', mid: '#2b3f94', hor: '#7a62c8', lit: '#7f8fdc', shade: '#2a2c6c', sun: '#a8bcff', si: 1.6, hemi: 0.7, sunY: 0.2, night: 1, stars: 1, aur: 0.35 },
  { at: 0.84, top: '#0b1040', mid: '#1f4f8c', hor: '#c05ac0', lit: '#86b0e8', shade: '#2c2a70', sun: '#a8d0ff', si: 1.7, hemi: 0.75, sunY: 0.2, night: 1, stars: 1, aur: 1 },
  { at: 1,    top: '#140a44', mid: '#2a3f9c', hor: '#ff6aa0', lit: '#a8a0f0', shade: '#3a2878', sun: '#c8c8ff', si: 1.8, hemi: 0.8, sunY: 0.2, night: 1, stars: 1, aur: 1 },
].map((k) => ({ ...k, ...Object.fromEntries(['top', 'mid', 'hor', 'lit', 'shade', 'sun'].map((c) => [c, new THREE.Color(k[c])])) }));

const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }`;

export class Sky {
  constructor(scene, renderer) {
    this.scene = scene;
    this.u = { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uLitC: { value: new THREE.Color() }, uShade: { value: new THREE.Color() },
      uSunC: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 0.3, -1) }, uStars: { value: 0 }, uAur: { value: 0 }, uTime: uniforms.uTime };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: this.u,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); }',
      fragmentShader: `varying vec3 vD; uniform vec3 uTop,uMid,uHor,uSunC,uSunDir,uLitC; uniform float uStars,uAur,uTime; ${NOISE}
        void main(){ vec3 d = normalize(vD); float h = d.y;
          vec3 c = mix(uHor, uMid, smoothstep(-.1, .035, h)); c = mix(c, uTop, smoothstep(.0, .3, h));
          float s = max(dot(d, normalize(uSunDir)), 0.);
          c += uSunC * (pow(s, 900.) * 5. + pow(s, 40.) * .22 + pow(s, 6.) * .07);
          vec2 az = vec2(atan(d.x, -d.z), h);
          float wisps = smoothstep(.52, .85, fbm(vec2(az.x * 2.2 + uTime * .006, h * 9.))) * smoothstep(.0, .12, h) * smoothstep(.7, .2, h);
          c = mix(c, uLitC, wisps * .42);
          vec2 g = vec2(az.x * 70., h * 90.), id = floor(g); float r = hash(id); vec2 o = vec2(hash(id + 7.), hash(id + 13.)) * .7 + .15;
          float st = smoothstep(.1 * r, 0., length(fract(g) - o)) * step(.86, r) * (.6 + .4 * sin(uTime * (1. + r * 4.) + r * 99.));
          c += st * uStars * smoothstep(-.02, .12, h) * 2.2;
          float w = fbm(vec2(az.x * 1.6 + uTime * .03, uTime * .05)) - .5; float band = h - .09 - w * .22;
          float cur = smoothstep(0., .03, band) * exp(-max(band, 0.) * 9.) * (.35 + .9 * noise(vec2(az.x * 26. + w * 12., uTime * .35)));
          c += cur * mix(vec3(.10, .95, .62), vec3(.75, .22, .95), smoothstep(0., .3, band)) * uAur * .8;
          gl_FragColor = vec4(c, 1.); }` }));
    this.dome.renderOrder = -10; this.dome.frustumCulled = false;
    scene.add(this.dome);

    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 700, 90, 90).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: `varying vec3 vP; varying float vH; uniform float uTime; ${NOISE}
        void main(){ vec3 p = position; float n = fbm(p.xz * .035 + uTime * .02); vH = n; p.y += (n - .45) * 13.; vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vP; varying float vH; uniform vec3 uHor,uLitC,uShade,uSunC,uSunDir; uniform float uTime; ${NOISE}
        void main(){ vec2 q = vP.xz * .055 + vec2(uTime * .022, uTime * .01); float a = fbm(q + fbm(q * 1.7) * .9), b = fbm(q + fbm(q * 1.7) * .9 + normalize(uSunDir.xz) * .12);
          float n = a * .6 + vH * .55; float l = clamp((a - b) * 3.2 + .5, 0., 1.);
          vec3 c = mix(uShade, uLitC, smoothstep(.32, .78, n) * .75 + l * .25); c += uSunC * pow(l, 3.) * .16;
          float d = length(vP.xz - cameraPosition.xz); c = mix(c, uHor, smoothstep(50., 260., d));
          gl_FragColor = vec4(c, 1.); }` }));
    this.sea.position.y = -19;
    scene.add(this.sea);

    this.puffs = this.#puffs();
    this.sun = new THREE.DirectionalLight('#fff', 3);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.05;
    Object.assign(this.sun.shadow.camera, { left: -24, right: 24, top: 52, bottom: -26, near: 1, far: 190 });
    this.hemi = new THREE.HemisphereLight('#fff', '#888', 1);
    scene.add(this.sun, this.sun.target, this.hemi);
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envAt = -1;
    this.update(0);
  }

  #puffs() {
    // 用噪声画一张云朵贴图，做成一层层漂移的软云
    const S = 256, cv = Object.assign(document.createElement('canvas'), { width: S, height: S }), x = cv.getContext('2d'), r = rng(9);
    for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = r() * 0.3, px = S * (0.5 + Math.cos(a) * d * 1.05), py = S * (0.58 + Math.sin(a) * d * 0.42), R = S * (0.06 + r() * 0.11);
      const g = x.createRadialGradient(px, py - R * 0.3, 0, px, py, R); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - R, py - R, 2 * R, 2 * R); }
    const map = new THREE.CanvasTexture(cv), list = [];
    for (let i = 0; i < 46; i++) {
      const back = i < 26, m = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: back ? 0.9 : 0.6 }));
      m.position.set((r() - 0.5) * (back ? 130 : 70), -17 + r() * (back ? 9 : 4), back ? -30 - r() * 70 : -14 + r() * 34);
      const s = back ? 24 + r() * 30 : 12 + r() * 12; m.scale.set(s, s * 0.62, 1); m.userData = { v: 0.3 + r() * 0.6, shade: r() * 0.6 }; this.scene.add(m); list.push(m);
    }
    return list;
  }

  update(p, dt = 0) {
    let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1].at) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = clamp((p - a.at) / (b.at - a.at)), L = (k) => a[k] + (b[k] - a[k]) * t, u = this.u;
    for (const [n, k] of [['uTop', 'top'], ['uMid', 'mid'], ['uHor', 'hor'], ['uLitC', 'lit'], ['uShade', 'shade'], ['uSunC', 'sun']]) u[n].value.lerpColors(a[k], b[k], t);
    u.uStars.value = L('stars'); u.uAur.value = L('aur');
    u.uSunDir.value.set(-0.32, L('sunY'), -1).normalize(); // 画面里的太阳/月亮
    this.night = L('night'); uniforms.uNight.value = this.night; uniforms.uLit.value = 0.3 + this.night * 0.42;
    this.sun.color.copy(u.uSunC.value); this.sun.intensity = L('si');
    this.sun.position.set(-34, 46 + L('sunY') * 40, 46); this.sun.target.position.set(0, 4, 0); // 主光从镜头侧后方来，保证建筑正面受光
    this.hemi.color.copy(u.uMid.value).lerp(u.uLitC.value, 0.5); this.hemi.groundColor.copy(u.uShade.value).lerp(u.uHor.value, 0.35); this.hemi.intensity = L('hemi');
    for (const m of this.puffs) { m.position.x += m.userData.v * dt; if (m.position.x > 70) m.position.x = -70; m.material.color.lerpColors(u.uLitC.value, u.uShade.value, m.userData.shade); }
    if (Math.abs(p - this.envAt) > 0.08) this.#env(p);
  }

  #env(p) { // 天色变化时才更新反射
    this.envAt = p;
    const s = new THREE.Scene(), d = this.dome.clone(); s.add(d);
    const rt = this.pmrem.fromScene(s, 0, 0.1, 1000);
    this.envRT?.dispose(); this.envRT = rt; this.scene.environment = rt.texture; this.scene.environmentIntensity = 0.55;
  }
}
