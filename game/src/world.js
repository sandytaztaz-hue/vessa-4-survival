// world.js — the Vessa-4 world: terrain, resources, recipes, structures, creatures.
// Pure data + deterministic world building. No drawing here (see render.js).

// Deterministic RNG so every load of a scene looks the same.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const WORLD_W = 2600;
export const WORLD_H = 1700;

// The five fabricator recipes. Costs are in RUST / PLATE / GLOW.
export const RECIPES = [
  { id: 'gel',    name: 'Rust-Gel Ration',     cost: [2, 0, 1], effect: 'Heals +25 HP, feeds +42 Hunger', tag: 'SUIT' },
  { id: 'stew',   name: 'Thermal Rust-Stew',   cost: [1, 0, 3], effect: 'Restores +45 Warmth, +65 Hunger', tag: 'SUIT' },
  { id: 'patch',  name: 'Hull Patch + Fuel',   cost: [2, 2, 0], effect: 'Repairs base +40, refuels turrets', tag: 'SUIT' },
  { id: 'wall',   name: 'Plate Wall x2',       cost: [0, 3, 0], effect: 'Blocks and fortifies the base', tag: 'SUIT' },
  { id: 'beacon', name: 'Ember Beacon',        cost: [2, 0, 2], effect: 'Warmth that slows stalkers', tag: 'SUIT' },
];

// Hotbar: 8 slots. kind 'tool' | 'build' | 'item'.
export const HOTBAR = [
  { id: 'cutter', name: 'Rust Cutter', kind: 'tool',  desc: 'Harvests rust, plate and glow; cuts nearby stalkers.' },
  { id: 'lance',  name: 'Coil Lance',  kind: 'tool',  desc: 'Fires plasma bolts. Costs 7 suit energy a shot.' },
  { id: 'aegis',  name: 'Aegis Field', kind: 'tool',  desc: 'Projects a dome shield absorbing 80% damage.' },
  { id: 'gel',    name: 'Rust-Gel',    kind: 'item',  desc: 'Eat to heal +25 HP and +42 Hunger.' },
  { id: 'wall',   name: 'Plate Wall',  kind: 'build', cost: [0, 3, 0], desc: 'Build a plate wall at the cursor. 3 PLATE.' },
  { id: 'beacon', name: 'Ember Beacon', kind: 'build', cost: [2, 0, 2], desc: 'Build a beacon at the cursor. 2 RUST + 2 GLOW.' },
  { id: 'scrap',  name: 'Scrap',       kind: 'item',  desc: 'Salvaged scrap. Feed it to the fabricator.' },
  { id: 'cell',   name: 'Glow Cell',   kind: 'item',  desc: 'Stored spore light. Powers beacons.' },
];

// The four stalkers. Each has a distinct silhouette, gait and tell — never the same blob.
export const CREATURES = {
  dustjaw: {
    name: 'DUSTJAW', kind: 'dustjaw', hp: 40, speed: 62,
    color: '#b0703a', belly: '#8a5426', eye: '#ffe9a8',
    tell: 'burrower — wide tusked jaw, dust plume where it digs',
    states: ['CIRCLING', 'DIGGING', 'LUNGING'],
  },
  mara: {
    name: 'SILENT MARA', kind: 'mara', hp: 34, speed: 88,
    color: '#5a5f6e', belly: '#3a3e4c', eye: '#cfe8ff',
    tell: 'tall and slim, shadow-grey, long limbs, pale eyes, no dust',
    states: ['WATCHING', 'STALKING', 'LEAPING'],
  },
  redpaw: {
    name: 'REDPAW', kind: 'redpaw', hp: 30, speed: 118,
    color: '#4a2e28', belly: '#2e1a16', eye: '#ffb03a',
    tell: 'lean charger, dark fur, paws glowing red-hot when it runs',
    states: ['CHARGING', 'CIRCLING', 'SLASHING'],
  },
  ash: {
    name: 'ASH', kind: 'ash', hp: 46, speed: 48,
    color: '#8d8d88', belly: '#5f5f5c', eye: '#ffd27a',
    tell: 'ash-grey, hunched, puffs a grey ash cloud when it spits',
    states: ['SPITTING', 'SHAMBLING', 'PUFFING'],
  },
};

export const BOSS = {
  name: 'RUST COLOSSUS', hp: 175, maxHp: 175,
  tell: 'massive rusted machine-beast: riveted hull, furnace core, piston legs, one hydraulic arm',
};

