// Vessa-4 — staged shots: deterministic scenes for the three screenshots,
// matching the KYRA-9 layout shot for shot. Each shot sets the sky, the
// banner, the fab panel, the hostiles and the floats so the capture is
// the same plain, mid-action, every run.
// Shot names: day (safe harvest), night (rustmoon hunt, boss), storm (ion storm).

import { makeBase } from './entities.js';

export function stageShot(state, shot) {
  state.screen = 'play';
  state.craftOpen = false;
  state.paused = false;
  state.floats = [];
  if (shot === 'day') {
    // DAY 1 • SAFE HARVEST: warm beige sky, no hostiles, hero harvesting
    // a glowing node, "+3 RUST" float, fab panel "NO FAB NEARBY", title block.
    state.sky = 'day';
    state.phase = 'DAY';
    state.day = 1;
    state.timer = '00:29';
    state.storm = false;
    state.hostiles = 0;
    state.kills = 0;
    state.boss = null;
    state.stalkers = [];
    state.fabVisible = true;
    state.fabOnline = false;
    state.showTitle = true;
    state.hero.x = 640; state.hero.y = 500; state.hero.swing = 0.7;
    state.hero.health = 96; state.hero.hunger = 64; state.hero.thermal = 100; state.hero.energy = 95;
    state.inv = { rust: 4, plate: 4, glow: 2 };
    state.base = makeBase(0);
    state.comms = '[VESSA COMMS] Alien daylight window — mine Rust & Glow before nightfall!';
    state.hero.tool = 1;
    state.floats.push({ x: 700, y: 430, text: '+3 RUST', color: '#7dffb0', life: 1 });
  } else if (shot === 'night') {
    // NIGHT 1 • RUSTMOON HUNT: teal night, boss bar on top, the Rust
    // Colossus + 4 stalkers breaching the base, "-24" damage float, no fab.
    state.sky = 'night';
    state.phase = 'NIGHT';
    state.day = 1;
    state.timer = '00:37';
    state.storm = false;
    state.hostiles = 4;
    state.kills = 0;
    state.boss = { name: 'RUST COLOSSUS', hp: 175, maxHp: 175, x: 640, y: 400, size: 2.1, mood: 'BREACHING', pace: 0 };
    state.fabVisible = false;
    state.fabOnline = false;
    state.showTitle = false;
    state.hero.x = 640; state.hero.y = 520; state.hero.swing = 0.5;
    state.hero.health = 88; state.hero.hunger = 76; state.hero.thermal = 78; state.hero.energy = 82;
    state.inv = { rust: 4, plate: 4, glow: 2 };
    state.base = makeBase(6);
    state.comms = '[VESSA COMMS] Seismic spike! Rust Colossus & night pack breaching base perimeter!';
    state.hero.tool = 2;
    state.floats.push({ x: 600, y: 400, text: '-24', color: '#ffd76a', life: 1 });
    state.floats.push({ x: 760, y: 440, text: '-19 TURRET', color: '#ffd76a', life: 1 });
  } else if (shot === 'storm') {
    // NIGHT 1 • ION STORM: pink-red storm sky, lightning, fab online,
    // 2 stalkers, traps firing "-16 SHOCK TRAP" and "-19 TURRET".
    state.sky = 'storm';
    state.phase = 'NIGHT';
    state.day = 1;
    state.timer = '01:03';
    state.storm = true;
    state.hostiles = 2;
    state.kills = 0;
    state.boss = null;
    state.stalkers = state.stalkers.slice(0, 2);
    state.fabVisible = true;
    state.fabOnline = true;
    state.showTitle = false;
    state.hero.x = 640; state.hero.y = 520; state.hero.swing = 0.3;
    state.hero.health = 92; state.hero.hunger = 84; state.hero.thermal = 56; state.hero.energy = 70;
    state.inv = { rust: 4, plate: 4, glow: 2 };
    state.base = makeBase(6);
    state.comms = '[VESSA COMMS] Supermoon hunt active — stay near Ember Beacons & Pulse Turrets!';
    state.hero.tool = 3;
    state.floats.push({ x: 560, y: 500, text: '-16 SHOCK TRAP', color: '#ffd76a', life: 1 });
    state.floats.push({ x: 760, y: 440, text: '-19 TURRET', color: '#ffd76a', life: 1 });
  }
}
