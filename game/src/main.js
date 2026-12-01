// VESSA-4 — Rustmoon Salvage: entry point. Runs the live game (title, day
// harvest, night hunt, ion storm, win/lose) and, with ?shot=1..4, freezes
// into one of the four staged scenes for the screenshots.

import { VIEW_W, VIEW_H, HORIZON_Y, RECIPES, STALKERS, BOSS, COMMS, TOOLS } from './config.js';
import { newLiveState, BASE, NODES } from './world.js';
import { drawWorld } from './render3d.js';
import { drawHud } from './hud.js';
import { shotFromUrl, viewForShot } from './shots.js';
import { attachInput, moveVector } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// ---- tiny WebAudio synth: no files, no network --------------------------------
let audioCtx = null;
function beep(freq, dur, type, vol) {
  if (state && state.muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start();
    o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* audio unavailable: the game still plays */ }
}

// ---- live game ------------------------------------------------------------------
const state = newLiveState();
let keys = new Set();
let lastTs = 0;

function canAfford(recipe) {
  return Object.entries(recipe.cost).every(([res, n]) => state.stock[res] >= n);
}

function craft(recipe) {
  if (!canAfford(recipe)) {
    state.message = `Not enough stock for ${recipe.name}`;
    beep(140, 0.15, 'square', 0.05);
    return;
  }
  for (const [res, n] of Object.entries(recipe.cost)) state.stock[res] -= n;
  if (recipe.name === 'Rust-Gel Ration') {
    state.stats.HUNGER = Math.min(100, state.stats.HUNGER + 42);
    state.stats.HEALTH = Math.min(100, state.stats.HEALTH + 22);
  } else if (recipe.name === 'Thermal Rust-Stew') {
    state.stats.HUNGER = Math.min(100, state.stats.HUNGER + 65);
    state.stats['THERMAL / O2'] = Math.min(100, state.stats['THERMAL / O2'] + 45);
  } else if (recipe.name === 'Hull Patch + Fuel') {
    state.stats.HEALTH = Math.min(100, state.stats.HEALTH + 30);
    state.built = Math.min(6, state.built + 1);
  } else if (recipe.name === 'Plate Wall x2') {
    state.built = Math.min(6, state.built + 2);
  } else if (recipe.name === 'Ember Beacon') {
    state.built = Math.min(6, state.built + 1);
  }
  state.message = `Fabricated: ${recipe.name}`;
  beep(660, 0.12, 'triangle', 0.08);
  beep(880, 0.18, 'triangle', 0.06);
}

function nearestNode(x, y, maxD) {
  let best = null, bd = maxD;
  for (const n of state.nodes) {
    if (!n.alive) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

function nearestStalker(x, y, maxD) {
  let best = null, bd = maxD;
  for (const s of state.stalkers) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bd) { bd = d; best = s; }
  }
  if (state.boss) {
    const d = Math.hypot(state.boss.x - x, state.boss.y - 120);
    if (d < bd) { bd = d; best = state.boss; }
  }
  return best;
}

function harvest(node) {
  node.amount -= 1;
  const res = node.yield;
  state.stock[res] = (state.stock[res] || 0) + 1;
  state.floats.push({ x: node.x, y: node.y - 40, text: `+1 ${res}`, color: '#7dffb0', life: 1 });
  if (node.amount <= 0) node.alive = false;
  beep(520, 0.08, 'triangle', 0.07);
}

function strike(target) {
  const dmg = state.tool === 2 ? 34 : 12;
  if (state.tool === 2) {
    if (state.stats['SUIT ENERGY'] < 7) { state.message = 'Not enough Suit Energy for the Coil Lance'; return; }
    state.stats['SUIT ENERGY'] -= 7;
    state.beams.push({ x1: state.hero.x + 40, y1: state.hero.y - 52, x2: target.x, y2: target.y - 30, life: 0.25 });
    beep(980, 0.15, 'sawtooth', 0.06);
  } else {
    beep(300, 0.08, 'square', 0.05);
  }
  target.hp -= dmg;
  state.floats.push({ x: target.x, y: target.y - 70, text: `-${dmg}`, color: '#ffd23e', life: 1 });
  if (target.hp <= 0) {
    state.kills += 1;
    state.hostiles = Math.max(0, state.hostiles - 1);
    if (target === state.boss) {
      state.boss = null;
      state.message = 'Rust Colossus down! The base holds!';
      beep(220, 0.4, 'triangle', 0.09);
    } else {
      state.stalkers = state.stalkers.filter((s) => s !== target);
    }
  }
}

