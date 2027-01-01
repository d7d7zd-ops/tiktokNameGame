import * as THREE from 'three';

// 面片类型：同一个材质画完整个世界，靠 aKind 区分表现
export const K = { color: 0, window: 1, clan: 2, neon: 3, lamp: 4, tint: 5, gold: 6, glow: 7, sign: 8,
  brick: 9, concrete: 10, tile: 11, thatch: 12, wood: 13, rock: 14, grass: 15, leaf: 16, glass: 17, metal: 18, paving: 19, plaster: 20, facade: 21, stone: 22, clanTile: 23 };

export const uniforms = { uNight: { value: 0 }, uLit: { value: 0.4 }, uTime: { value: 0 } };

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const toy = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
// 写实材质全部在着色器里程序化生成：砖缝、瓦片、混凝土水渍、岩层，以及带室内纵深的玻璃
toy.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, uniforms);
  const io = `flat varying float vKind; flat varying float vCell; flat varying vec3 vClan; flat varying vec2 vFx;
      varying vec3 vObj; flat varying vec3 vNo; varying vec2 vPuv; flat varying vec2 vPwh; varying vec3 vWp; flat varying vec3 vTw; flat varying vec3 vBw; flat varying vec3 vNw;`;
  s.vertexShader = s.vertexShader
    .replace('#include <common>', `#include <common>
      attribute float aKind; attribute float aCell; attribute vec4 aPane; attribute vec3 iClan; attribute vec2 iFx; ${io}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vKind = aKind; vCell = aCell; vClan = iClan; vFx = iFx; vObj = position; vNo = normal; vPuv = aPane.xy; vPwh = aPane.zw;
      mat3 kM = mat3(modelMatrix) * mat3(instanceMatrix); vec3 tl = abs(normal.y) > .95 ? vec3(1., 0., 0.) : normalize(cross(vec3(0., 1., 0.), normal));
      vTw = normalize(kM * tl); vBw = normalize(kM * cross(normal, tl)); vNw = normalize(kM * normal); vWp = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;`);
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>
      uniform float uNight, uLit, uTime; ${io}
      float h1(float x){ return fract(sin(x * 91.345) * 47453.5453); }
      float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
      float fb(vec2 p){ return vn(p) * .5 + vn(p * 2.03 + 3.1) * .27 + vn(p * 4.1 + 7.7) * .15 + vn(p * 8.3) * .08; }
      // 抗锯齿的分格线：x 为格坐标，w 为线宽（格的比例），远处自动淡化成平均值避免摩尔纹
      float seam(float x, float w){ float f = fwidth(x), d = abs(fract(x - .5) - .5); return mix(1. - smoothstep(w, w + f, d), w * 2., smoothstep(.25, .7, f)); }
      vec3 kEmit = vec3(0.); float kRough = .85, kMetal = 0., kBump = 0.; vec2 kTilt = vec2(0.);
      // 室内映射：视线射进房间盒子，算出地板/天花板/墙，近看有真实纵深
      vec3 room(vec2 uv, vec2 size, float id, float lit){
        vec3 V = normalize(vWp - cameraPosition), d = vec3(dot(V, vTw), dot(V, vBw), max(.05, -dot(V, vNw))); vec3 o = vec3(uv * size, 0.); float D = .55 + .35 * h1(id + 2.);
        float tx = (d.x > 0. ? size.x - o.x : -o.x) / (abs(d.x) < 1e-4 ? 1e-4 : d.x), ty = (d.y > 0. ? size.y - o.y : -o.y) / (abs(d.y) < 1e-4 ? 1e-4 : d.y), tz = D / d.z, t = min(tx, min(ty, tz)); vec3 h = o + d * t;
        vec3 wall = mix(vec3(.72, .66, .58), vec3(.55, .6, .66), h1(id + 5.)), c = wall;
        if (t == ty) c = d.y > 0. ? vec3(.85) + 2.2 * step(.38, fract(h.z * 5.)) * step(abs(h.x / size.x - .5), .32) : vec3(.3, .24, .2);
        else if (t == tz) { c = wall * .9; c *= 1. - .6 * step(h.y, size.y * (.3 + .25 * h1(floor(h.x * 9.) + id))) ; } else c = wall * .7;
        c *= mix(1., .45, h.z / D); vec3 lamp = mix(vec3(1., .74, .44), vec3(.95, .96, 1.), step(.55, h1(id + 9.)));
        return lit > .5 ? c * lamp * (.25 + 1.9 * uNight) * (.5 + .8 * h1(id + 4.)) : c * .07 * (1.15 - uNight);
      }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      int kind = int(vKind + 0.5); float cs = floor(vCell * 997. + .5) * .37 + vFx.x * 13.7;
      vec3 tl = abs(vNo.y) > .95 ? vec3(1., 0., 0.) : normalize(cross(vec3(0., 1., 0.), vNo)); vec2 q = vec2(dot(vObj, tl), dot(vObj, cross(vNo, tl)));
      float far = smoothstep(.02, .16, fwidth(q.x) + fwidth(q.y)); vec3 base = diffuseColor.rgb; float grime = fb(q * 1.7 + cs);
      float show = uNight * (.1 + .9 * pow(.5 + .5 * sin(vWp.y * .42 - uTime * .9 + vClan.r * 20.), 5.)); // 夜间自下而上的家族色灯光秀
      if (kind == 1 || kind == 17) {
        bool wall = kind == 17; float rooms = wall ? max(1., floor(vPwh.x / .5 + .5)) : 1., rx = vPuv.x * rooms, id = cs + floor(rx) * 1.37, lit = step(h1(id), uLit * (wall ? .85 : 1.));
        vec3 in_ = room(vec2(fract(rx), vPuv.y), vec2(vPwh.x / rooms, vPwh.y), id, lit);
        float bl = h1(id + 11.), blind = step(.72, bl) * step(1. - (bl - .6) * 1.5, vPuv.y); in_ = mix(in_, vec3(.75, .7, .62) * (lit > .5 ? .2 + .8 * uNight : .03) * (.85 + .15 * sin(vPuv.y * vPwh.y * 260.)), blind);
        bool own = base.r + base.g + base.b < 2.9; float pal = h1(dot(vClan, vec3(3.1, 7.7, 5.3))); vec3 tint = pal < .3 ? vec3(.14, .27, .42) : pal < .55 ? vec3(.13, .3, .31) : pal < .78 ? vec3(.24, .28, .34) : vec3(.32, .23, .15); tint = own ? base : mix(tint, vClan, .1);
        float cols = wall ? max(1., floor(vPwh.x / .17 + .5)) : vPwh.x > .5 ? 3. : 2.; float m = max(seam(vPuv.x * cols, wall ? .045 : .05), wall ? seam(vPuv.y, .03) : max(seam(vPuv.x, .05), seam(vPuv.y, .05)));
        if (!wall) m = max(m, seam((vPuv.y - .7) , .03)); float pid = floor(vPuv.x * cols) + cs; kTilt = (vec2(h1(pid), h1(pid + 3.)) - .5) * .035;
        vec3 VV = normalize(cameraPosition - vWp); float fr = .2 + .8 * pow(1. - max(dot(VV, vNw), 0.), 4.);
        base = mix(tint, wall ? vec3(.2, .215, .235) : vec3(.5), m); kRough = mix(.11, .42, m); kMetal = mix(.92, .8, m); kEmit = in_ * (1. - m) * (1. - fr) * (wall ? .95 : 1.1); kEmit += vClan * show * m * .9;
      } else if (kind == 2) { base = vClan * (.8 + .25 * grime); kRough = .55; }
      else if (kind == 3) { base = vec3(.06); kEmit = vClan * (.25 + 1.5 * uNight); kRough = .4; }
      else if (kind == 4) { base = vec3(.8); kEmit = vec3(1., .72, .4) * (.12 + 1.5 * uNight); }
      else if (kind == 5) base = mix(base, vClan, .4);
      else if (kind == 6) { base = vec3(.86, .6, .28); kRough = .26 + .2 * grime; kMetal = .95; kEmit = vec3(.42, .24, .06) * (.45 + .4 * uNight); }
      else if (kind == 7) kEmit = base * 1.5;
      else if (kind == 8) kEmit = base * (.35 + .45 * uNight);
      else if (kind == 9) { float row = floor(q.y / .05), x = q.x / .12 + mod(row, 2.) * .5, g = max(seam(x, .05), seam(q.y / .05, .1)); float v = mix(h2(vec2(floor(x), row)), .5, far); base *= .68 + .5 * v; base = mix(base, vec3(.62, .58, .53), g * .75) * (.8 + .35 * grime); kBump = -g * .006; kRough = .92; }
      else if (kind == 10) { float g = max(seam(q.x / .72, .008), seam(q.y / .5, .01)); base *= .8 + .36 * grime; base *= 1. - .18 * fb(vec2(q.x * 9., q.y * .7) + cs) ; base *= 1. - .4 * g; kBump = grime * .004 - g * .004; kRough = .88; }
      else if (kind == 11) { float row = floor(q.y / .11), x = q.x / .13, f = fract(x); float v = mix(h2(vec2(floor(x), row)), .5, far), edge = fract(q.y / .11); base *= .62 + .55 * v; base *= mix(mix(.5, 1.1, smoothstep(0., .3, edge)), .9, far); kBump = (sin(f * 3.1416) * .022 + (1. - edge) * .014) * (1. - far); kRough = .7; }
      else if (kind == 12) { float st = fb(vec2(q.x * 42., q.y * 3.)); base *= .45 + .95 * st; base *= .85 + .3 * smoothstep(.1, .5, fract(q.y * 2.4)); kBump = st * .03; kRough = 1.; }
      else if (kind == 13) { float pl = q.x / .14, v = h1(floor(pl) + cs); base *= (.65 + .45 * v) * (.72 + .5 * fb(vec2(q.x * 30. + v * 9., q.y * 2.5))) * (1. - .6 * seam(pl, .04)); kRough = .82; }
      else if (kind == 14) { float a = atan(vObj.z, vObj.x) * 3.; float n = fb(vec2(a * 1.6, vObj.y * 1.1)), f = fb(vec2(a * 7., vObj.y * 5.) + 4.), str = fb(vec2(a * .6, vObj.y * 5.5 + n * 2.)); base *= .42 + .75 * mix(n, str, .55); base = mix(base, vec3(.24, .29, .16), smoothstep(-1.3, -.1, vObj.y + n * .9 - .5) * .75); base *= .7 + .6 * f; kBump = (n * .16 + f * .07) ; kRough = .95; }
      else if (kind == 15) { float n = fb(vObj.xz * 1.3), f = fb(vObj.xz * 14.); base = mix(vec3(.13, .22, .06), vec3(.3, .36, .13), n) * (.55 + .9 * f); kBump = f * .03; kRough = 1.; }
      else if (kind == 16) { vec3 o = vObj * 13.; float f = fb(o.xy + o.z * .7), g = fb(o.zy * 1.1 + 5.); base *= .28 + 1.35 * f * g * 1.9; kBump = f * .05; kRough = .95; }
      else if (kind == 18) { base *= .85 + .25 * vn(vec2(q.x * 60., q.y * 1.5)); kMetal = .85; kRough = .34 + .14 * grime; }
      else if (kind == 19) { float g = max(seam(vObj.x / .26, .025), seam(vObj.z / .26, .025)); base *= (.74 + .3 * mix(h2(floor(vObj.xz / .26)), .5, far)) * (.8 + .35 * grime) * (1. - .45 * g); kRough = .8; }
      else if (kind == 20) { base *= .78 + .34 * grime; base *= 1. - .2 * smoothstep(.35, 0., vObj.y) * grime; kBump = vn(q * 30.) * .003; kRough = .93; }
      else if (kind == 21) { float g = max(seam(q.x / .3, .02), seam(vPuv.y, .03)); base = mix(vClan * (.62 + .25 * grime), vec3(.06), g); kMetal = .35; kRough = .38; kEmit = vClan * (.28 * uNight + show * .9) * (1. - g); }
      else if (kind == 22) { base *= .8 + .3 * grime; base *= 1. - .3 * seam(q.y / .25, .02); kRough = .88; kEmit = mix(vec3(1., .66, .34), vClan, .25) * (.05 * uNight + show * .3); }
      else if (kind == 23) { float x = q.x / .11, f = fract(x), e = fract(q.y / .1); base = vClan * .55 * (.7 + .4 * mix(h2(vec2(floor(x), floor(q.y / .1))), .5, far)) * mix(mix(.55, 1.1, smoothstep(0., .3, e)), .9, far); kBump = (sin(f * 3.1416) * .02 + (1. - e) * .01) * (1. - far); kRough = .45; kEmit = vClan * (.1 * uNight + show * .35); }
      diffuseColor.rgb = base;`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kRough;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMetal;')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 g = sign(det) * (dFdx(kBump) * r1 + dFdy(kBump) * r2); normal = normalize(abs(det) * normal - g * (1. - far));
        normal = normalize(normal + (viewMatrix * vec4(vTw * kTilt.x + vBw * kTilt.y, 0.)).xyz); }`)
    .replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, vec3(2.6)); // 压住玻璃高光，避免泛光炸成白斑\n#include <opaque_fragment>')
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += kEmit + mix(vClan, vec3(1.0), 0.45) * vFx.y * 0.55;`);
};

const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

// 把许多小零件合并成一个几何体
export class Kit {
  constructor(seed = 1) { this.pos = []; this.nor = []; this.col = []; this.kind = []; this.cell = []; this.pane = []; this.r = rng(seed); }
  add(geo, m, color = '#fff', kind = K.color, pw = 1, ph = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (m) g.applyMatrix4(m);
    g.computeVertexNormals();
    _c.set(color);
    const cell = this.r(), p = g.attributes.position.array, n = g.attributes.normal.array, uv = g.attributes.uv?.array;
    for (let i = 0; i < p.length; i += 3) {
      this.pos.push(p[i], p[i + 1], p[i + 2]); this.nor.push(n[i], n[i + 1], n[i + 2]);
      this.col.push(_c.r, _c.g, _c.b); this.kind.push(kind); this.cell.push(cell);
      this.pane.push(uv ? uv[(i / 3) * 2] : 0, uv ? uv[(i / 3) * 2 + 1] : 0, pw, ph);
    }
    g.dispose();
    return this;
  }
  box(w, h, d, x, y, z, color, kind, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d), mat4(x, y + h / 2, z, 0, ry), color, kind, w, h); }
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
    g.setAttribute('aKind', f(this.kind, 1)); g.setAttribute('aCell', f(this.cell, 1)); g.setAttribute('aPane', f(this.pane, 4));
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
