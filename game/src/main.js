// Vessa-4 — Rustmoon Salvage: game loop, rules and screens.
// Day: harvest glowing nodes. Night: defend the base from stalkers and
// the Rust Colossus. Storm: traps fire, the fabricator comes online.
// Staged shots (?shot=day|night|storm&seed=N) freeze the rules and pose
// the plain so screenshots are deterministic renders.

import { VIEW_W, VIEW_H, SEED_DEFAULT, TOOLS, HOTBAR, RECIPES } from './config.js';
import { makeWorld } from './world.js';
import { makeHero, makeStalkers, makeBoss, makeBase, makeFloats, addFloat, updateFloats, updateStalker, updateBoss } from './entities.js';
import { craft } from './crafting.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { saveGame } from './save.js';
import { drawScene } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || SEED_DEFAULT);
const shot = params.get('shot');

function newState() {
  return {
    world: makeWorld(seed),
    hero: makeHero(),
    stalkers: [],
    boss: null,
    base: makeBase(0),
    floats: makeFloats(),
    inv: { rust: 0, plate: 0, glow: 0, gel: 0, wall: 0, beacon: 0 },
    day: 1,
    sky: 'day',
    phase: 'DAY',
    timer: '00:00',
    storm: false,
    hostiles: 0,
    kills: 0,
    points: 0,
    hour: 10.5,
    elapsed: 0,
    comms: '[VESSA COMMS] Daylight window — mine Rust & Glow before nightfall!',
    tools: TOOLS,
    hotbar: HOTBAR,
    recipes: RECIPES,
    fabVisible: true,
    fabOnline: false,
    showTitle: false,
    audioOn: true,
    screen: 'title',
    paused: false,
    craftOpen: false,
  };
}

const state = newState();
const audio = makeAudio();
const input = makeInput(canvas);

let shotMode = false;
if (shot) {
  shotMode = true;
  state.stalkers = makeStalkers(shot === 'storm' ? 2 : 4);
  stageShot(state, shot);
  state.shot = shot;
}

function toast(msg) {
  state.comms = msg;
  if (statusEl) statusEl.textContent = msg;
}

function nearestNode() {
  const h = state.hero;
  let best = null, bestD = 1e9;
  for (const n of state.world.nodes) {
    const d = Math.hypot(n.x - h.x, n.y - h.y);
    if (d < bestD) { bestD = d; best = n; }
  }
  return bestD < 110 ? best : null;
}

function nearestStalker() {
  const h = state.hero;
  let best = null, bestD = 1e9;
  for (const s of state.stalkers) {
    const d = Math.hypot(s.x - h.x, s.y - h.y);
    if (d < bestD) { bestD = d; best = s; }
  }
  if (state.boss) {
    const d = Math.hypot(state.boss.x - h.x, state.boss.y - h.y);
    if (d < bestD) { bestD = d; best = state.boss; }
  }
  return bestD < 130 ? best : null;
}

function doAction() {
  const h = state.hero;
  h.swing = 1;
  const foe = nearestStalker();
  if (foe) {
    const dmg = h.tool === 2 ? 24 : 18;
    foe.hp -= dmg;
    addFloat(state.floats, foe.x, foe.y - 70, `-${dmg}`, '#ffd76a');
    if (h.tool === 2) { h.energy = Math.max(0, h.energy - 7); audio.lance(); }
    else audio.cut();
    if (foe.hp <= 0) {
      if (foe.kind === 'boss') {
        state.boss = null;
        state.kills += 1;
        state.points += 200;
        toast('[VESSA COMMS] Rust Colossus down — the plain is quiet. For now.');
      } else {
        state.stalkers = state.stalkers.filter((s) => s !== foe);
        state.kills += 1;
        state.hostiles = Math.max(0, state.hostiles - 1);
        state.points += 40;
        state.inv.rust += 1;
        toast(`[VESSA COMMS] ${foe.name} driven off — +1 RUST, +40 pts`);
      }
    }
    return;
  }
  const node = nearestNode();
  if (node) {
    const kind = node.kind === 'glow' ? 'glow' : 'plate';
    state.inv[kind] += 3;
    state.inv.rust += 1;
    state.points += 6;
    addFloat(state.floats, node.x, node.y - 40, '+3 ' + kind.toUpperCase(), '#7dffb0');
    audio.cut();
    toast(`[VESSA COMMS] Harvested node — +3 ${kind.toUpperCase()}, +1 RUST`);
  }
}

