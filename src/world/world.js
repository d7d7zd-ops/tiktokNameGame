import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { uniforms, damp } from './kit.js';
import { Sky } from './sky.js';
import { Particles } from './particles.js';
import { City } from './city.js';
import { Spectacle } from './spectacle.js';
import { Director } from './director.js';

export class World {
  constructor(canvas, hooks) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.92; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(38, 9 / 16, 1, 900);
    this.sky = new Sky(this.scene, r);
    this.fx = { spark: new Particles(this.scene, 5000, true), dust: new Particles(this.scene, 2500, false) };
    this.city = new City(this.scene, this.fx);
    this.director = new Director(this.camera, this.city);
    this.show = new Spectacle(this.scene, this.city, this.fx, { ...hooks, shake: (a) => this.director.shake(a) });
    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.45, 1.15); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
    this.t = 0; this.sunP = 0; this.ratio = Math.min(2, window.devicePixelRatio || 1); this.frames = 0; this.acc = 0; this.slow = 0;
  }
  resize(w, h) {
    this.w = w; this.h = h; this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.composer.setPixelRatio(this.ratio); this.composer.setSize(w, h);
    const s = (h * this.ratio) / (2 * Math.tan((this.camera.fov * Math.PI) / 360)); this.fx.spark.uScale.value = this.fx.dust.uScale.value = s;
  }
  // 帧率持续偏低时逐级降分辨率，保住流畅度
  #adapt(raw) {
    this.acc += raw; this.frames++;
    if (this.acc < 2) return;
    const fps = this.frames / this.acc; this.acc = this.frames = 0; this.fps = fps;
    this.slow = fps < 42 ? this.slow + 1 : 0;
    if (this.slow >= 2 && this.ratio > 0.7) { this.ratio = Math.max(0.7, this.ratio * 0.8); this.slow = 0; this.resize(this.w, this.h); }
  }
  // 观众弹幕的“出手点”：画面底部、镜头前方
  launch() { const v = new THREE.Vector3((Math.random() - 0.5) * 1.3, -1.08, 0.5).unproject(this.camera).sub(this.camera.position).normalize(); return v.multiplyScalar(24).add(this.camera.position); }
  project(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.camera); return { x: (v.x * 0.5 + 0.5) * this.w, y: (-v.y * 0.5 + 0.5) * this.h, ok: v.z < 1 }; }

  update(dt, raw, { progress, live, gameTime, ranking }) {
    this.t += dt; uniforms.uTime.value = this.t; this.sunP = progress < this.sunP - 0.02 ? damp(this.sunP, progress, 0.8, dt) : progress;
    this.sky.update(this.sunP, dt); this.city.night = this.sky.night; this.bloom.strength = 0.12 + this.sky.night * 0.2;
    this.city.arrange(ranking, dt); this.city.update(dt, this.t, this.camera, live); this.show.update(dt, gameTime); this.city.flush();
    this.fx.spark.update(dt); this.fx.dust.update(dt); this.director.update(dt);
    this.composer.render(dt); this.#adapt(raw);
  }
}
