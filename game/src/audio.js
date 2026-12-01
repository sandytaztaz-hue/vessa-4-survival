// audio.js — small synthesized sound effects for Vessa-4, WebAudio only, no audio files.
// Every effect is a short oscillator blip so the game ships zero sound assets.
export const sfx = {
  ctx: null,
  muted: false,
  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch (e) { this.ctx = null; }
  },
  tone(freq, dur, type, vol, slideTo) {
    if (this.muted || !this.ctx) return;
    try {
      const t0 = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(vol || 0.12, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(this.ctx.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    } catch (e) { /* headless or locked audio: stay silent */ }
  },
  pickup() { this.ensure(); this.tone(880, 0.09, 'sine', 0.10, 1320); },
  hit() { this.ensure(); this.tone(220, 0.12, 'square', 0.08, 110); },
  build() { this.ensure(); this.tone(330, 0.14, 'triangle', 0.12, 660); this.tone(495, 0.18, 'triangle', 0.08, 990); },
  alarm() { this.ensure(); this.tone(520, 0.16, 'sawtooth', 0.07, 380); this.tone(380, 0.16, 'sawtooth', 0.06, 520); },
  craft() { this.ensure(); this.tone(660, 0.1, 'sine', 0.09, 990); this.tone(990, 0.12, 'sine', 0.07, 1320); },
  storm() { this.ensure(); this.tone(90, 0.5, 'sawtooth', 0.05, 55); },
};

// A quiet ambient drone loop: two detuned low oscillators through a slow gain swell.
// Started once on first user gesture; kept very quiet so it never fights the bleeps.
export const ambience = {
  nodes: null,
  start() {
    if (this.nodes || sfx.muted) return;
    try {
      sfx.ensure();
      if (!sfx.ctx) return;
      const g = sfx.ctx.createGain();
      g.gain.value = 0.018;
      const o1 = sfx.ctx.createOscillator();
      const o2 = sfx.ctx.createOscillator();
      o1.type = 'sine'; o1.frequency.value = 55;
      o2.type = 'sine'; o2.frequency.value = 55.7;
      o1.connect(g); o2.connect(g); g.connect(sfx.ctx.destination);
      o1.start(); o2.start();
      this.nodes = { o1, o2, g };
    } catch (e) { this.nodes = null; }
  },
  stop() {
    if (!this.nodes) return;
    try { this.nodes.o1.stop(); this.nodes.o2.stop(); } catch (e) {}
    this.nodes = null;
  },
};
