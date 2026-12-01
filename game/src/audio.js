// Vessa-4 — synthesized sound: suit hum, cutter buzz, lance shots,
// stalker howls and crafting clicks. WebAudio only, no audio files,
// created on the first user gesture so browsers allow it.

export function makeAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.08, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + dur);
  }

  function noise(dur, gain, lowpass) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const f = ac.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = lowpass || 1200;
    const g = ac.createGain();
    g.gain.value = gain || 0.1;
    src.connect(f).connect(g).connect(ac.destination);
    src.start();
  }

  return {
    ensure,
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    cut() { noise(0.1, 0.12, 2400); tone(900, 0.1, 'sawtooth', 0.04, 500); },
    lance() { tone(1200, 0.18, 'square', 0.06, 300); },
    howl() { tone(380, 1.1, 'sawtooth', 0.04, 600); },
    craft() { noise(0.06, 0.12, 2000); tone(880, 0.1, 'square', 0.04); },
    eat() { tone(300, 0.1, 'sine', 0.09, 420); },
    hurt() { tone(180, 0.25, 'sawtooth', 0.1, 90); },
    dawn() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.07), i * 140)); },
  };
}
