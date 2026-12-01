// logic.js — live-play update: movement, harvest, combat, building, crafting,
// the day → night → storm → results rhythm, and mouse/keyboard input.

import { WORLD_W, WORLD_H, CREATURES, BOSS, RECIPES, HOTBAR, addFloat, addToast, canAfford, payCost, fmtTime } from './world.js';
import { sfx, ambience } from './audio.js';

const DAY_LEN = 60, NIGHT_LEN = 60, STORM_LEN = 30;

export function createInput() {
  return {
    keys: {},
    mouseX: 0, mouseY: 0, mouseDown: false,
    clicked: null, // {x, y} consumed by update
    wheel: 0,
  };
}

export function bindInput(canvas, input, s) {
  window.addEventListener('keydown', (e) => {
    input.keys[e.key.toLowerCase()] = true;
    if (e.key === ' ') e.preventDefault();
    handleKeyPress(s, e.key.toLowerCase(), input);
  });
  window.addEventListener('keyup', (e) => { input.keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (1280 / r.width);
    input.mouseY = (e.clientY - r.top) * (720 / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    input.mouseDown = true;
    const r = canvas.getBoundingClientRect();
    input.clicked = {
      x: (e.clientX - r.left) * (1280 / r.width),
      y: (e.clientY - r.top) * (720 / r.height),
    };
    ambience.start();
    sfx.ensure();
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

function handleKeyPress(s, key, input) {
  if (s.mode !== 'play') return;
  if (key === 'p') { s.paused = !s.paused; return; }
  if (key === 'm') { s.muted = !s.muted; sfx.muted = s.muted; return; }
  if (s.paused) return;
  if (key === 'c') { s.fabOpen = !s.fabOpen; return; }
  if (key >= '1' && key <= '8') { s.selected = Number(key) - 1; return; }
  if (key === 'e') { tryInteract(s); return; }
  if (key === 'f') { tryBuild(s, input); return; }
  if (key === 'enter' && s.phase === 'results') { s.fabOpen = true; s.phase = 'day'; s.phaseT = 0; return; }
}

// Harvest the nearest node within reach, or use the selected tool.
export function tryInteract(s) {
  const hero = s.hero;
  const sel = HOTBAR[s.selected];
  if (sel.id === 'gel') {
    if (s.res.glow >= 1 && s.bars.health < 100) {
      s.res.glow -= 1;
      s.bars.health = Math.min(100, s.bars.health + 25);
      s.bars.hunger = Math.min(100, s.bars.hunger + 42);
      addToast(s, 'Rust-Gel eaten — +25 HP, +42 Hunger');
      sfx.craft();
    }
    return;
  }
  if (sel.id === 'lance') { fireLance(s); return; }
  if (sel.id === 'aegis') { s.aegis = !s.aegis; addToast(s, s.aegis ? 'Aegis Field raised' : 'Aegis Field lowered'); return; }
  // Cutter: harvest nearest node in 70 world units.
  let best = null, bestD = 80;
  for (const n of s.nodes) {
    const d = Math.hypot(n.x - hero.x, n.y - hero.y);
    if (d < bestD) { best = n; bestD = d; }
  }
  if (!best) {
    // No node: swing at a nearby stalker.
    for (const c of s.creatures) {
      if (Math.hypot(c.x - hero.x, c.y - hero.y) < 70) {
        c.hp -= 12;
        addFloat(s, c.x, c.y - 30, '-12', '#ffe9a8');
        sfx.hit();
        if (c.hp <= 0) killCreature(s, c);
        return;
      }
    }
    return;
  }
  hero.swing = 1;
  hero.angle = Math.atan2(best.y - hero.y, best.x - hero.x);
  best.hp -= 1;
  if (best.hp <= 0) {
    const gain = best.amount;
    if (best.kind === 'rust') s.res.rust += gain;
    if (best.kind === 'plate') s.res.plate += gain;
    if (best.kind === 'glow') s.res.glow += gain;
    addFloat(s, best.x, best.y - 20, '+' + gain + ' ' + best.kind.toUpperCase(), '#7be07b');
    addToast(s, 'Salvaged +' + gain + ' ' + best.kind.toUpperCase());
    sfx.pickup();
    // respawn a fresh node elsewhere
    best.x = 200 + Math.random() * (WORLD_W - 400);
    best.y = 200 + Math.random() * (WORLD_H - 400);
    best.hp = 3;
    s.objectives[0].done = Math.min(8, s.objectives[0].done + 1);
  }
}

export function fireLance(s) {
  if (s.bars.energy < 7) { addToast(s, 'Suit energy too low for the lance'); return; }
  s.bars.energy -= 7;
  s.hero.firing = 0.2;
  const hero = s.hero;
  let best = null, bestD = 520;
  const targets = [...s.creatures];
  if (s.boss) targets.push(s.boss);
  for (const c of targets) {
    const d = Math.hypot(c.x - hero.x, c.y - hero.y);
    if (d < bestD) { best = c; bestD = d; }
  }
  if (best) {
    const dmg = 24;
    best.hp -= dmg;
    addFloat(s, best.x, best.y - 30, '-' + dmg, '#8ef2ff');
    s.bolts.push({ x1: hero.x, y1: hero.y, x2: best.x, y2: best.y, t: 0 });
    sfx.hit();
    if (best.hp <= 0) {
      if (best === s.boss) { addToast(s, 'RUST COLOSSUS driven off! +300 pts'); s.score += 300; s.boss = null; }
      else killCreature(s, best);
    }
  } else {
    const a = hero.angle;
    s.bolts.push({ x1: hero.x, y1: hero.y, x2: hero.x + Math.cos(a) * 380, y2: hero.y + Math.sin(a) * 380, t: 0 });
    sfx.hit();
  }
}

function killCreature(s, c) {
  s.creatures = s.creatures.filter((x) => x !== c);
  s.kills += 1;
  s.score += 40;
  s.scoreNight += 40;
  addToast(s, c.def.name + ' driven off! +40 pts');
  sfx.alarm();
}

export function tryBuild(s, input) {
  const sel = HOTBAR[s.selected];
  if (sel.kind !== 'build') { addToast(s, 'Select a buildable slot (5 Wall, 6 Beacon) then press F'); return; }
  if (!canAfford(s, sel.cost)) { addToast(s, 'Not enough resources for ' + sel.name); return; }
  const cam = s.cam;
  const wx = (input.mouseX - 640) / cam.scale + cam.cx;
  const wy = (input.mouseY - 360) / cam.scale + cam.cy;
  if (wx < 60 || wy < 60 || wx > WORLD_W - 60 || wy > WORLD_H - 60) return;
  payCost(s, sel.cost);
  const kind = sel.id === 'wall' ? 'wall' : 'beacon';
  s.structures.push({ kind, x: wx, y: wy, hp: kind === 'wall' ? 60 : 40, label: kind === 'wall' ? 'PLATE WALL' : 'EMBER BEACON', rot: 0 });
  s.built += 1;
  addToast(s, sel.name + ' built');
  addFloat(s, wx, wy - 20, sel.name.toUpperCase() + ' BUILT', '#7be07b');
  sfx.build();
}

function craftRecipe(s, idx) {
  const r = RECIPES[idx];
  if (!r || !canAfford(s, r.cost)) { addToast(s, 'Not enough resources for ' + r.name); return; }
  payCost(s, r.cost);
  if (r.id === 'gel') { s.bars.health = Math.min(100, s.bars.health + 25); s.bars.hunger = Math.min(100, s.bars.hunger + 42); }
  if (r.id === 'stew') { s.bars.thermal = Math.min(100, s.bars.thermal + 45); s.bars.hunger = Math.min(100, s.bars.hunger + 65); }
  if (r.id === 'patch') { for (const st of s.structures) st.hp = Math.min(100, st.hp + 40); }
  if (r.id === 'wall') {
    s.structures.push({ kind: 'wall', x: s.hero.x + 60, y: s.hero.y + 40, hp: 60, label: 'PLATE WALL', rot: 0 });
    s.structures.push({ kind: 'wall', x: s.hero.x + 60, y: s.hero.y - 40, hp: 60, label: 'PLATE WALL', rot: 0 });
    s.built += 2;
  }
  if (r.id === 'beacon') {
    s.structures.push({ kind: 'beacon', x: s.hero.x + 70, y: s.hero.y, hp: 40, label: 'EMBER BEACON' });
    s.built += 1;
  }
  addToast(s, r.name + ' crafted — ' + r.effect);
  sfx.craft();
}

// Mouse clicks: fabricator recipes, hotbar slots, world interaction.
function handleClick(s, input) {
  const c = input.clicked;
  if (!c) return;
  input.clicked = null;
  if (s.fabOpen) {
    // fabricator panel: x 14..282, recipes at y 212+i*54, height 48
    for (let i = 0; i < 5; i++) {
      const ry = 150 + 62 + i * 54;
      if (c.x >= 22 && c.x <= 274 && c.y >= ry && c.y <= ry + 48) { craftRecipe(s, i); return; }
    }
  }
  // hotbar: y 642..700, slots from x0
  const slot = 58, gap = 6, total = 8 * slot + 7 * gap;
  const x0 = 640 - total / 2;
  if (c.y >= 642 && c.y <= 700) {
    for (let i = 0; i < 8; i++) {
      const sx = x0 + i * (slot + gap);
      if (c.x >= sx && c.x <= sx + slot) { s.selected = i; return; }
    }
  }
  // world click: harvest / fire toward the point
  const cam = s.cam;
  const wx = (c.x - 640) / cam.scale + cam.cx;
  const wy = (c.y - 360) / cam.scale + cam.cy;
  s.hero.angle = Math.atan2(wy - s.hero.y, wx - s.hero.x);
  tryInteract(s);
}

function spawnStalker(s, kind) {
  const a = Math.random() * Math.PI * 2;
  const r = 700 + Math.random() * 200;
  const x = Math.max(80, Math.min(WORLD_W - 80, s.hero.x + Math.cos(a) * r));
  const y = Math.max(80, Math.min(WORLD_H - 80, s.hero.y + Math.sin(a) * r));
  const def = CREATURES[kind];
  s.creatures.push({
    kind, def, x, y, hp: def.hp,
    angle: Math.atan2(s.hero.y - y, s.hero.x - x),
    state: def.states[0], dist: Math.round(r / 50),
    speed: def.speed,
  });
  s.hostiles = s.creatures.length + (s.boss ? 1 : 0);
}

export function update(s, dt, input) {
  if (s.mode !== 'play') return;
  if (s.paused) { handleClick(s, input); return; }
  s.t += dt;
  s.phaseT += dt;
  handleClick(s, input);

  // Phase rhythm.
  if (s.phase === 'day' && s.phaseT >= DAY_LEN) {
    s.phase = 'night'; s.phaseT = 0;
    s.weather = 'CLEAR SKY';
    s.comms = 'Night falls — the pack is hunting. Hold the base!';
    sfx.alarm();
    spawnStalker(s, 'dustjaw'); spawnStalker(s, 'mara');
  } else if (s.phase === 'night' && s.phaseT >= NIGHT_LEN) {
    s.phase = 'storm'; s.phaseT = 0;
    s.weather = 'ION STORM';
    s.comms = 'Ion storm active — stay near Ember Beacons & Pulse Turrets!';
    sfx.storm();
    spawnStalker(s, 'redpaw'); spawnStalker(s, 'ash');
    if (!s.boss) {
      s.boss = { ...BOSS, x: s.hero.x + 800, y: s.hero.y - 300, hp: 175, angle: Math.PI };
      s.hostiles = s.creatures.length + 1;
    }
  } else if (s.phase === 'storm' && s.phaseT >= STORM_LEN) {
    s.phase = 'results'; s.phaseT = 0;
    const standing = s.structures.length;
    s.results = {
      scoreNight: s.scoreNight, score: s.score + 200, drivenOff: s.kills + 2, kills: s.kills,
      rust: s.res.rust + 12, plate: s.res.plate + 5, glow: s.res.glow + 4,
      structures: standing, structuresBuilt: s.built,
      baseIntegrity: Math.max(0.3, s.structures[0] ? s.structures[0].hp / 100 : 0.8),
      suitEnergy: s.bars.energy / 100,
      beaconGrid: s.structures.filter((x) => x.kind === 'beacon').length + ' warm',
      nightScores: [120, 210, s.scoreNight],
    };
    s.objectives[2].done = 1;
    s.score += 200;
    return;
  }

  // Timer text.
  const total = s.phase === 'day' ? DAY_LEN - s.phaseT : s.phase === 'night' ? NIGHT_LEN - s.phaseT : STORM_LEN - s.phaseT;
  s.timer = fmtTime(Math.max(0, total));
  s.phaseText = s.phase === 'day' ? 'DAY 1 · SAFE HARVEST' : 'NIGHT 1 · RUSTMOON HUNT';

  // Hero movement.
  const k = input.keys;
  let mx = 0, my = 0;
  if (k['w'] || k['arrowup']) my -= 1;
  if (k['s'] || k['arrowdown']) my += 1;
  if (k['a'] || k['arrowleft']) mx -= 1;
  if (k['d'] || k['arrowright']) mx += 1;
  const hero = s.hero;
  hero.moving = mx !== 0 || my !== 0;
  if (hero.moving) {
    const len = Math.hypot(mx, my);
    const sp = 210 * dt;
    hero.x = Math.max(40, Math.min(WORLD_W - 40, hero.x + (mx / len) * sp));
    hero.y = Math.max(40, Math.min(WORLD_H - 40, hero.y + (my / len) * sp));
    hero.angle = Math.atan2(my, mx);
  }
  if (hero.swing > 0) hero.swing = Math.max(0, hero.swing - dt * 3);
  if (hero.firing > 0) hero.firing -= dt;

  // Drains: hunger and warmth fall; storm drains warmth faster.
  s.bars.hunger = Math.max(0, s.bars.hunger - dt * 0.12);
  s.bars.thermal = Math.max(0, s.bars.thermal - dt * (s.phase === 'storm' ? 0.9 : 0.25));
  s.bars.energy = Math.min(100, s.bars.energy + dt * 1.5);
  if (s.bars.hunger <= 0) s.bars.health = Math.max(0, s.bars.health - dt * 1.5);
  if (s.bars.thermal <= 0) s.bars.health = Math.max(0, s.bars.health - dt * 2);

  // Beacons slow nearby stalkers and warm the hero.
  const beacons = s.structures.filter((x) => x.kind === 'beacon');
  for (const b of beacons) {
    if (Math.hypot(b.x - hero.x, b.y - hero.y) < 200) s.bars.thermal = Math.min(100, s.bars.thermal + dt * 2);
  }

  // Creatures hunt the hero and the base.
  for (const c of [...s.creatures]) {
    const target = Math.random() < 0.7 ? hero : (s.structures[0] || hero);
    const dx = target.x - c.x, dy = target.y - c.y;
    const d = Math.hypot(dx, dy) || 1;
    let sp = c.speed;
    for (const b of beacons) if (Math.hypot(b.x - c.x, b.y - c.y) < 200) sp *= 0.55;
    c.angle = Math.atan2(dy, dx);
    c.dist = Math.round(d / 50);
    if (d > 46) {
      c.x += (dx / d) * sp * dt;
      c.y += (dy / d) * sp * dt;
      c.state = c.def.states[0];
    } else {
      // attack
      c.state = c.def.states[c.def.states.length - 1];
      if (target === hero) {
        const dmg = s.aegis ? 2 : 9;
        s.bars.health = Math.max(0, s.bars.health - dmg * dt);
        if (Math.random() < dt * 0.5) addFloat(s, hero.x, hero.y - 30, '-' + Math.round(dmg), '#ff7a6a');
      } else {
        target.hp -= 14 * dt;
        if (target.hp <= 0) {
          s.structures = s.structures.filter((x) => x !== target);
          addToast(s, target.label + ' destroyed!');
          sfx.alarm();
        }
      }
    }
    // shock traps trigger
    for (const tr of s.structures.filter((x) => x.kind === 'trap')) {
      if (Math.hypot(tr.x - c.x, tr.y - c.y) < 46) {
        tr.sparking = true;
        c.hp -= 16;
        addFloat(s, c.x, c.y - 30, '-16 SHOCK TRAP', '#cfe9ff');
        sfx.hit();
        if (c.hp <= 0) killCreature(s, c);
        break;
      }
    }
  }

  // Turrets auto-fire at the nearest stalker.
  for (const t of s.structures.filter((x) => x.kind === 'turret')) {
    t.cool = (t.cool || 0) - dt;
    let best = null, bestD = 340;
    for (const c of s.creatures) {
      const d = Math.hypot(c.x - t.x, c.y - t.y);
      if (d < bestD) { best = c; bestD = d; }
    }
    if (best && t.cool <= 0) {
      t.cool = 1.2;
      t.aim = Math.atan2(best.y - t.y, best.x - t.x);
      best.hp -= 19;
      s.bolts.push({ x1: t.x, y1: t.y, x2: best.x, y2: best.y, t: 0 });
      addFloat(s, best.x, best.y - 30, '-19 TURRET', '#8ef2ff');
      sfx.hit();
      if (best.hp <= 0) killCreature(s, best);
    }
  }

  // The boss lumbers toward the base.
  if (s.boss) {
    const b = s.boss;
    const dx = s.hero.x - b.x, dy = s.hero.y - b.y;
    const d = Math.hypot(dx, dy) || 1;
    b.angle = Math.atan2(dy, dx);
    if (d > 120) { b.x += (dx / d) * 26 * dt; b.y += (dy / d) * 26 * dt; }
  }

  // Floats, bolts, toast age out.
  for (const f of s.floats) f.t += dt;
  s.floats = s.floats.filter((f) => f.t < 1.4);
  for (const b of s.bolts) b.t += dt;
  s.bolts = s.bolts.filter((b) => b.t < 0.25);
  if (s.toastT > 0) s.toastT -= dt;
  if (s.toastT <= 0) s.toast = '';
  for (const tr of s.structures) if (tr.kind === 'trap' && tr.sparking) tr.sparking = false;

  // Camera follows the hero.
  s.cam = s.cam || { cx: hero.x, cy: hero.y, scale: 0.85 };
  s.cam.cx += (hero.x - s.cam.cx) * Math.min(1, dt * 4);
  s.cam.cy += (hero.y - s.cam.cy) * Math.min(1, dt * 4);
  s.cam.scale = 0.85;
}
