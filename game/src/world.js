// World state: the base, the nodes, the hero, the pack and the boss, plus the
// four staged scenes the screenshots are taken from. Positions are screen
// coordinates on the 1280x720 field; the ground plane starts at the horizon.

import { START_STOCK, STALKERS, BOSS, COMMS } from './config.js';

// Where the base stands, and where each structure sits in the world.
export const BASE = {
  shelter: { x: 430, y: 470 },
  wallLeft: { x: 330, y: 520 },
  wallRight: { x: 640, y: 512 },
  trap: { x: 560, y: 560 },
  turret: { x: 700, y: 520 },
  beacon: { x: 760, y: 470 },
  fabKiosk: { x: 330, y: 585 },
};

// Glowing harvest nodes scattered across the regolith.
export const NODES = [
  { x: 120, y: 430, kind: 'glowcap', yield: 'GLOW' },
  { x: 240, y: 600, kind: 'crystal', yield: 'RUST' },
  { x: 900, y: 400, kind: 'glowcap', yield: 'GLOW' },
  { x: 1040, y: 560, kind: 'crystal', yield: 'PLATE' },
  { x: 1160, y: 430, kind: 'glowcap', yield: 'GLOW' },
  { x: 60, y: 620, kind: 'crystal', yield: 'RUST' },
  { x: 980, y: 640, kind: 'glowcap', yield: 'GLOW' },
  { x: 830, y: 610, kind: 'crystal', yield: 'RUST' },
];

// The four staged scenes. Each one is a complete, frozen game state: phase,
// weather, stats, stock, counters, who is on screen and what the floats say.
export const SHOTS = {
  1: {
    key: 'day', phase: 'DAY 1', phaseLabel: 'SAFE HARVEST', weather: 'CLEAR SKY',
    timer: '00:29', hostiles: 0, kills: 0, built: 0, fabState: 'NO FAB',
    stats: { HEALTH: 96, HUNGER: 64, 'THERMAL / O2': 100, 'SUIT ENERGY': 95 },
    stock: { ...START_STOCK }, tool: 1,
    hero: { x: 640, y: 505, pose: 'harvest', face: 1 },
    harvestNode: { x: 900, y: 400 },
    stalkers: [], boss: null,
    floats: [{ x: 862, y: 386, text: '+3 RUST', color: '#7dffb0' }],
    comms: COMMS.day, titleBlock: true, labels: [],
    radar: { stalkers: [], nodes: 6, calm: true },
  },
  2: {
    key: 'night', phase: 'NIGHT 1', phaseLabel: 'RUSTMOON HUNT', weather: 'CLEAR SKY',
    timer: '00:37', hostiles: 4, kills: 0, built: 6, fabState: 'NO FAB',
    stats: { HEALTH: 88, HUNGER: 76, 'THERMAL / O2': 78, 'SUIT ENERGY': 82 },
    stock: { ...START_STOCK }, tool: 2,
    hero: { x: 635, y: 545, pose: 'aim', face: 1 },
    harvestNode: null,
    stalkers: [
      { ...STALKERS[0], x: 880, y: 470 },
      { ...STALKERS[1], x: 990, y: 540 },
      { ...STALKERS[2], x: 830, y: 610 },
      { ...STALKERS[3], x: 1080, y: 460 },
    ],
    boss: { ...BOSS, x: 830, y: 430 },
    floats: [
      { x: 800, y: 400, text: '-24', color: '#ffd23e' },
      { x: 900, y: 480, text: '-19 TURRET', color: '#ffd23e' },
      { x: 560, y: 520, text: '-16 SHOCK TRAP', color: '#ffd23e' },
    ],
    comms: COMMS.night, titleBlock: false, labels: [],
    radar: { stalkers: 4, nodes: 6, calm: false },
  },
  3: {
    key: 'storm', phase: 'NIGHT 1', phaseLabel: 'RUSTMOON HUNT', weather: 'ION STORM',
    timer: '01:03', hostiles: 2, kills: 0, built: 6, fabState: 'FABRICATOR ONLINE',
    stats: { HEALTH: 92, HUNGER: 84, 'THERMAL / O2': 56, 'SUIT ENERGY': 70 },
    stock: { ...START_STOCK }, tool: 3,
    hero: { x: 650, y: 530, pose: 'shield', face: -1 },
    harvestNode: null,
    stalkers: [
      { ...STALKERS[0], x: 920, y: 500 },
      { ...STALKERS[2], x: 1060, y: 580 },
    ],
    boss: null,
    floats: [
      { x: 560, y: 520, text: '-16 SHOCK TRAP', color: '#ffd23e' },
      { x: 900, y: 480, text: '-19 TURRET', color: '#ffd23e' },
    ],
    comms: COMMS.storm, titleBlock: false, labels: [],
    lightning: [{ x1: 330, y1: 0, x2: 300, y2: 150, x3: 340, y2b: 300 }],
    radar: { stalkers: 2, nodes: 6, calm: false },
  },
  4: {
    key: 'dusk', phase: 'DAY 1', phaseLabel: 'DUSK HARVEST', weather: 'CLEAR SKY',
    timer: '02:41', hostiles: 2, kills: 3, built: 6, fabState: 'FABRICATOR ONLINE',
    stats: { HEALTH: 91, HUNGER: 71, 'THERMAL / O2': 83, 'SUIT ENERGY': 88 },
    stock: { RUST: 7, PLATE: 6, GLOW: 5 }, tool: 1,
    hero: { x: 585, y: 545, pose: 'harvest', face: 1 },
    harvestNode: { x: 830, y: 610 },
    stalkers: [
      { ...STALKERS[1], x: 1050, y: 520 },
      { ...STALKERS[3], x: 1150, y: 440 },
    ],
    boss: null,
    floats: [
      { x: 795, y: 572, text: '+3 RUST', color: '#7dffb0' },
      { x: 1010, y: 480, text: '-19 TURRET', color: '#ffd23e' },
    ],
    comms: COMMS.dusk, titleBlock: false,
    labels: [
      { x: 430, y: 400, text: 'BASE — SHELTER' },
      { x: 330, y: 470, text: 'PLATE WALL' },
      { x: 560, y: 520, text: 'SHOCK TRAP' },
      { x: 700, y: 452, text: 'PULSE TURRET' },
      { x: 760, y: 402, text: 'EMBER BEACON' },
      { x: 330, y: 545, text: 'FIELD FABRICATOR' },
    ],
    radar: { stalkers: 2, nodes: 8, calm: false },
  },
};

// A fresh live-game state: the interactive game starts here and mutates it.
export function newLiveState() {
  return {
    phase: 'DAY 1', phaseLabel: 'SAFE HARVEST', weather: 'CLEAR SKY',
    timerSec: 29, hostiles: 0, kills: 0, built: 0, fabState: 'NO FAB',
    stats: { HEALTH: 96, HUNGER: 64, 'THERMAL / O2': 100, 'SUIT ENERGY': 95 },
    stock: { ...START_STOCK }, tool: 1, fabOpen: false,
    hero: { x: 640, y: 505, vx: 0, vy: 0, pose: 'idle', face: 1 },
    nodes: NODES.map((n) => ({ ...n, amount: 3, alive: true })),
    stalkers: [], boss: null, floats: [], beams: [],
    comms: COMMS.day, time: 0, night: false, storm: false,
    started: false, paused: false, over: false, won: false,
    muted: false, message: 'Press ENTER to start — WASD to move, click to harvest',
  };
}
