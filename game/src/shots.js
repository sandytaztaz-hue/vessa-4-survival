// Shot staging: ?shot=1..4 freezes the game into one of the four scenes the
// screenshots are taken from. The scene is fully deterministic — same seed,
// same time — so a re-render is pixel-identical.

import { SHOTS, NODES } from './world.js';

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const n = Number(params.get('shot'));
  if (n >= 1 && n <= 4) return n;
  return null;
}

// Normalise a staged scene into the view the renderers take.
export function viewForShot(n) {
  const s = SHOTS[n];
  return {
    key: s.key,
    seedOffset: n * 101,
    phase: s.phase,
    phaseLabel: s.phaseLabel,
    weather: s.weather,
    timer: s.timer,
    hostiles: s.hostiles,
    kills: s.kills,
    built: s.built,
    fabState: s.fabState,
    // Shots 1, 3 and 4 show the open fabricator with all five recipes; shot 2
    // (the night boss frame) keeps the left side clear for the hunt.
    fabOpen: n !== 2,
    stats: s.stats,
    stock: s.stock,
    tool: s.tool,
    hero: s.hero,
    harvestNode: s.harvestNode,
    nodes: NODES.map((node) => ({ ...node, alive: true })),
    stalkers: s.stalkers,
    boss: s.boss,
    floats: s.floats,
    labels: s.labels || [],
    lightning: s.lightning || null,
    comms: s.comms,
    titleBlock: s.titleBlock,
    radar: s.radar,
    turretFiring: n === 2 || n === 3,
    showFab: s.built >= 6,
    message: null,
  };
}