function spawnNight() {
  state.night = true;
  state.phase = 'NIGHT 1';
  state.phaseLabel = 'RUSTMOON HUNT';
  state.comms = COMMS.night;
  state.stalkers = STALKERS.map((s, i) => ({
    ...s, x: 900 + i * 90, y: 460 + (i % 2) * 90, hp: s.hp, max: s.max,
  }));
  state.hostiles = 4;
  state.boss = { ...BOSS, x: 830, y: 430 };
  state.built = 6;
  state.fabState = 'FABRICATOR ONLINE';
  state.message = 'Night falls — the Rustmoon Hunt begins!';
  beep(180, 0.5, 'sawtooth', 0.07);
}

function spawnStorm() {
  state.storm = true;
  state.weather = 'ION STORM';
  state.comms = COMMS.storm;
  state.message = 'Ion storm! Lightning across the ridge!';
}

const actions = {
  start() {
    if (!state.started) {
      state.started = true;
      state.message = 'Harvest the glowing nodes — night comes soon';
      beep(440, 0.15, 'triangle', 0.08);
    }
  },
  restart() {
    const fresh = newLiveState();
    Object.assign(state, fresh);
  },
  selectTool(n) { state.tool = n; state.hero.pose = n === 2 ? 'aim' : n === 3 ? 'shield' : 'harvest'; },
  toggleFabricator() {
    state.fabOpen = !state.fabOpen;
    if (state.fabOpen) state.fabState = 'FABRICATOR ONLINE';
    beep(500, 0.06, 'triangle', 0.05);
  },
  useRation() {
    const gel = RECIPES[0];
    if (state.stock.GLOW >= 2 && state.stock.RUST >= 1) craft(gel);
    else state.message = 'Need 2 Glow + 1 Rust for a Rust-Gel Ration';
  },
  togglePause() { state.paused = !state.paused; state.message = state.paused ? 'Paused — P to resume' : ''; },
  toggleMute() { state.muted = !state.muted; state.message = state.muted ? 'Audio muted' : 'Audio on'; },
  save() {
    try {
      const slots = JSON.parse(localStorage.getItem('vessa4-saves') || '[]');
      slots.unshift({ at: Date.now(), stock: state.stock, stats: state.stats, kills: state.kills });
      localStorage.setItem('vessa4-saves', JSON.stringify(slots.slice(0, 3)));
      state.message = `Saved — slot ${slots.length} of 3`;
    } catch (e) { state.message = 'Save failed in this browser'; }
  },
  useHotbar(n) {
    if (n === 4) actions.useRation();
    else if (n === 5) craft(RECIPES[3]);
    else if (n === 6) craft(RECIPES[4]);
  },
  clickAt(x, y) {
    if (!state.started) { actions.start(); return; }
    // Fabricator recipe click.
    if (state.fabOpen && x >= 14 && x <= 230 && y >= 230 && y <= 490) {
      const idx = Math.floor((y - 230) / 52);
      if (idx >= 0 && idx < RECIPES.length) { craft(RECIPES[idx]); return; }
    }
    const node = nearestNode(state.hero.x, state.hero.y, 220);
    const foe = nearestStalker(state.hero.x, state.hero.y, 240);
    const dNode = node ? Math.hypot(node.x - x, node.y - y) : 9999;
    const dFoe = foe ? Math.hypot(foe.x - x, foe.y - y) : 9999;
    if (foe && dFoe < dNode + 40) { strike(foe); return; }
    if (node && dNode < 90) { harvest(node); return; }
    // Otherwise walk toward the click.
    state.hero.tx = x;
    state.hero.ty = Math.max(HORIZON_Y + 40, Math.min(VIEW_H - 20, y));
  },
};

