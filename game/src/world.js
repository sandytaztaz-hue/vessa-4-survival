// Vessa-4 — world generation: a seeded moon plain under a giant pale
// moon, with glowing resource nodes, craters, rocks, ridges and a flat
// base site. Deterministic per seed so every staged screenshot renders
// the same plain.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeWorld(seed) {
  const rnd = mulberry32(seed);
  const nodes = [];
  for (let i = 0; i < 22; i++) {
    const x = 40 + rnd() * 1200;
    const y = 330 + rnd() * 300;
    if (Math.hypot(x - 640, y - 470) < 150) continue;
    nodes.push({ x, y, s: 0.7 + rnd() * 0.8, kind: rnd() < 0.6 ? 'glow' : 'crystal', amount: 3 });
  }
  const rocks = [];
  for (let i = 0; i < 16; i++) rocks.push({ x: 50 + rnd() * 1180, y: 330 + rnd() * 300, r: 7 + rnd() * 18 });
  const craters = [];
  for (let i = 0; i < 6; i++) craters.push({ x: 100 + rnd() * 1080, y: 360 + rnd() * 260, r: 26 + rnd() * 34 });
  const ridges = [];
  for (let i = 0; i < 8; i++) ridges.push({ x: rnd() * 1280, y: 285 + rnd() * 30, w: 90 + rnd() * 160, h: 22 + rnd() * 30 });
  return {
    seed, nodes, rocks, craters, ridges,
    moon: { x: 640, y: 170, r: 132 },
    base: { x: 640, y: 470 },
  };
}

export function phaseFor(hour) {
  if (hour >= 5 && hour < 10) return { name: 'DAWN', sky: 'dawn', light: 0.55 };
  if (hour >= 10 && hour < 16) return { name: 'DAY', sky: 'day', light: 1.0 };
  if (hour >= 16 && hour < 19) return { name: 'DUSK', sky: 'dusk', light: 0.62 };
  if (hour >= 19 && hour < 22) return { name: 'NIGHTFALL', sky: 'night', light: 0.3 };
  return { name: 'NIGHT', sky: 'night', light: 0.16 };
}

export function clockLabel(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
