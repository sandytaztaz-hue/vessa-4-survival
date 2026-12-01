// VESSA-4 — Rustmoon Salvage: game constants. Names, costs, stats and palettes.
// Everything the renderers and the game loop share lives here, in one place.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const HORIZON_Y = 296;

export const HERO = { name: 'RYN', title: 'SALVAGE SCOUT' };

export const RESOURCES = ['RUST', 'PLATE', 'GLOW'];
export const START_STOCK = { RUST: 4, PLATE: 4, GLOW: 2 };

export const STATS = ['HEALTH', 'HUNGER', 'THERMAL / O2', 'SUIT ENERGY'];

export const TOOLS = [
  { id: 1, name: 'Rust Cutter', desc: 'Extracts Rust, Plate & Glow; cuts nearby stalkers.' },
  { id: 2, name: 'Coil Lance', desc: 'Fires high-velocity plasma bolts. Costs 7 Energy.' },
  { id: 3, name: 'Aegis Field', desc: 'Projects a kinetic barrier absorbing 80% damage.' },
];

export const RECIPES = [
  { name: 'Rust-Gel Ration', cost: { GLOW: 2, RUST: 1 }, costText: '2 GLOW + 1 RUST', effect: '+42 Hunger, +22 HP', tag: 'SUIT' },
  { name: 'Thermal Rust-Stew', cost: { GLOW: 3, RUST: 1 }, costText: '3 GLOW + 1 RUST', effect: '+65 Hunger, +45 Thermal', tag: 'SUIT' },
  { name: 'Hull Patch + Fuel', cost: { PLATE: 2, RUST: 1 }, costText: '2 PLATE + 1 RUST', effect: 'Repairs & refuels base', tag: 'SUIT' },
  { name: 'Plate Wall x2', cost: { PLATE: 3 }, costText: '3 PLATE', effect: 'Blocks & fortifies base', tag: 'SUIT' },
  { name: 'Ember Beacon', cost: { RUST: 2, PLATE: 2 }, costText: '2 RUST + 2 PLATE', effect: 'Warmth • slows stalkers', tag: 'SUIT' },
];

export const STALKERS = [
  { name: 'Dustjaw', mood: 'CIRCLING', hp: 42, max: 60 },
  { name: 'Silent Mara', mood: 'CIRCLING', hp: 51, max: 60 },
  { name: 'Redpaw', mood: 'BREACHING', hp: 28, max: 60 },
  { name: 'Ash', mood: 'CIRCLING', hp: 60, max: 60 },
];

export const BOSS = { name: 'RUST COLOSSUS', hp: 175, max: 175, label: 'BREACHING' };

export const HOTBAR = [
  { slot: 1, kind: 'tool', label: 'CUTTER', count: null },
  { slot: 2, kind: 'tool', label: 'LANCE', count: null },
  { slot: 3, kind: 'tool', label: 'AEGIS', count: null },
  { slot: 4, kind: 'item', label: 'GEL', count: 2 },
  { slot: 5, kind: 'item', label: 'WALL', count: 2 },
  { slot: 6, kind: 'item', label: 'BEACON', count: 1 },
  { slot: 7, kind: 'item', label: 'SCRAP', count: 0 },
  { slot: 8, kind: 'item', label: 'CELL', count: 0 },
];

// One palette per light condition. Day is warm beige sun, night is cool teal
// moonlight, storm is pink-red ion light, dusk is low amber sun.
export const PALETTES = {
  day: {
    skyTop: '#e8d9b0', skyMid: '#d9c193', skyLow: '#c9a06f', horizon: '#b98d5f',
    sun: '#fff3cf', moonTint: '#e9e2cf', groundTop: '#a97e52', groundMid: '#8a6240',
    groundLow: '#6b4a2f', haze: 'rgba(232,217,176,0.55)', fog: 'rgba(220,196,150,0.35)',
    ambient: 'rgba(255,226,170,0.16)', shadow: 'rgba(58,32,12,0.42)', lightDir: -1,
  },
  night: {
    skyTop: '#06222e', skyMid: '#0a3542', skyLow: '#0e4550', horizon: '#123f47',
    sun: '#bfe9e2', moonTint: '#cfe8e2', groundTop: '#2c3a3a', groundMid: '#22302f',
    groundLow: '#16211f', haze: 'rgba(10,53,66,0.5)', fog: 'rgba(14,69,80,0.3)',
    ambient: 'rgba(120,220,205,0.10)', shadow: 'rgba(2,10,12,0.5)', lightDir: 1,
  },
  storm: {
    skyTop: '#3d1226', skyMid: '#6e2540', skyLow: '#a03a52', horizon: '#c65a63',
    sun: '#ffd9d9', moonTint: '#e8c4c4', groundTop: '#5c2f3a', groundMid: '#472430',
    groundLow: '#301820', haze: 'rgba(160,58,82,0.5)', fog: 'rgba(110,37,64,0.35)',
    ambient: 'rgba(255,120,140,0.14)', shadow: 'rgba(20,4,10,0.5)', lightDir: -1,
  },
  dusk: {
    skyTop: '#7a4a2e', skyMid: '#b0703f', skyLow: '#d99a5b', horizon: '#e0a866',
    sun: '#ffe6b8', moonTint: '#e8d2ae', groundTop: '#7d5236', groundMid: '#654026',
    groundLow: '#4a2d1a', haze: 'rgba(217,154,91,0.5)', fog: 'rgba(176,112,63,0.32)',
    ambient: 'rgba(255,190,120,0.15)', shadow: 'rgba(40,18,6,0.45)', lightDir: -1,
  },
};

export const COMMS = {
  day: 'Alien daylight window — mine Rust & Glow before nightfall!',
  night: 'Seismic spike! Rust Colossus & night pack breaching base perimeter!',
  storm: 'Ion storm active — stay near Ember Beacons & Pulse Turrets!',
  dusk: 'Dusk on Vessa-4 — base holding, all systems green. Hold the line till dawn.',
};
