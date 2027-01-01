// 全部用 WebAudio 合成，无音频素材依赖
export class Sound {
  constructor() { this.on = true; this.last = {}; this.beat = 0; this.tension = 0; }
  start() {
    if (this.ctx) return void this.ctx.resume();
    try { this.ctx = new AudioContext(); } catch { return; }
    const c = this.ctx; this.out = c.createGain(); this.out.gain.value = this.on ? 0.5 : 0; const k = c.createDynamicsCompressor(); this.out.connect(k).connect(c.destination);
    this.music = c.createGain(); this.music.gain.value = 0.3; this.music.connect(this.out);
    const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noiseBuf = b;
    this.next = c.currentTime + 0.1; this.timer = setInterval(() => this.#schedule(), 90);
  }
  toggle(v) { this.on = v; if (this.ctx) this.out.gain.setTargetAtTime(v ? 0.5 : 0, this.ctx.currentTime, 0.05); }
  #tone(f, t, d, { type = 'triangle', v = 0.2, to, dest = this.out } = {}) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(dest); o.start(t); o.stop(t + d + 0.02); }
  #noise(t, d, f, v, type = 'lowpass', to) { const s = this.ctx.createBufferSource(), q = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = this.noiseBuf; q.type = type; q.frequency.setValueAtTime(f, t); if (to) q.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(q).connect(g).connect(this.out); s.start(t, Math.random() * 0.4, d); }
  // 五声音阶循环，冲刺阶段加速并叠鼓
  #schedule() {
    const c = this.ctx; if (c.state !== 'running') return; if (this.next < c.currentTime) this.next = c.currentTime + 0.05;
    const roots = [0, -3, -5, -7], pent = [0, 2, 4, 7, 9, 12, 14, 16], hz = (n) => 261.63 * 2 ** (n / 12);
    while (this.next < c.currentTime + 0.25) {
      const b = this.beat++, step = 60 / (96 + this.tension * 44) / 2, r = roots[(b >> 4) % 4], dest = this.music;
      if ((b * 5) % 8 < 5) this.#tone(hz(r + pent[(b * 3 + (b >> 3)) % 8]), this.next, 0.45, { v: 0.16, dest });
      if (b % 8 === 0) { this.#tone(hz(r - 24), this.next, 1.3, { type: 'sine', v: 0.45, dest }); for (const n of [0, 4, 7]) this.#tone(hz(r + n - 12), this.next, 2.2, { type: 'sine', v: 0.09, dest }); }
      if (this.tension > 0.3 && b % 2 === 0) this.#tone(150, this.next, 0.16, { type: 'sine', to: 42, v: 0.5 * this.tension, dest });
      this.next += step;
    }
  }
  play(name, a = 0) {
    if (!this.ctx || !this.on || this.ctx.state !== 'running') return; const t = this.ctx.currentTime, gap = { brick: 0.06, firework: 0.09, over: 0.5 }[name] ?? 0.05; if (t - (this.last[name] ?? -9) < gap) return; this.last[name] = t;
    const arp = (ns, d, o) => ns.forEach((n, i) => this.#tone(440 * 2 ** (n / 12), t + i * d, 0.4, { v: 0.16, ...o }));
    switch (name) {
      case 'brick': this.#tone(320 + Math.random() * 260, t, 0.09, { type: 'square', v: 0.035, to: 190 }); break;
      case 'join': arp([7, 12], 0.07, { v: 0.1 }); break;
      case 'gift': arp([0, 4, 7, 12, 16], 0.055); break;
      case 'level': arp([0, 4, 7, 12, 16, 19, 24], 0.06, { type: 'sawtooth', v: 0.07 }); this.#noise(t, 0.9, 400, 0.14, 'bandpass', 5000); break;
      case 'over': arp([12, 19], 0.08, { v: 0.1 }); break;
      case 'throne': for (const [n, d] of [[0, 0], [0, 0.14], [0, 0.28], [7, 0.42], [12, 0.75]]) for (const h of [-12, 0, 4]) this.#tone(440 * 2 ** ((n + h - 5) / 12), t + d, d > 0.4 ? 0.8 : 0.16, { type: 'sawtooth', v: 0.07 }); break;
      case 'punch': this.#tone(190, t, 0.45, { type: 'sine', to: 32, v: 0.9 }); this.#noise(t, 0.5, 2600, 0.5, 'lowpass', 180); break;
      case 'block': arp([24, 31], 0.03, { v: 0.2 }); this.#noise(t, 0.3, 4000, 0.16, 'highpass'); break;
      case 'firework': this.#noise(t, 0.7, 1800, 0.16, 'lowpass', 200); break;
      case 'whale': this.#tone(170, t, 1.8, { type: 'sine', to: 420, v: 0.35 }); this.#tone(390, t + 1.5, 2, { type: 'sine', to: 140, v: 0.3 }); break;
      case 'dragon': this.#noise(t, 2.2, 160, 0.7, 'lowpass', 1400); this.#tone(70, t, 2.2, { type: 'sawtooth', to: 130, v: 0.22 }); break;
      case 'alarm': arp([12, 7, 12, 7], 0.15, { type: 'square', v: 0.07 }); break;
      case 'tick': this.#tone(900 + a * 300, t, 0.08, { type: 'square', v: 0.07 }); break;
    }
  }
}
