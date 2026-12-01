// scenes.js — the four screenshot scenes. Each builds a complete, deterministic
// game state with fixed entity placements, drawn by the same renderer as live play.
// Label zones are fixed per scene so no label, damage number or HUD panel collides.

import { newGameState, addFloat, CREATURES } from './world.js';

// --- helpers ---------------------------------------------------------------
function creature(kind, x, y, opts) {
  const o = opts || {};
  return {
    kind, def: CREATURES[kind], x, y,
    angle: o.angle == null ? Math.PI : o.angle,
    state: o.state || 'CIRCLING', dist: o.dist || 14,
    hp: CREATURES[kind].hp, leap: !!o.leap, sideScale: o.sideScale || 1,
  };
}

// SHOT 1 — COVER: top-down dusk harvest. Camera high, looking straight down.
export function shot1() {
  const s = newGameState();
  s.mode = 'shot'; s.shot = 1; s.camera = 'top';
  s.phase = 'day'; s.phaseText = 'DAY 1 · DUSK HARVEST';
  s.weather = 'CLEAR SKY'; s.timer = '00:47';
  s.hostiles = 2; s.kills = 0; s.built = 4;
  s.t = 12.4;
  s.cam = { cx: 1180, cy: 900, scale: 0.75 };
  s.res = { rust: 14, plate: 6, glow: 9 };
  s.bars = { health: 88, hunger: 76, thermal: 78, energy: 82 };
  s.objectives = [
    { text: 'Gather rust', done: 5, need: 8 },
    { text: 'Build shelter', done: 1, need: 1 },
    { text: 'Survive the night', done: 0, need: 1 },
  ];
  s.comms = 'Dusk on Vessa-4 — cut Glow before the pack wakes.';
  s.fabOpen = false;
  s.selected = 0;
  // Ryn left of center, mid-swing at a glow cluster (drawn larger so the hero reads).
  s.hero = { x: 1150, y: 980, angle: -0.9, swing: 0.75, tool: 'cutter', moving: false, firing: false, big: true };
  // Base behind Ryn (screen up-left): shelter, wall, turret, beacon, crates, pad.
  s.structures = [
    { kind: 'shelter', x: 961, y: 721, hp: 100, label: 'BASE SHELTER' },
    { kind: 'wall', x: 1085, y: 800, hp: 60, label: 'PLATE WALL', rot: 0.5 },
    { kind: 'turret', x: 1120, y: 660, hp: 50, label: 'PULSE TURRET', aim: 0.9 },
    { kind: 'beacon', x: 900, y: 880, hp: 40, label: 'EMBER BEACON' },
    { kind: 'crates', x: 820, y: 660, hp: 30, label: 'STORAGE CRATES' },
    { kind: 'pad', x: 1330, y: 700, hp: 40, label: 'LANDING PAD V-4' },
  ];
  // Extra harvest nodes crowded into the visible frame.
  const extra = [
    ['glow', 1215, 900], ['glow', 1250, 1010], ['glow', 980, 1010], ['glow', 1420, 1000],
    ['rust', 1330, 900], ['rust', 1090, 1000], ['rust', 1500, 820], ['rust', 860, 830],
    ['plate', 1400, 830], ['plate', 1000, 930], ['plate', 1560, 960], ['plate', 900, 780],
    ['glow', 700, 1150], ['glow', 600, 900], ['rust', 650, 1250], ['rust', 750, 700],
    ['plate', 550, 1100], ['plate', 900, 1250], ['glow', 1650, 1150], ['rust', 1750, 900],
  ];
  extra.forEach(([kind, x, y], i) => s.nodes.push({ kind, x, y, amount: 3, hp: 3, bob: i * 1.1 }));
  // Extra stones and craters so no quarter of the frame is bare ground.
  for (let i = 0; i < 22; i++) {
    s.stones.push({ x: 350 + (i * 83) % 1650, y: 480 + (i * 61) % 850, r: 3 + (i % 5), shade: (i % 3) / 2 });
  }
  s.craters.push({ x: 600, y: 1200, r: 46 }, { x: 1700, y: 600, r: 34 });
  // Two stalkers at the frame edges.
  s.creatures = [
    creature('dustjaw', 1850, 1200, { angle: -2.8, state: 'CIRCLING', dist: 14 }),
    creature('mara', 1600, 700, { angle: 2.4, state: 'WATCHING', dist: 19 }),
  ];
  // The cut that just landed: +3 RUST rising from the glow cluster by Ryn's cutter.
  addFloat(s, 1240, 860, '+3 RUST', '#7be07b');
  return s;
}