keys = attachInput(canvas, state, actions);

function update(dt) {
  if (!state.started || state.paused || state.over) return;
  state.time += dt;
  state.timerSec = Math.max(0, state.timerSec - dt);
  const mm = String(Math.floor(state.timerSec / 60)).padStart(2, '0');
  const ss = String(Math.floor(state.timerSec % 60)).padStart(2, '0');
  state.timer = `${mm}:${ss}`;
  // Hunger and thermal drain; suit energy trickles back.
  state.stats.HUNGER = Math.max(0, state.stats.HUNGER - dt * 0.25);
  if (state.night) state.stats['THERMAL / O2'] = Math.max(0, state.stats['THERMAL / O2'] - dt * 0.5);
  state.stats['SUIT ENERGY'] = Math.min(100, state.stats['SUIT ENERGY'] + dt * 0.8);
  if (state.stats.HUNGER <= 0) state.stats.HEALTH = Math.max(0, state.stats.HEALTH - dt * 1.2);
  // Movement: keys, or walk toward a click target.
  const mv = moveVector(keys);
  let dx = mv.dx, dy = mv.dy;
  if (dx === 0 && dy === 0 && state.hero.tx !== undefined) {
    const tx = state.hero.tx, ty = state.hero.ty;
    const d = Math.hypot(tx - state.hero.x, ty - state.hero.y);
    if (d > 6) { dx = (tx - state.hero.x) / d; dy = (ty - state.hero.y) / d; }
    else { state.hero.tx = undefined; }
  }
  const speed = 175;
  state.hero.x = Math.max(40, Math.min(VIEW_W - 40, state.hero.x + dx * speed * dt));
  state.hero.y = Math.max(HORIZON_Y + 60, Math.min(VIEW_H - 16, state.hero.y + dy * speed * dt));
  if (dx !== 0) state.hero.face = dx > 0 ? 1 : -1;
  state.hero.pose = dx !== 0 || dy !== 0 ? 'walk' : (state.tool === 2 ? 'aim' : state.tool === 3 ? 'shield' : 'idle');
  // Day turns to night at 90 seconds; the storm rolls in at 150.
  if (!state.night && state.time > 90) spawnNight();
  if (state.night && !state.storm && state.time > 150) spawnStorm();
  // Stalkers circle the base; the boss lumbers toward the shelter.
  for (const s of state.stalkers) {
    const ang = state.time * 0.25 + s.x * 0.01;
    s.x = 560 + Math.cos(ang) * 330;
    s.y = 520 + Math.sin(ang) * 110;
  }
  if (state.boss) {
    state.boss.x = Math.max(560, state.boss.x - dt * 6);
    state.boss.y = 430;
  }
  // Turrets fire at the nearest stalker every couple of seconds.
  if (state.night && state.stalkers.length > 0 && Math.floor(state.time * 2) !== Math.floor((state.time - dt) * 2)) {
    const t = state.stalkers[0];
    t.hp -= 19;
    state.floats.push({ x: t.x, y: t.y - 70, text: '-19 TURRET', color: '#ffd23e', life: 1 });
    beep(760, 0.1, 'square', 0.04);
    if (t.hp <= 0) {
      state.stalkers.shift();
      state.kills += 1;
      state.hostiles = Math.max(0, state.hostiles - 1);
    }
  }
  // Stalkers that reach the base hurt Ryn.
  for (const s of state.stalkers) {
    if (Math.hypot(s.x - state.hero.x, s.y - state.hero.y) < 46) {
      state.stats.HEALTH = Math.max(0, state.stats.HEALTH - dt * 8);
      state.floats.push({ x: state.hero.x, y: state.hero.y - 120, text: '-8', color: '#ff7a6a', life: 0.5 });
    }
  }
  if (state.boss && Math.hypot(state.boss.x - state.hero.x, state.boss.y - state.hero.y) < 130) {
    state.stats.HEALTH = Math.max(0, state.stats.HEALTH - dt * 12);
  }
  // Floats rise and fade; beams fade fast.
  for (const f of state.floats) { f.y -= dt * 22; f.life -= dt * 0.7; }
  state.floats = state.floats.filter((f) => f.life > 0);
  for (const b of state.beams) b.life -= dt;
  state.beams = state.beams.filter((b) => b.life > 0);
  // Win: survive the night with the boss down. Lose: health hits zero.
  if (state.night && !state.boss && state.stalkers.length === 0 && !state.won) {
    state.won = true;
    state.over = true;
    state.message = 'DAWN BREAKS — Vessa-4 holds! Press R to play again';
    beep(523, 0.3, 'triangle', 0.09);
    beep(784, 0.4, 'triangle', 0.09);
  }
  if (state.stats.HEALTH <= 0 && !state.over) {
    state.over = true;
    state.message = 'Ryn is down — the rust takes another scout. Press R to retry';
  }
}