function useRation() {
  if (state.inv.gel > 0) {
    state.inv.gel -= 1;
    state.hero.hunger = Math.min(100, state.hero.hunger + 42);
    state.hero.health = Math.min(100, state.hero.health + 22);
    audio.eat();
    toast('[VESSA COMMS] Rust-Gel Ration used — +42 Hunger, +22 HP');
  } else {
    toast('[VESSA COMMS] No rations — fabricate one from 2 GLOW + 1 RUST');
  }
}

function startNight() {
  state.phase = 'NIGHT';
  state.sky = 'night';
  state.hour = 19;
  state.stalkers = makeStalkers(4);
  state.boss = makeBoss();
  state.hostiles = 5;
  state.fabVisible = false;
  state.showTitle = false;
  state.timer = '00:37';
  audio.howl();
  toast('[VESSA COMMS] Seismic spike! Rust Colossus & night pack breaching base perimeter!');
}

function startStorm() {
  state.sky = 'storm';
  state.storm = true;
  state.fabVisible = true;
  state.fabOnline = true;
  state.timer = '01:03';
  toast('[VESSA COMMS] Ion storm rolling in — traps armed, fabricator online!');
}

function endDay() {
  state.points += 100 + state.kills * 40 + state.base.built * 25;
  state.day += 1;
  state.hour = 10.5;
  state.phase = 'DAY';
  state.sky = 'day';
  state.storm = false;
  state.stalkers = [];
  state.boss = null;
  state.hostiles = 0;
  state.fabVisible = true;
  state.fabOnline = false;
  state.timer = '00:29';
  state.hero.health = Math.min(100, state.hero.health + 15);
  audio.dawn();
  toast('[VESSA COMMS] Dawn over Vessa-4 — harvest again, build higher.');
}