// SHOT 2 — BOSS: low dramatic close-up, side profile. The colossus fills the
// right two-thirds; Ryn small in the left foreground firing the Coil Lance.
export function shot2() {
  const s = newGameState();
  s.mode = 'shot'; s.shot = 2; s.camera = 'side';
  s.phase = 'night'; s.phaseText = 'NIGHT 1 · RUSTMOON HUNT';
  s.weather = 'CLEAR SKY'; s.timer = '00:37';
  s.hostiles = 4; s.kills = 0; s.built = 6;
  s.t = 22.1;
  s.res = { rust: 14, plate: 6, glow: 9 };
  s.bars = { health: 88, hunger: 76, thermal: 78, energy: 82 };
  s.comms = 'Seismic spike! Rust Colossus is breaching the base perimeter!';
  s.fabOpen = false;
  s.selected = 1; // Coil Lance
  s.side = {
    palette: 'night',
    horizonY: 470,
    moon: { x: 880, y: 150, r: 130 },
    hero: { x: 185, y: 655, scale: 1.15, facing: 1, muzzle: true },
    bolt: { x1: 252, y1: 600, x2: 838, y2: 372 },
    colossus: { x: 930, y: 660, scale: 0.95, armDown: true },
    walls: [{ x: 834, y: 660, broken: true, scale: 1.8 }],
    embers: true,
  };
  s.boss = { name: 'RUST COLOSSUS', hp: 151, maxHp: 175, x: 930, y: 660 };
  // The lance bolt just hit the furnace core: -24 at the impact point.
  s.floats = [{ x: 838, y: 340, text: '-24', color: '#8ef2ff', t: 0.15, screen: true }];
  return s;
}

// SHOT 3 — STORM: wide side defense. Ion storm, base perimeter across the frame,
// three different stalkers breaching from three sides at once.
export function shot3() {
  const s = newGameState();
  s.mode = 'shot'; s.shot = 3; s.camera = 'side';
  s.phase = 'storm'; s.phaseText = 'NIGHT 1 · RUSTMOON HUNT';
  s.weather = 'ION STORM'; s.timer = '01:03';
  s.hostiles = 3; s.kills = 1; s.built = 8;
  s.t = 31.7;
  s.res = { rust: 11, plate: 5, glow: 7 };
  s.bars = { health: 92, hunger: 84, thermal: 56, energy: 70 };
  s.comms = 'Ion storm active — stay near Ember Beacons & Pulse Turrets!';
  s.fabOpen = true;
  s.selected = 2; // Aegis Field highlighted
  s.aegis = true;
  s.side = {
    palette: 'storm',
    horizonY: 440,
    moon: { x: 640, y: 130, r: 105 },
    lightning: [{ x: 300 }, { x: 1010 }],
    rain: true,
    shelter: { x: 640, y: 640 },
    turrets: [
      { x: 430, y: 640, aim: -2.6, boltTo: { x: 170, y: 600 } },
      { x: 850, y: 640, aim: -0.5, boltTo: { x: 1080, y: 540 } },
    ],
    traps: [
      { x: 330, y: 640, sparking: true },
      { x: 950, y: 640, sparking: true },
    ],
    beacons: [{ x: 545, y: 640 }, { x: 735, y: 640 }],
    walls: [{ x: 380, y: 640 }, { x: 900, y: 640 }],
    crates: [{ x: 590, y: 640 }],
    hero: { x: 600, y: 640, scale: 1.0, facing: 1, muzzle: false },
    aegis: { cx: 640, gy: 640, r: 190 },
    embers: true,
  };
  s.creatures = [
    creature('dustjaw', 150, 640, { angle: 0, state: 'DIGGING', dist: 9 }),
    creature('mara', 730, 640, { angle: 0, state: 'LEAPING', dist: 12, leap: true, sideScale: 1.5 }),
    creature('redpaw', 1150, 640, { angle: Math.PI, state: 'CHARGING', dist: 11, sideScale: 1.3 }),
  ];
  // Turret hit and trap trigger, placed clear of creature labels.
  s.floats = [
    { x: 1000, y: 500, text: '-19 TURRET', color: '#8ef2ff', t: 0.1, screen: true },
    { x: 330, y: 528, text: '-16 SHOCK TRAP', color: '#cfe9ff', t: 0.2, screen: true },
  ];
  return s;
}

// SHOT 4 — RESULTS: full-screen summary, no gameplay HUD.
export function shot4() {
  const s = newGameState();
  s.mode = 'shot'; s.shot = 4; s.camera = 'results';
  s.phase = 'results';
  s.t = 0;
  s.results = {
    scoreNight: 340,
    score: 340,
    drivenOff: 3,
    kills: 1,
    rust: 26, plate: 11, glow: 9,
    structures: 8, structuresBuilt: 8,
    baseIntegrity: 0.82,
    suitEnergy: 0.64,
    beaconGrid: '3 of 3 warm',
    nightScores: [120, 210, 340],
  };
  return s;
}

export function buildShot(n) {
  if (n === 1) return shot1();
  if (n === 2) return shot2();
  if (n === 3) return shot3();
  if (n === 4) return shot4();
  return shot1();
}