function liveView() {
  const key = state.storm ? 'storm' : state.night ? 'night' : state.time > 60 ? 'dusk' : 'day';
  return {
    key,
    seedOffset: 7,
    phase: state.phase,
    phaseLabel: state.phaseLabel,
    weather: state.weather,
    timer: state.timer || '00:29',
    hostiles: state.hostiles,
    kills: state.kills,
    built: state.built,
    fabState: state.fabState,
    fabOpen: state.fabOpen,
    stats: state.stats,
    stock: state.stock,
    tool: state.tool,
    hero: state.hero,
    harvestNode: nearestNode(state.hero.x, state.hero.y, 220),
    nodes: state.nodes,
    stalkers: state.stalkers,
    boss: state.boss,
    floats: state.floats.filter((f) => f.life > 0),
    labels: [],
    lightning: state.storm ? [{ x1: 330, y1: 0, x2: 300, y2: 150, x3: 340, y2b: 300 }] : null,
    comms: state.comms,
    titleBlock: !state.started,
    radar: { stalkers: state.stalkers.length, nodes: state.nodes.filter((n) => n.alive).length, calm: !state.night },
    turretFiring: state.night,
    showFab: state.built >= 6,
    message: state.message,
  };
}

function drawBeams(view) {
  if (!state.beams) return;
  for (const b of state.beams) {
    ctx.strokeStyle = `rgba(255,177,62,${Math.max(0, b.life * 3)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();
  }
}

function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0);
  lastTs = ts;
  const shot = shotFromUrl();
  if (shot !== null) {
    // Staged scene: frozen time, no updates, no input.
    const view = viewForShot(shot);
    drawWorld(ctx, view, 0);
    drawHud(ctx, view);
    return;
  }
  update(dt);
  const view = liveView();
  drawWorld(ctx, view, state.time);
  drawBeams(view);
  drawHud(ctx, view);
  if (!state.started) {
    ctx.fillStyle = 'rgba(8,10,12,0.45)';
    ctx.fillRect(0, 0, VIEW_W, 300);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('VESSA-4', VIEW_W / 2, 130);
    ctx.fillStyle = '#ffd23e';
    ctx.font = '700 18px Arial, sans-serif';
    ctx.fillText('RUSTMOON SALVAGE', VIEW_W / 2, 162);
    ctx.fillStyle = '#dff5ef';
    ctx.font = '400 15px Arial, sans-serif';
    ctx.fillText('Crash-landed on a rust-red moon. Harvest by day, hold the base by night.', VIEW_W / 2, 200);
    ctx.fillText('WASD move · click harvest / fight · 1-3 tools · E fabricator · Q ration · Shift+S save', VIEW_W / 2, 226);
  }
  requestAnimationFrame(frame);
}

// Staged shots render once and stop; the live game animates.
if (shotFromUrl() !== null) {
  const view = viewForShot(shotFromUrl());
  drawWorld(ctx, view, 0);
  drawHud(ctx, view);
  document.title = `VESSA-4 — shot ${shotFromUrl()}`;
} else {
  requestAnimationFrame(frame);
}