function update(dt, t) {
  const h = state.hero;
  state.floats = updateFloats(state.floats, dt);
  if (h.swing > 0) h.swing = Math.max(0, h.swing - dt * 2.2);

  if (state.screen === 'title') {
    if (input.wasPressed('Enter') || input.mouse.clicked) {
      audio.ensure();
      state.screen = 'play';
      toast('[VESSA COMMS] Day 1 — harvest the glowing nodes before nightfall!');
    }
    return;
  }
  if (input.wasPressed('p')) { state.paused = !state.paused; return; }
  if (state.paused) return;
  if (input.wasPressed('m')) { state.audioOn = !audio.toggleMute(); toast(state.audioOn ? '[VESSA COMMS] Audio on' : '[VESSA COMMS] Audio off'); }
  if (input.wasPressed('e')) { state.fabVisible = !state.fabVisible; return; }
  if (input.wasPressed('q')) useRation();
  if (input.wasPressed('s')) { saveGame(1, state); toast('[VESSA COMMS] Saved to slot 1'); }
  for (let n = 1; n <= 8; n++) {
    if (input.wasPressed(String(n))) {
      if (n <= 3) h.tool = n;
      else toast(`[VESSA COMMS] Hotbar ${n} — ${HOTBAR[n - 1].kind === 'empty' ? 'empty slot' : HOTBAR[n - 1].name}`);
    }
  }
  if (state.fabVisible && input.mouse.clicked) {
    const mx = input.mouse.clickX, my = input.mouse.clickY;
    RECIPES.forEach((r, i) => {
      const x = 24, y = 168 + 82 + i * 50;
      if (mx >= x && mx <= x + 194 && my >= y && my <= y + 46) {
        const made = craft(state.inv, r.id);
        if (made) {
          audio.craft();
          if (r.id === 'wall') state.base.built = Math.min(6, state.base.built + 2);
          if (r.id === 'beacon') state.base.built = Math.min(6, state.base.built + 1);
          toast(`[VESSA COMMS] Fabricated ${made.name}`);
        } else toast(`[VESSA COMMS] Need more for ${r.name}`);
      }
    });
  }

  // Movement, clamped to the playable plain.
  const ax = input.axis();
  const len = Math.hypot(ax.x, ax.y) || 1;
  const moving = ax.x || ax.y;
  h.x = Math.max(40, Math.min(VIEW_W - 40, h.x + (ax.x / len) * h.speed * dt * (moving ? 1 : 0)));
  h.y = Math.max(330, Math.min(VIEW_H - 40, h.y + (ax.y / len) * h.speed * dt * (moving ? 1 : 0)));
  if (ax.x) h.dir = ax.x > 0 ? 1 : -1;
  if (input.mouse.clicked) { audio.ensure(); doAction(); }

  // Stalkers pace the base; the boss lumbers in.
  for (const s of state.stalkers) updateStalker(s, state.world.base, dt, t);
  if (state.boss) updateBoss(state.boss, dt, t);

  // Clock: day turns to night, night to storm, storm to dawn.
  state.elapsed += dt;
  state.hour += dt * 0.12;
  const mm = Math.floor(state.elapsed % 60);
  const ss = Math.floor((state.elapsed * 2) % 60);
  state.timer = `00:${String(29 + Math.floor(state.elapsed / 60)).padStart(2, '0')}`;
  if (state.phase === 'DAY' && state.hour >= 19) startNight();
  else if (state.phase === 'NIGHT' && !state.storm && state.hour >= 22) startStorm();
  else if (state.hour >= 29) { state.hour = 6.2; endDay(); }

  // Drains: hunger always, thermal at night, energy on lance fire.
  h.hunger = Math.max(0, h.hunger - dt * 0.3);
  if (state.phase === 'NIGHT') {
    h.thermal = Math.max(0, h.thermal - dt * (state.storm ? 1.6 : 0.8));
    h.energy = Math.min(100, h.energy + dt * 1.5);
    for (const s of state.stalkers) {
      if (s.dist < 90 && s.mood === 'LUNGING') {
        h.health = Math.max(0, h.health - 8);
        h.hurt = 1;
        s.mood = 'RETREATING';
        addFloat(state.floats, h.x, h.y - 80, '-8', '#ff5a5a');
        audio.hurt();
        toast(`[VESSA COMMS] ${s.name} bit Ryn! — drive the pack back`);
      }
    }
    if (state.boss && Math.hypot(state.boss.x - h.x, state.boss.y - h.y) < 110) {
      h.health = Math.max(0, h.health - 12);
      addFloat(state.floats, h.x, h.y - 80, '-12', '#ff5a5a');
      audio.hurt();
    }
    if (h.health <= 0) {
      Object.assign(state, newState());
      state.screen = 'title';
      toast('[VESSA COMMS] Ryn fell — the plain keeps its stalkers. Press Enter to try again.');
    }
  }
  if (h.hurt > 0) h.hurt = Math.max(0, h.hurt - dt);
}

let last = performance.now();
let elapsed = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  if (!shotMode) update(dt, elapsed);
  else {
    // Shot mode: the scene lives (stalkers pace, boss lumbers) but no
    // rules run and damage floats stay frozen at their staged spots, so
    // the capture is the staged composition.
    for (const s of state.stalkers) updateStalker(s, state.world.base, dt, elapsed);
    if (state.boss) updateBoss(state.boss, dt, elapsed);
    state.hero.swing = Math.max(0, state.hero.swing - dt * 0.2);
  }
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawScene(ctx, state, elapsed);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
