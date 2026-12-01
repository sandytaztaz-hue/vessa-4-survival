// main.js — boot and render loop for Vessa-4. One renderer draws live play and
// the four screenshot scenes; the scene comes from ?shot=N&still=1 in the address.

import { newGameState } from './world.js';
import { buildShot } from './scenes.js';
import { update, createInput, bindInput } from './logic.js';
import {
  W, H, PALETTES,
  drawGroundTop, drawNodeTop, drawStructureTop, drawHeroTop, drawCreatureTop,
  drawSideSky, drawSideGround, drawHeroSide, drawColossusSide, drawCreatureSide,
  drawStructureSide, drawAegisDome, drawBolt, drawLightning, drawFloats, pill, glow,
} from './render.js';
import {
  drawStats, drawBanner, drawBossBar, drawRadar, drawObjectives,
  drawFabricator, drawHotbar, drawComms, drawControls, drawResults,
} from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotNum = Number(params.get('shot') || 0);
const still = params.get('still') === '1';

let state;
let input = null;
if (shotNum >= 1 && shotNum <= 4) {
  state = buildShot(shotNum);
} else {
  state = newGameState();
  state.cam = { cx: state.hero.x, cy: state.hero.y, scale: 0.85 };
  state.phaseText = 'DAY 1 · SAFE HARVEST';
  input = createInput();
  bindInput(canvas, input, state);
  window.addEventListener('error', () => {});
}

// Deterministic embers / dust motes for side scenes (seeded positions).
function embers(ctx, seed, count) {
  let a = seed;
  const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  for (let i = 0; i < count; i++) {
    const x = rnd() * W, y = 120 + rnd() * 480;
    const r = 1 + rnd() * 2.5;
    ctx.fillStyle = i % 3 ? 'rgba(255,180,90,0.75)' : 'rgba(190,220,215,0.6)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
}

function rain(ctx, t) {
  ctx.strokeStyle = 'rgba(200,180,255,0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 70; i++) {
    const x = ((i * 173 + t * 220) % 1400) - 60;
    const y = (i * 97 + t * 520) % 720;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 14, y + 26); ctx.stroke();
  }
}

function drawTopScene(s) {
  const pal = s.phase === 'night' || s.phase === 'storm' ? PALETTES.night : PALETTES.dusk;
  const cam = s.cam;
  drawGroundTop(ctx, s, cam, pal);
  // ground fog wash
  ctx.fillStyle = pal.fog;
  ctx.fillRect(0, 0, W, H);
  // nodes, structures, creatures, hero — painter's order
  const vis = (wx, wy) => {
    const x = (wx - cam.cx) * cam.scale + W / 2;
    const y = (wy - cam.cy) * cam.scale + H / 2;
    return x > -120 && x < W + 120 && y > -120 && y < H + 120;
  };
  for (const n of s.nodes) if (vis(n.x, n.y)) drawNodeTop(ctx, s, cam, n);
  for (const st of s.structures) if (vis(st.x, st.y)) drawStructureTop(ctx, s, cam, st);
  for (const c of s.creatures) if (vis(c.x, c.y)) drawCreatureTop(ctx, s, cam, c);
  if (s.boss && vis(s.boss.x, s.boss.y)) {
    pill(ctx, 'RUST COLOSSUS — ' + s.boss.hp + ' HP', (s.boss.x - cam.cx) * cam.scale + W / 2, (s.boss.y - cam.cy) * cam.scale + H / 2 - 60, { size: 12, border: 'rgba(255,90,34,0.7)' });
  }
  drawHeroTop(ctx, s, cam, s.hero);
  // turret bolts
  for (const b of s.bolts) {
    const x1 = (b.x1 - cam.cx) * cam.scale + W / 2, y1 = (b.y1 - cam.cy) * cam.scale + H / 2;
    const x2 = (b.x2 - cam.cx) * cam.scale + W / 2, y2 = (b.y2 - cam.cy) * cam.scale + H / 2;
    drawBolt(ctx, x1, y1, x2, y2);
  }
  drawFloats(ctx, s, cam);
}

