// Deterministic seeded random numbers (mulberry32). Every speck of dust, every
// stone and every crater is placed by a seed, so a staged scene renders the
// same pixels on every run and in every browser.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// A stable per-scene seed so the four staged shots never drift.
export function seedFor(scene) {
  let h = 2166136261;
  for (let i = 0; i < scene.length; i++) {
    h ^= scene.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
