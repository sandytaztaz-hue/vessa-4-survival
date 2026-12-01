// Vessa-4 — shared constants: every named thing in the game lives here.
// Moon VESSA-4, hero Ryn, resources RUST / PLATE / GLOW, dust stalkers,
// boss RUST COLOSSUS. 5 recipes, 3 tools, 8 hotbar slots.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const SEED_DEFAULT = 4;

export const RESOURCES = [
  { id: 'rust', name: 'RUST', color: '#e8913f' },
  { id: 'plate', name: 'PLATE', color: '#c9a86a' },
  { id: 'glow', name: 'GLOW', color: '#7dffb0' },
];

export const RECIPES = [
  { id: 'ration', name: 'Rust-Gel Ration', cost: { glow: 2, rust: 1 }, effect: '+42 Hunger, +22 HP', tag: 'SUIT' },
  { id: 'stew', name: 'Thermal Rust-Stew', cost: { glow: 3, rust: 1 }, effect: '+65 Hunger, +45 Thermal', tag: 'SUIT' },
  { id: 'patch', name: 'Hull Patch + Fuel', cost: { plate: 2, rust: 1 }, effect: 'Repairs & refuels base', tag: 'SUIT' },
  { id: 'wall', name: 'Plate Wall x2', cost: { plate: 3 }, effect: 'Blocks & fortifies base', tag: 'SUIT' },
  { id: 'beacon', name: 'Ember Beacon', cost: { rust: 2, plate: 2 }, effect: 'Warmth + slows stalkers', tag: 'SUIT' },
];

export const TOOLS = [
  { id: 1, name: 'Rust Cutter', desc: 'Extracts Rust, Plate & Glow; cuts nearby stalkers.' },
  { id: 2, name: 'Coil Lance', desc: 'Fires high-velocity plasma bolts. Costs 7 Energy.' },
  { id: 3, name: 'Aegis Field', desc: 'Projects a kinetic barrier absorbing 80% damage.' },
];

export const HOTBAR = [
  { slot: 1, kind: 'tool', tool: 1, count: null },
  { slot: 2, kind: 'tool', tool: 2, count: null },
  { slot: 3, kind: 'tool', tool: 3, count: null },
  { slot: 4, kind: 'item', name: 'GEL', count: 2 },
  { slot: 5, kind: 'item', name: 'WALL', count: 2 },
  { slot: 6, kind: 'item', name: 'BEACON', count: 1 },
  { slot: 7, kind: 'empty', name: '', count: 0 },
  { slot: 8, kind: 'empty', name: '', count: 0 },
];

export const STALKERS = [
  { id: 'dustjaw', name: 'Dustjaw', title: 'the alpha', coat: '#6b5a48', belly: '#9a8a72', size: 1.12, hp: 40 },
  { id: 'redpaw', name: 'Redpaw', title: 'the swift', coat: '#7d4a32', belly: '#b08a68', size: 0.9, hp: 30 },
  { id: 'mara', name: 'Silent Mara', title: 'the silent', coat: '#4e4a52', belly: '#7d7a8c', size: 1.0, hp: 35 },
  { id: 'ash', name: 'Ash', title: 'the lurker', coat: '#5e5648', belly: '#8d8268', size: 0.95, hp: 30 },
];

export const BOSS = { name: 'RUST COLOSSUS', hp: 175, maxHp: 175 };

export const CONTROLS = [
  ['WASD', 'move Ryn'],
  ['Click', 'harvest / fight'],
  ['E', 'craft panel'],
  ['Q', 'use ration'],
  ['1-8', 'hotbar'],
  ['P', 'pause'],
  ['M', 'mute'],
];

export const PALETTE = {
  dayTop: '#e8d9b0', dayMid: '#d8c49a', dayLow: '#b09a72',
  nightTop: '#0a1e2e', nightMid: '#123a4e', nightLow: '#1a4a5a',
  stormTop: '#6e1e3e', stormMid: '#b03a5a', stormLow: '#e06a7a',
  groundDay: '#8a7a62', groundNight: '#1e2a33', groundStorm: '#4a3040',
  ink: '#f4ead2', dim: '#cbbd9a', hudEdge: '#3a5a6a',
};