function drawSideScene(s) {
  const side = s.side;
  const pal = PALETTES[side.palette || 'night'];
  drawSideSky(ctx, pal, side.moon.x, side.moon.y, side.moon.r);
  drawSideGround(ctx, pal, side.horizonY);
  const gy = side.horizonY + 200;
  // lightning + rain for the storm
  if (side.lightning) for (const L of side.lightning) drawLightning(ctx, L.x, 40, side.horizonY + 60);
  if (side.rain) rain(ctx, s.t || 0);
  // structures along the perimeter (labels sit ABOVE each structure in side
  // view, clear of the hotbar at the bottom; walls carry no label here)
  if (side.walls) for (const w of side.walls) drawStructureSide(ctx, { kind: 'wall', label: null }, w.x, gy, w.scale || 1);
  if (side.shelter) drawStructureSide(ctx, { kind: 'shelter', label: null }, side.shelter.x, gy, 1);
  if (side.aegis) drawAegisDome(ctx, side.aegis.cx, side.aegis.gy, side.aegis.r);
  // shelter label after the dome so the dome wash never covers it
  if (side.shelter) pill(ctx, 'BASE SHELTER', side.shelter.x - 140, gy - 100, { size: 10 });
  if (side.turrets) for (const t of side.turrets) {
    drawStructureSide(ctx, { kind: 'turret', aim: t.aim }, t.x, gy, 1);
    if (t.boltTo) drawBolt(ctx, t.x + 20, gy - 30, t.boltTo.x, t.boltTo.y);
  }
  if (side.traps) for (const tr of side.traps) drawStructureSide(ctx, { kind: 'trap', sparking: tr.sparking }, tr.x, gy, 1);
  if (side.beacons) for (const b of side.beacons) drawStructureSide(ctx, { kind: 'beacon' }, b.x, gy, 1);
  if (side.crates) for (const c of side.crates) drawStructureSide(ctx, { kind: 'crates' }, c.x, gy, 1);
  // creatures
  for (const c of s.creatures || []) {
    drawCreatureSide(ctx, c, c.x, c.y === 640 ? gy : c.y, c.sideScale || 1);
  }
  // hero + lance bolt
  if (side.hero) {
    drawHeroSide(ctx, side.hero.x, side.hero.y === 640 ? gy : side.hero.y, side.hero);
    if (side.bolt) drawBolt(ctx, side.bolt.x1, side.bolt.y1, side.bolt.x2, side.bolt.y2);
  }
  // the colossus, when present
  if (side.colossus) {
    drawColossusSide(ctx, side.colossus.x, side.colossus.y, side.colossus.scale, { armDown: side.colossus.armDown });
  }
  if (side.embers) embers(ctx, 991, 26);
  drawFloats(ctx, s, { cx: 0, cy: 0, scale: 1 });
}

function drawFrame(s) {
  ctx.clearRect(0, 0, W, H);
  if (s.camera === 'results') {
    drawResults(ctx, s);
    return;
  }
  if (s.camera === 'side') {
    drawSideScene(s);
  } else {
    drawTopScene(s);
  }
  // HUD per scene
  const shot = s.shot || 0;
  if (shot === 2) {
    drawStats(ctx, s);
    drawBanner(ctx, s);
    if (s.boss) drawBossBar(ctx, s.boss);
    drawHotbar(ctx, s);
    drawComms(ctx, s);
    drawControls(ctx, s);
    return;
  }
  drawStats(ctx, s);
  drawBanner(ctx, s);
  if (shot !== 1) {
    // live play and shot 3 get the radar; shot 1 has objectives under it too
  }
  drawRadar(ctx, s);
  if (shot === 1) drawObjectives(ctx, s);
  if (shot === 3 || s.mode === 'play') {
    if (s.fabOpen) drawFabricator(ctx, s);
    else if (shot === 3) drawFabricator(ctx, s);
  } else {
    drawFabricator(ctx, s);
  }
  if (s.boss && s.mode === 'play') drawBossBar(ctx, s.boss);
  drawHotbar(ctx, s);
  drawComms(ctx, s);
  drawControls(ctx, s);
  if (s.paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 34px Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED — press P to resume', W / 2, H / 2);
  }
}

function frame(now) {
  if (still) {
    drawFrame(state);
    return;
  }
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  if (state.mode === 'play' && input) update(state, dt, input);
  else if (state.mode === 'shot') {
    for (const f of state.floats || []) f.t += dt * 0.2;
    state.t += dt * 0.05;
  }
  drawFrame(state);
  requestAnimationFrame(frame);
}

if (still) {
  drawFrame(state);
  window.__vessaReady = true;
} else {
  requestAnimationFrame(frame);
  window.__vessaReady = true;
}
