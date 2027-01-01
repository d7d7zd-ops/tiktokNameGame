import * as THREE from 'three';
import { uniforms } from './kit.js';

// 楼顶发光字：把文字画成贴图，再沿厚度叠出金属字壳，正面亮灯。任何文字都能立起来
export function buildSign(parent, text, color) {
  const cjk = /[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text), px = 150, font = `900 ${px}px ${cjk ? '' : '"Lilita One", '}"PingFang SC", "Microsoft YaHei", "Noto Sans SC", "WenQuanYi Zen Hei", sans-serif`;
  const probe = document.createElement('canvas').getContext('2d'); probe.font = font; const W = Math.ceil(probe.measureText(text).width) + 44, H = Math.round(px * 1.28);
  const draw = (edge) => { const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = cv.getContext('2d'); x.font = font; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillStyle = x.strokeStyle = '#fff'; x.lineJoin = 'round'; if (edge) { x.lineWidth = 20; x.strokeText(text, W / 2, H / 2); } else if (cjk) { x.lineWidth = 4; x.strokeText(text, W / 2, H / 2); } x.fillText(text, W / 2, H / 2); const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; return t; };
  const s = Math.min((cjk ? 2.9 : 2.2) / H, 6.6 / W), w = W * s, h = H * s, geo = new THREE.PlaneGeometry(w, h), shellMap = draw(true), faceMap = draw(false), group = new THREE.Group(), L = 9, D = 0.34;
  const shell = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ alphaMap: shellMap, alphaTest: 0.5, side: THREE.DoubleSide, color: color.clone().multiplyScalar(0.5), emissive: color, emissiveIntensity: 0.32, metalness: 0.4, roughness: 0.4 }), L), m = new THREE.Matrix4();
  for (let i = 0; i < L; i++) shell.setMatrixAt(i, m.makeTranslation(0, 0, -D * (1 - i / (L - 1)))); shell.frustumCulled = false;
  const face = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { map: { value: faceMap }, c: { value: color }, uNight: uniforms.uNight }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 v; uniform sampler2D map; uniform vec3 c; uniform float uNight; void main(){ float a = texture2D(map, v).a; if (a < .04) discard; gl_FragColor = vec4(mix(vec3(1., .97, .9), c, .06) * (.92 + .3 * uNight), a); }' })); face.position.z = 0.02;
  // 支撑横梁
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: '#70757d', metalness: 0.8, roughness: 0.4 })), bar2 = bar.clone(); bar.scale.x = bar2.scale.x = w * 0.9; bar.position.set(0, h * 0.2, -D - 0.04); bar2.position.set(0, -h * 0.2, -D - 0.04);
  // 字体贴图的颜色在 alpha 通道；alphaMap 读绿色通道，因此底色必须是黑
  const cv = shellMap.image, x = cv.getContext('2d'); x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); shellMap.needsUpdate = true;
  group.add(shell, face, bar, bar2); parent.add(group);
  group.userData = { half: h / 2, width: w, dispose: () => { parent.remove(group); geo.dispose(); bar.geometry.dispose(); for (const o of [shell, face, bar]) o.material.dispose(); shell.dispose(); shellMap.dispose(); faceMap.dispose(); } };
  return group;
}