// Build a fresh empty game state for live play.
export function newGameState() {
  const rng = mulberry32(20261130);
  const s = {
    mode: 'play',
    shot: 0,
    camera: 'top',
    t: 0,
    phase: 'day',           // day -> night -> storm -> results
    phaseT: 0,              // seconds inside the current phase
    weather: 'CLEAR SKY',
    timer: '00:00',
    hostiles: 0, kills: 0, built: 0,
    score: 0, scoreNight: 0,
    res: { rust: 5, plate: 4, glow: 2 },
    bars: { health: 88, hunger: 76, thermal: 78, energy: 82 },
    hero: { x: 1300, y: 850, angle: -Math.PI / 2, swing: 0, tool: 'cutter', moving: false, firing: false },
    selected: 0,
    fabOpen: false,
    aegis: false,
    paused: false,
    muted: false,
    toast: '',
    toastT: 0,
    floats: [],   // {x,y,text,color,t}
    bolts: [],    // {x1,y1,x2,y2,t}
    sparks: [],   // {x,y,vx,vy,t,color}
    nodes: [],
    structures: [],
    creatures: [],
    boss: null,
    objectives: [
      { text: 'Gather rust', done: 5, need: 8 },
      { text: 'Build shelter', done: 1, need: 1 },
      { text: 'Survive the night', done: 0, need: 1 },
    ],
    comms: 'Dusk on Vessa-4 — cut Glow before the pack wakes.',
    results: null,
    seed: 20261130,
  };
  scatterTerrain(s, rng);
  // Starting base, pre-built so the player has something to defend.
  s.structures.push(
    { kind: 'shelter', x: 1180, y: 760, hp: 100, label: 'BASE SHELTER' },
    { kind: 'wall', x: 1080, y: 830, hp: 60, label: 'PLATE WALL' },
    { kind: 'turret', x: 1290, y: 740, hp: 50, label: 'PULSE TURRET', cool: 0 },
    { kind: 'beacon', x: 1240, y: 900, hp: 40, label: 'EMBER BEACON' },
    { kind: 'crates', x: 1120, y: 700, hp: 30, label: 'STORAGE CRATES' },
    { kind: 'pad', x: 1420, y: 880, hp: 40, label: 'LANDING PAD V-4' },
  );
  s.built = 4;
  return s;
}

// Scatter nodes, rocks, craters, glow clusters and mesas across the world.
function scatterTerrain(s, rng) {
  s.craters = [];
  s.cracks = [];
  s.stones = [];
  s.mesas = [];
  for (let i = 0; i < 26; i++) {
    s.craters.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: 18 + rng() * 42 });
  }
  for (let i = 0; i < 18; i++) {
    const x = rng() * WORLD_W, y = rng() * WORLD_H, a = rng() * Math.PI * 2, len = 40 + rng() * 90;
    s.cracks.push({ x, y, x2: x + Math.cos(a) * len, y2: y + Math.sin(a) * len });
  }
  for (let i = 0; i < 90; i++) {
    s.stones.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: 2 + rng() * 7, shade: rng() });
  }
  for (let i = 0; i < 7; i++) {
    s.mesas.push({ x: rng() * WORLD_W, y: 60 + rng() * (WORLD_H - 120), w: 180 + rng() * 260, h: 60 + rng() * 90 });
  }
  // Harvest nodes: rust ore piles, plate shards, glow clusters.
  const nodeKinds = ['rust', 'rust', 'rust', 'plate', 'plate', 'glow', 'glow', 'glow'];
  for (let i = 0; i < 26; i++) {
    const kind = nodeKinds[i % nodeKinds.length];
    let x, y, ok = false, tries = 0;
    do {
      x = 200 + rng() * (WORLD_W - 400);
      y = 200 + rng() * (WORLD_H - 400);
      ok = Math.hypot(x - 1300, y - 850) > 260;
      tries++;
    } while (!ok && tries < 20);
    s.nodes.push({ kind, x, y, amount: kind === 'glow' ? 3 : 4, hp: 3, bob: rng() * Math.PI * 2 });
  }
}

export function addFloat(s, x, y, text, color) {
  s.floats.push({ x, y, text, color: color || '#ffd76a', t: 0 });
  if (s.floats.length > 6) s.floats.shift();
}

export function addToast(s, text) {
  s.toast = text;
  s.toastT = 3;
}

export function canAfford(s, cost) {
  return s.res.rust >= cost[0] && s.res.plate >= cost[1] && s.res.glow >= cost[2];
}
export function payCost(s, cost) {
  s.res.rust -= cost[0]; s.res.plate -= cost[1]; s.res.glow -= cost[2];
}

export function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const ss = Math.floor(sec % 60);
  return String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
}
