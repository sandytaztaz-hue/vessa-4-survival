// Vessa-4 — renderer (part 1): the moon plain, the giant pale moon, the
// glowing nodes, the built base, Ryn, the stalkers and the boss. Shaded
// 3D-style art: layered ridges, long shadows, cyan glow falloff, dust.
// Drawn art only, never emoji. HUD lives in part 2 of this file.

import { VIEW_W, VIEW_H, PALETTE, RESOURCES } from './config.js';
import { phaseFor } from './world.js';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = `rgba(8, 14, 20, ${alpha ?? 0.82})`;
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 180, 200, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

export function text(ctx, s, x, y, size, color, align, bold) {
  ctx.fillStyle = color || '#f4ead2';
  ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

export function label(ctx, s, x, y, color) {
  ctx.font = 'bold 11px Georgia, serif';
  const w = ctx.measureText(s).width + 12;
  ctx.fillStyle = 'rgba(8, 12, 18, 0.75)';
  rr(ctx, x - w / 2, y - 15, w, 17, 8);
  ctx.fill();
  ctx.fillStyle = color || '#ffe9b0';
  ctx.textAlign = 'center';
  ctx.fillText(s, x, y - 3);
}

// ---- sky, moon, ground -----------------------------------------------------

function drawSky(ctx, state, t) {
  const sky = state.sky;
  const skies = {
    day: [PALETTE.dayTop, PALETTE.dayMid, PALETTE.dayLow],
    night: [PALETTE.nightTop, PALETTE.nightMid, PALETTE.nightLow],
    storm: [PALETTE.stormTop, PALETTE.stormMid, PALETTE.stormLow],
  };
  const [top, mid, low] = skies[sky];
  const g = ctx.createLinearGradient(0, 0, 0, 340);
  g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, 350);
  // Stars at night and in the storm.
  if (sky !== 'day') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 46; i++) {
      const sx = (i * 137.5) % 1280, sy = (i * 89.3) % 200;
      ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 0.8 + i));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // The giant pale moon, dominating the sky center.
  const m = state.world.moon;
  const glow = ctx.createRadialGradient(m.x, m.y, m.r * 0.4, m.x, m.y, m.r * 1.7);
  glow.addColorStop(0, sky === 'storm' ? 'rgba(255, 190, 200, 0.28)' : 'rgba(230, 235, 225, 0.30)');
  glow.addColorStop(1, 'rgba(230, 235, 225, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 1.7, 0, Math.PI * 2); ctx.fill();
  const mg = ctx.createRadialGradient(m.x - 40, m.y - 50, 20, m.x, m.y, m.r);
  mg.addColorStop(0, sky === 'day' ? '#f2ecdc' : sky === 'storm' ? '#e8c4c8' : '#dfe8ea');
  mg.addColorStop(1, sky === 'day' ? '#cfc4a8' : sky === 'storm' ? '#b08a92' : '#aebfc4');
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
  // Moon craters.
  ctx.fillStyle = 'rgba(120, 110, 95, 0.35)';
  for (const [cx, cy, cr] of [[-50, -30, 18], [30, 20, 24], [-10, 50, 12], [60, -50, 14], [-70, 40, 10]]) {
    ctx.beginPath(); ctx.arc(m.x + cx, m.y + cy, cr, 0, Math.PI * 2); ctx.fill();
  }
  // Storm lightning.
  if (sky === 'storm') {
    const bolts = [[300, 0, 330, 90, 310, 170, 345, 260], [980, 0, 950, 110, 975, 200, 940, 300]];
    for (const b of bolts) {
      ctx.strokeStyle = 'rgba(255, 220, 230, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b[0], b[1]);
      for (let i = 2; i < b.length; i += 2) ctx.lineTo(b[i], b[i + 1]);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 150, 180, 0.35)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(b[0], b[1]);
      for (let i = 2; i < b.length; i += 2) ctx.lineTo(b[i], b[i + 1]);
      ctx.stroke();
    }
  }
}

function drawRidges(ctx, state) {
  const sky = state.sky;
  const cols = sky === 'day' ? ['#a8906c', '#8a7452'] : sky === 'storm' ? ['#5e2a40', '#4a2032'] : ['#16283a', '#0f1e2c'];
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = cols[i];
    ctx.beginPath();
    ctx.moveTo(0, 330);
    for (let x = 0; x <= 1280; x += 40) ctx.lineTo(x, 300 + i * 14 + Math.sin(x * 0.008 + i * 5) * 14);
    ctx.lineTo(1280, 330);
    ctx.closePath();
    ctx.fill();
  }
}

function drawGround(ctx, state) {
  const sky = state.sky;
  const g = ctx.createLinearGradient(0, 300, 0, 720);
  if (sky === 'day') { g.addColorStop(0, '#a8906c'); g.addColorStop(1, '#6e5c42'); }
  else if (sky === 'storm') { g.addColorStop(0, '#5e3444'); g.addColorStop(1, '#33202e'); }
  else { g.addColorStop(0, '#24343f'); g.addColorStop(1, '#101c24'); }
  ctx.fillStyle = g;
  ctx.fillRect(0, 300, VIEW_W, 420);
  // Craters.
  for (const c of state.world.craters) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r, c.r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r, c.r * 0.42, 0, Math.PI, Math.PI * 2); ctx.stroke();
  }
  // Scattered rocks with shaded tops.
  for (const r of state.world.rocks) {
    ctx.fillStyle = sky === 'day' ? '#7d6a50' : '#2a3640';
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.ellipse(r.x - r.r * 0.3, r.y - r.r * 0.25, r.r * 0.4, r.r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Wind ripples on the sand.
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 26; i++) {
    const y = 340 + ((i * 97) % 360);
    const x = (i * 211) % 1200;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 40, y + 5, x + 80, y);
    ctx.stroke();
  }
}

function drawNodes(ctx, state, t) {
  for (const n of state.world.nodes) {
    // Glow halo.
    const glow = ctx.createRadialGradient(n.x, n.y - 12, 2, n.x, n.y - 12, 46 * n.s);
    glow.addColorStop(0, 'rgba(125, 255, 176, 0.4)');
    glow.addColorStop(1, 'rgba(125, 255, 176, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(n.x, n.y - 12, 46 * n.s, 0, Math.PI * 2); ctx.fill();
    if (n.kind === 'glow') {
      // Mushroom-like glowing cluster: stems + caps.
      for (const [dx, h] of [[-14, 16], [0, 24], [13, 15]]) {
        ctx.fillStyle = '#cfe8d8';
        ctx.fillRect(n.x + dx * n.s - 2, n.y - h * n.s, 4, h * n.s);
        ctx.fillStyle = '#7dffb0';
        ctx.beginPath();
        ctx.arc(n.x + dx * n.s, n.y - h * n.s, 8 * n.s, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath(); ctx.arc(n.x + dx * n.s - 3, n.y - h * n.s - 3, 2, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // Crystal shards.
      ctx.fillStyle = '#9ff5ff';
      for (const [dx, h, w] of [[-10, 22, 7], [2, 30, 8], [12, 18, 6]]) {
        ctx.beginPath();
        ctx.moveTo(n.x + dx * n.s - w, n.y);
        ctx.lineTo(n.x + dx * n.s, n.y - h * n.s);
        ctx.lineTo(n.x + dx * n.s + w, n.y);
        ctx.closePath(); ctx.fill();
      }
    }
  }
}

// ---- base --------------------------------------------------------------------

function drawBase(ctx, state, t) {
  const b = state.base;
  const sh = b.shelter;
  // Shelter: dark curved-roof hab, ribbed panels, cyan strip light.
  const sg = ctx.createLinearGradient(sh.x, sh.y - 70, sh.x, sh.y + 20);
  sg.addColorStop(0, '#3a4550'); sg.addColorStop(1, '#141a20');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.moveTo(sh.x - sh.w / 2, sh.y + 10);
  ctx.lineTo(sh.x - sh.w / 2, sh.y - 30);
  ctx.quadraticCurveTo(sh.x, sh.y - 85, sh.x + sh.w / 2, sh.y - 30);
  ctx.lineTo(sh.x + sh.w / 2, sh.y + 10);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(sh.x + i * 28, sh.y - 62 + Math.abs(i) * 8);
    ctx.lineTo(sh.x + i * 28, sh.y + 8);
    ctx.stroke();
  }
  ctx.fillStyle = '#37e0c8';
  ctx.fillRect(sh.x - 50, sh.y - 22, 100, 4);
  ctx.fillStyle = 'rgba(55, 224, 200, 0.25)';
  ctx.fillRect(sh.x - 50, sh.y - 26, 100, 12);
  // Walls: plate panels with cyan edge lights.
  for (const w of b.walls) {
    ctx.fillStyle = '#2c3844';
    ctx.fillRect(w.x - 34, w.y - 44, 68, 44);
    ctx.strokeStyle = '#37e0c8'; ctx.lineWidth = 2;
    ctx.strokeRect(w.x - 34, w.y - 44, 68, 44);
    ctx.fillStyle = '#37e0c8';
    ctx.fillRect(w.x - 34, w.y - 46, 68, 3);
  }
  // Turrets: dark boxes, cyan barrels, glow.
  for (const tu of b.turrets) {
    ctx.fillStyle = '#222e38';
    ctx.fillRect(tu.x - 16, tu.y - 26, 32, 26);
    ctx.strokeStyle = '#37e0c8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(tu.x, tu.y - 26); ctx.lineTo(tu.x, tu.y - 44); ctx.stroke();
    ctx.fillStyle = '#37e0c8';
    ctx.beginPath(); ctx.arc(tu.x, tu.y - 46, 4, 0, Math.PI * 2); ctx.fill();
    const tg = ctx.createRadialGradient(tu.x, tu.y - 46, 2, tu.x, tu.y - 46, 26);
    tg.addColorStop(0, 'rgba(55, 224, 200, 0.5)');
    tg.addColorStop(1, 'rgba(55, 224, 200, 0)');
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.arc(tu.x, tu.y - 46, 26, 0, Math.PI * 2); ctx.fill();
  }
  // Beacons: poles with glowing orbs.
  for (const be of b.beacons) {
    ctx.strokeStyle = '#3a4a58'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(be.x, be.y); ctx.lineTo(be.x, be.y - 52); ctx.stroke();
    const pulse = 0.7 + Math.sin(t * 3 + be.x) * 0.3;
    ctx.fillStyle = `rgba(255, 214, 106, ${pulse})`;
    ctx.beginPath(); ctx.arc(be.x, be.y - 58, 8, 0, Math.PI * 2); ctx.fill();
    const bg = ctx.createRadialGradient(be.x, be.y - 58, 2, be.x, be.y - 58, 34);
    bg.addColorStop(0, 'rgba(255, 214, 106, 0.45)');
    bg.addColorStop(1, 'rgba(255, 214, 106, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(be.x, be.y - 58, 34, 0, Math.PI * 2); ctx.fill();
  }
  // Shock traps: floor plates with spikes, pink when firing.
  for (const tr of b.traps) {
    ctx.fillStyle = '#33222e';
    ctx.fillRect(tr.x - 26, tr.y - 4, 52, 8);
    ctx.strokeStyle = '#ff5a8a'; ctx.lineWidth = 2;
    ctx.strokeRect(tr.x - 26, tr.y - 4, 52, 8);
    ctx.fillStyle = '#ff5a8a';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(tr.x - 18 + i * 18, tr.y - 4);
      ctx.lineTo(tr.x - 14 + i * 18, tr.y - 16);
      ctx.lineTo(tr.x - 10 + i * 18, tr.y - 4);
      ctx.closePath(); ctx.fill();
    }
  }
  label(ctx, 'BASE — SHELTER', sh.x, sh.y - 92, '#9ff5ff');
}

// ---- actors ------------------------------------------------------------------

function drawShadow(ctx, x, y, w) {
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.28, 0, 0, Math.PI * 2); ctx.fill();
}

function drawHero(ctx, hero, t) {
  const x = hero.x, y = hero.y;
  const bob = Math.sin(t * 2.2) * 1.5;
  drawShadow(ctx, x, y + 2, 20);
  // Suit glow.
  const g = ctx.createRadialGradient(x, y - 30, 4, x, y - 30, 44);
  g.addColorStop(0, 'rgba(55, 224, 200, 0.35)');
  g.addColorStop(1, 'rgba(55, 224, 200, 0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y - 30, 44, 0, Math.PI * 2); ctx.fill();
  // Legs.
  ctx.fillStyle = '#2c3844';
  ctx.fillRect(x - 9, y - 26 + bob, 7, 24);
  ctx.fillRect(x + 2, y - 26 - bob, 7, 24);
  // Torso: suit with chest light.
  const tg = ctx.createLinearGradient(x - 13, y - 58, x + 13, y - 58);
  tg.addColorStop(0, '#4a5a68'); tg.addColorStop(0.5, '#7d93a5'); tg.addColorStop(1, '#39434e');
  ctx.fillStyle = tg;
  rr(ctx, x - 13, y - 58 + bob, 26, 34, 7); ctx.fill();
  ctx.fillStyle = '#37e0c8';
  ctx.fillRect(x - 6, y - 48 + bob, 12, 4);
  // Backpack.
  ctx.fillStyle = '#c98a3f';
  rr(ctx, x - 20, y - 54 + bob, 8, 22, 3); ctx.fill();
  // Helmet: dome + cyan visor.
  ctx.fillStyle = '#8b98a5';
  ctx.beginPath(); ctx.arc(x, y - 64 + bob, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#37e0c8';
  ctx.beginPath(); ctx.arc(x + 3 * hero.dir, y - 64 + bob, 6, -1.2, 1.2); ctx.fill();
  // Rust Cutter extended toward the nearest node.
  const sw = hero.swing > 0 ? Math.sin(hero.swing * Math.PI) * 0.6 : 0;
  ctx.strokeStyle = '#c9d4dc'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 10, y - 46 + bob); ctx.lineTo(x + 34, y - 58 + bob - sw * 10); ctx.stroke();
  ctx.fillStyle = '#37e0c8';
  ctx.beginPath(); ctx.arc(x + 36, y - 59 + bob - sw * 10, 4, 0, Math.PI * 2); ctx.fill();
  label(ctx, 'RYN — SALVAGE SCOUT', x, y - 86 + bob, '#9ff5ff');
}

function drawStalker(ctx, s, t) {
  const x = s.x, y = s.y, sz = s.size;
  const step = Math.sin(t * 6 + s.x * 0.05) * 3 * sz;
  drawShadow(ctx, x, y + 2, 24 * sz);
  const glow = ctx.createRadialGradient(x, y - 22 * sz, 4, x, y - 22 * sz, 46 * sz);
  glow.addColorStop(0, 'rgba(255, 90, 90, 0.20)');
  glow.addColorStop(1, 'rgba(255, 90, 90, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y - 22 * sz, 46 * sz, 0, Math.PI * 2); ctx.fill();
  // Tail.
  ctx.strokeStyle = s.coat; ctx.lineWidth = 5 * sz; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 24 * sz, y - 26 * sz); ctx.quadraticCurveTo(x - 38 * sz, y - 34 * sz, x - 36 * sz, y - 18 * sz); ctx.stroke();
  // Body.
  const bg = ctx.createLinearGradient(x - 28 * sz, y - 40 * sz, x + 28 * sz, y);
  bg.addColorStop(0, s.belly); bg.addColorStop(0.5, s.coat); bg.addColorStop(1, '#241f1a');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(x, y - 22 * sz, 28 * sz, 12 * sz, 0, 0, Math.PI * 2); ctx.fill();
  // Legs, pacing.
  ctx.fillStyle = '#241f1a';
  ctx.fillRect(x - 18 * sz, y - 14 * sz, 5 * sz, 14 * sz + step * 0.3);
  ctx.fillRect(x - 5 * sz, y - 14 * sz, 5 * sz, 14 * sz - step * 0.3);
  ctx.fillRect(x + 7 * sz, y - 14 * sz, 5 * sz, 14 * sz + step * 0.3);
  ctx.fillRect(x + 18 * sz, y - 14 * sz, 5 * sz, 14 * sz - step * 0.3);
  // Head + ears + snout, facing the base.
  const dir = x < 640 ? 1 : -1;
  const hx = x + 28 * sz * dir;
  ctx.fillStyle = s.coat;
  ctx.beginPath(); ctx.arc(hx, y - 34 * sz, 10 * sz, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(hx - 7 * sz, y - 42 * sz); ctx.lineTo(hx - 3 * sz, y - 54 * sz); ctx.lineTo(hx, y - 42 * sz); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(hx + 2 * sz, y - 42 * sz); ctx.lineTo(hx + 6 * sz, y - 54 * sz); ctx.lineTo(hx + 9 * sz, y - 42 * sz); ctx.closePath(); ctx.fill();
  ctx.fillStyle = s.belly;
  ctx.beginPath(); ctx.ellipse(hx + 7 * sz * dir, y - 30 * sz, 6 * sz, 4.5 * sz, 0, 0, Math.PI * 2); ctx.fill();
  // Glowing amber eyes.
  ctx.fillStyle = 'rgba(255, 180, 60, 0.4)';
  ctx.beginPath(); ctx.arc(hx + 2 * sz * dir, y - 36 * sz, 5 * sz, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hx + 7 * sz * dir, y - 36 * sz, 5 * sz, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffb03c';
  ctx.beginPath(); ctx.arc(hx + 2 * sz * dir, y - 36 * sz, 2.4 * sz, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hx + 7 * sz * dir, y - 36 * sz, 2.4 * sz, 0, Math.PI * 2); ctx.fill();
  // HP bar + name label.
  const bw = 46 * sz;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - bw / 2, y - 62 * sz, bw, 5);
  ctx.fillStyle = s.hp > s.maxHp * 0.5 ? '#7ddc7d' : s.hp > s.maxHp * 0.25 ? '#ffb03c' : '#ff5a5a';
  ctx.fillRect(x - bw / 2 + 1, y - 62 * sz + 1, (bw - 2) * (s.hp / s.maxHp), 3);
  const moodColor = s.mood === 'LUNGING' ? '#ff5a3c' : s.mood === 'STALKING' ? '#ffb03c' : '#ffd76a';
  label(ctx, `${s.name.toUpperCase()} — ${s.mood}`, x, y - 68 * sz, moodColor);
}

function drawBoss(ctx, boss, t) {
  const x = boss.x, y = boss.y;
  const pulse = 0.75 + Math.sin(t * 2.4) * 0.25;
  drawShadow(ctx, x, y + 2, 70);
  // Rust-crystal body: layered shards, pink core.
  const cg = ctx.createRadialGradient(x, y - 60, 10, x, y - 60, 120);
  cg.addColorStop(0, `rgba(255, 90, 140, ${0.4 * pulse})`);
  cg.addColorStop(1, 'rgba(255, 90, 140, 0)');
  ctx.fillStyle = cg;
  ctx.beginPath(); ctx.arc(x, y - 60, 120, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6e2a1e';
  ctx.beginPath();
  ctx.moveTo(x - 55, y);
  ctx.lineTo(x - 48, y - 90);
  ctx.lineTo(x - 20, y - 130);
  ctx.lineTo(x + 10, y - 118);
  ctx.lineTo(x + 45, y - 92);
  ctx.lineTo(x + 58, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a3a24';
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 10);
  ctx.lineTo(x - 22, y - 100);
  ctx.lineTo(x + 5, y - 88);
  ctx.lineTo(x + 22, y - 12);
  ctx.closePath(); ctx.fill();
  // Pink core eye.
  ctx.fillStyle = `rgba(255, 90, 140, ${pulse})`;
  ctx.beginPath(); ctx.arc(x, y - 62, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x, y - 62, 5, 0, Math.PI * 2); ctx.fill();
  // Crystal horns.
  ctx.fillStyle = '#b06a44';
  ctx.beginPath(); ctx.moveTo(x - 48, y - 80); ctx.lineTo(x - 70, y - 130); ctx.lineTo(x - 34, y - 96); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 48, y - 80); ctx.lineTo(x + 70, y - 130); ctx.lineTo(x + 34, y - 96); ctx.closePath(); ctx.fill();
  label(ctx, 'RUST COLOSSUS — BREACHING', x, y - 140, '#ff5a8a');
}

function drawFloats(ctx, floats) {
  for (const f of floats) {
    ctx.globalAlpha = Math.min(1, f.life);
    text(ctx, f.text, f.x, f.y, 17, f.color, 'center', true);
    ctx.globalAlpha = 1;
  }
}

// ---- HUD (KYRA-9 layout, our own content) ------------------------------------

function statBar(ctx, x, y, w, labelText, valueText, frac, color) {
  text(ctx, labelText, x, y, 11, '#cfe0e8', 'left', true);
  text(ctx, valueText, x + w, y, 11, '#ffffff', 'right', true);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x, y + 4, w, 7, 3);
  ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0) { rr(ctx, x + 1, y + 5, Math.max(4, (w - 2) * Math.min(1, frac)), 5, 2); ctx.fill(); }
}

function drawStatPanel(ctx, state) {
  const h = state.hero;
  panel(ctx, 12, 10, 214, 138, 0.85);
  statBar(ctx, 22, 30, 194, 'HEALTH', `${Math.round(h.health)} / 100`, h.health / 100, '#e85a7a');
  statBar(ctx, 22, 54, 194, 'HUNGER', `${Math.round(h.hunger)}%`, h.hunger / 100, '#7ddc7d');
  statBar(ctx, 22, 78, 194, 'THERMAL / O2', `${Math.round(h.thermal)}%`, h.thermal / 100, '#e8913f');
  statBar(ctx, 22, 102, 194, 'SUIT ENERGY', `${Math.round(h.energy)}%`, h.energy / 100, '#5ab8e8');
  // Resource chips.
  const chips = [
    { name: 'RUST', n: state.inv.rust, color: '#e8913f' },
    { name: 'PLATE', n: state.inv.plate, color: '#c9a86a' },
    { name: 'GLOW', n: state.inv.glow, color: '#7dffb0' },
  ];
  chips.forEach((c, i) => {
    const x = 22 + i * 66;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    rr(ctx, x, 122, 60, 18, 5); ctx.fill();
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.arc(x + 9, 131, 3.5, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${c.name} ${c.n}`, x + 16, 134, 10, '#ffffff', 'left', true);
  });
}

function drawBanner(ctx, state) {
  // One long dark pill: banner pill + weather chip + timer + counters.
  const x = 290, y = 10, w = 700, h = 34;
  ctx.fillStyle = 'rgba(8, 14, 20, 0.85)';
  rr(ctx, x, y, w, h, 17);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 180, 200, 0.4)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  const night = state.phase === 'NIGHT';
  // Banner pill.
  ctx.fillStyle = night ? '#c22a5e' : '#2a7a4a';
  rr(ctx, x + 8, y + 5, 208, 24, 12);
  ctx.fill();
  text(ctx, night ? `NIGHT ${state.day} • RUSTMOON HUNT` : `DAY ${state.day} • SAFE HARVEST`, x + 112, y + 22, 12, '#ffffff', 'center', true);
  // Weather chip.
  const wx = x + 228;
  ctx.strokeStyle = state.storm ? '#ff7a9a' : 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.2;
  rr(ctx, wx, y + 5, 118, 24, 12);
  ctx.stroke();
  text(ctx, state.storm ? '⚡ ION STORM' : 'CLEAR SKY', wx + 59, y + 22, 11, state.storm ? '#ff9ab0' : '#dfe8ea', 'center', true);
  // Timer + counters.
  text(ctx, state.timer, x + 420, y + 22, 13, '#ffd76a', 'left', true);
  text(ctx, `HOSTILES ${state.hostiles} • KILLS ${state.kills} • BUILT ${state.base.built}`, x + 490, y + 22, 12, '#e8e4d8', 'left', true);
  // Boss HP bar below the banner.
  if (state.boss) {
    const bx = 400, by = 52, bw = 480, bh = 26;
    ctx.fillStyle = 'rgba(8, 14, 20, 0.85)';
    rr(ctx, bx, by, bw, bh, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 90, 140, 0.6)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(ctx, state.boss.name, bx + 12, by + 17, 11, '#ffffff', 'left', true);
    text(ctx, `${state.boss.hp} / ${state.boss.maxHp}`, bx + bw - 12, by + 17, 11, '#ffffff', 'right', true);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    rr(ctx, bx + 12, by + 20, bw - 24, 4, 2);
    ctx.fill();
    ctx.fillStyle = '#ff5a8a';
    rr(ctx, bx + 12, by + 20, (bw - 24) * (state.boss.hp / state.boss.maxHp), 4, 2);
    ctx.fill();
  }
}

function drawRadar(ctx, state, t) {
  const cx = 1188, cy = 84, r = 64;
  ctx.fillStyle = 'rgba(6, 12, 16, 0.88)';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(120, 200, 220, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(120, 200, 220, 0.3)';
  ctx.setLineDash([2, 4]);
  for (const rr2 of [22, 42]) {
    ctx.beginPath(); ctx.arc(cx, cy, rr2, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
  text(ctx, 'N', cx, cy - r + 12, 11, '#9ff5ff', 'center', true);
  text(ctx, 'S', cx, cy + r - 4, 9, '#5a7a8a', 'center');
  // Blips: nodes (cyan), stalkers (red), base (yellow).
  const blip = (wx, wy, color, size) => {
    const bx = cx + ((wx - 640) / 640) * (r - 8);
    const by = cy + ((wy - 470) / 250) * (r - 8);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(bx, by, size, 0, Math.PI * 2); ctx.fill();
  };
  for (let i = 0; i < state.world.nodes.length; i += 2) blip(state.world.nodes[i].x, state.world.nodes[i].y, '#7dffb0', 1.8);
  for (const s of state.stalkers) blip(s.x, s.y, '#ff5a5a', 3);
  if (state.boss) blip(state.boss.x, state.boss.y, '#ff5a8a', 4.5);
  blip(640, 470, '#ffd76a', 3.5);
  // Legend chips + buttons.
  const ly = 162;
  const legends = [
    ['▲ STALKER', '#ff5a5a'], ['■ BASE', '#ffd76a'], ['◆ NODE', '#7dffb0'],
  ];
  let lx = 1052;
  for (const [s, c] of legends) {
    ctx.font = 'bold 10px Georgia, serif';
    const w = ctx.measureText(s).width + 14;
    ctx.fillStyle = 'rgba(8, 14, 20, 0.8)';
    rr(ctx, lx, ly, w, 18, 5); ctx.fill();
    text(ctx, s, lx + 7, ly + 13, 10, c, 'left', true);
    lx += w + 6;
  }
  const by2 = 188;
  const fabBtn = state.fabVisible ? 'HIDE [E]' : 'CRAFT [E]';
  ctx.fillStyle = 'rgba(8, 14, 20, 0.85)';
  rr(ctx, 1052, by2, 92, 24, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(120, 180, 200, 0.5)'; ctx.stroke();
  text(ctx, fabBtn, 1098, by2 + 17, 11, '#ffffff', 'center', true);
  ctx.fillStyle = 'rgba(8, 14, 20, 0.85)';
  rr(ctx, 1152, by2, 116, 24, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(120, 180, 200, 0.5)'; ctx.stroke();
  text(ctx, state.audioOn ? 'AUDIO ON [M]' : 'AUDIO OFF [M]', 1210, by2 + 17, 11, '#ffffff', 'center', true);
}

function drawFabPanel(ctx, state) {
  const x = 12, y = 168, w = 218, h = 336;
  panel(ctx, x, y, w, h, 0.88);
  text(ctx, 'FIELD FABRICATOR', x + 12, y + 22, 12, '#9ff5ff', 'left', true);
  const online = state.fabOnline;
  ctx.fillStyle = online ? '#7a4a9a' : 'rgba(255,255,255,0.14)';
  rr(ctx, x + 134, y + 8, 74, 20, 10); ctx.fill();
  text(ctx, online ? 'ONLINE' : 'NO FAB', x + 171, y + 22, 10, online ? '#fff' : '#cbbd9a', 'center', true);
  // Resource counts.
  const res = [
    { name: 'RUST', n: state.inv.rust, color: '#e8913f' },
    { name: 'PLATE', n: state.inv.plate, color: '#c9a86a' },
    { name: 'GLOW', n: state.inv.glow, color: '#7dffb0' },
  ];
  res.forEach((c, i) => {
    const bx = x + 12 + i * 66;
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    rr(ctx, bx, y + 38, 60, 34, 6); ctx.fill();
    text(ctx, `${c.n}`, bx + 30, y + 56, 15, c.color, 'center', true);
    text(ctx, c.name, bx + 30, y + 68, 9, '#cbbd9a', 'center', true);
  });
  // 5 recipes.
  state.recipes.forEach((r, i) => {
    const ry = y + 82 + i * 50;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    rr(ctx, x + 12, ry, w - 24, 46, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(120, 180, 200, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, r.name, x + 20, ry + 16, 12, '#ffffff', 'left', true);
    ctx.fillStyle = '#37e0c8';
    rr(ctx, x + w - 52, ry + 5, 34, 13, 4); ctx.fill();
    text(ctx, r.tag, x + w - 35, ry + 15, 8, '#062a24', 'center', true);
    const cost = Object.entries(r.cost).map(([k, v]) => `${v} ${k.toUpperCase()}`).join(' + ');
    text(ctx, cost, x + 20, ry + 30, 10, '#e8913f', 'left');
    text(ctx, r.effect, x + 20, ry + 42, 9, '#9fb8c4', 'left');
  });
}

function drawBottomHud(ctx, state) {
  // Comms ticker.
  ctx.fillStyle = 'rgba(8, 14, 20, 0.82)';
  rr(ctx, 300, 556, 680, 26, 8);
  ctx.fill();
  text(ctx, state.comms, 640, 574, 13, '#ffd76a', 'center', true);
  // Current tool line.
  const tool = state.tools[state.hero.tool - 1];
  text(ctx, `[${tool.id}] ${tool.name} — ${tool.desc}`, 640, 600, 13, '#e8e4d8', 'center');
  // Hotbar: 8 slots.
  const slotW = 66, gap = 6, total = 8 * slotW + 7 * gap;
  const sx = (1280 - total) / 2, sy = 612;
  state.hotbar.forEach((slot, i) => {
    const x = sx + i * (slotW + gap);
    const selected = state.hero.tool === slot.slot && slot.kind === 'tool';
    ctx.fillStyle = selected ? 'rgba(55, 224, 200, 0.25)' : 'rgba(8, 14, 20, 0.85)';
    rr(ctx, x, sy, slotW, 64, 8); ctx.fill();
    ctx.strokeStyle = selected ? '#37e0c8' : 'rgba(120, 180, 200, 0.4)';
    ctx.lineWidth = selected ? 2 : 1.2;
    ctx.stroke();
    text(ctx, `${slot.slot}`, x + 7, sy + 15, 10, '#9fb8c4', 'left', true);
    if (slot.kind === 'tool') {
      const colors = ['#37e0c8', '#ff9a5a', '#7db8ff'];
      ctx.fillStyle = colors[slot.tool - 1];
      if (slot.tool === 1) { ctx.fillRect(x + 22, sy + 26, 22, 5); ctx.beginPath(); ctx.arc(x + 46, sy + 28, 4, 0, Math.PI * 2); ctx.fill(); }
      if (slot.tool === 2) { ctx.fillRect(x + 18, sy + 26, 30, 4); ctx.beginPath(); ctx.moveTo(x + 48, sy + 28); ctx.lineTo(x + 56, sy + 24); ctx.lineTo(x + 56, sy + 32); ctx.closePath(); ctx.fill(); }
      if (slot.tool === 3) { ctx.beginPath(); ctx.arc(x + 33, sy + 30, 12, 0, Math.PI * 2); ctx.strokeStyle = colors[2]; ctx.lineWidth = 3; ctx.stroke(); }
    } else if (slot.kind === 'item') {
      ctx.fillStyle = slot.name === 'GEL' ? '#7dffb0' : slot.name === 'WALL' ? '#c9a86a' : '#ffd76a';
      rr(ctx, x + 18, sy + 22, 30, 20, 4); ctx.fill();
      text(ctx, slot.name, x + 33, sy + 56, 8, '#e8e4d8', 'center', true);
    }
    if (slot.count !== null && slot.count !== undefined) {
      text(ctx, `x${slot.count}`, x + slotW - 6, sy + 58, 11, '#ffffff', 'right', true);
    }
    // Energy bar under tool slots.
    if (slot.kind === 'tool') {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(x + 10, sy + 56, slotW - 20, 3);
      ctx.fillStyle = '#37e0c8';
      ctx.fillRect(x + 10, sy + 56, (slotW - 20) * (state.hero.energy / 100), 3);
    }
  });
}

function drawTitleBlock(ctx, state) {
  text(ctx, 'VESSA-4 ORBIT • SECTOR 07', 20, 524, 12, '#ffd76a', 'left', true);
  text(ctx, 'VESSA-4', 20, 570, 46, '#ffffff', 'left', true);
  text(ctx, 'RUSTMOON SALVAGE', 20, 594, 16, '#9ff5ff', 'left', true);
}

function drawTitle(ctx, state, t) {
  ctx.fillStyle = '#0a1e2e';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'VESSA-4 ORBIT • SECTOR 07', 640, 210, 14, '#ffd76a', 'center', true);
  text(ctx, 'VESSA-4', 640, 280, 72, '#ffffff', 'center', true);
  text(ctx, 'RUSTMOON SALVAGE', 640, 322, 22, '#9ff5ff', 'center', true);
  text(ctx, 'One scout. One base. Seven nights of stalkers.', 640, 362, 16, '#e8e4d8', 'center');
  panel(ctx, 390, 400, 500, 150, 0.85);
  text(ctx, 'HOW TO SURVIVE', 640, 430, 15, '#9ff5ff', 'center', true);
  text(ctx, 'Day — harvest glowing nodes with the Rust Cutter.', 640, 458, 14, '#e8e4d8', 'center');
  text(ctx, 'Night — stalkers breach the base. Turrets fire back.', 640, 482, 14, '#e8e4d8', 'center');
  text(ctx, 'Storm — traps fire, the fab comes online, hold on.', 640, 506, 14, '#e8e4d8', 'center');
  text(ctx, 'Press ENTER to start  ·  5 recipes  ·  3 tools  ·  8 hotbar slots', 640, 580, 13, '#ffd76a', 'center', true);
  text(ctx, 'WASD move · Click harvest / fight · E craft · Q ration · 1-8 hotbar', 640, 612, 13, '#cbbd9a', 'center');
}

// ---- main scene -------------------------------------------------------------

export function drawScene(ctx, state, t) {
  if (state.screen === 'title') { drawTitle(ctx, state, t); return; }
  drawSky(ctx, state, t);
  drawRidges(ctx, state);
  drawGround(ctx, state);
  drawNodes(ctx, state, t);
  drawBase(ctx, state, t);
  if (state.boss) drawBoss(ctx, state.boss, t);
  for (const s of state.stalkers) drawStalker(ctx, s, t);
  drawHero(ctx, state.hero, t);
  drawFloats(ctx, state.floats);
  // Storm haze.
  if (state.sky === 'storm') {
    ctx.fillStyle = 'rgba(255, 90, 130, 0.08)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  drawStatPanel(ctx, state);
  drawBanner(ctx, state);
  drawRadar(ctx, state, t);
  if (state.fabVisible) drawFabPanel(ctx, state);
  if (state.showTitle) drawTitleBlock(ctx, state);
  drawBottomHud(ctx, state);
  if (state.craftOpen) {
    ctx.fillStyle = 'rgba(6, 5, 12, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, 'FIELD FABRICATOR — click a recipe to craft, E to close', 640, 340, 18, '#9ff5ff', 'center', true);
  }
  if (state.paused) {
    ctx.fillStyle = 'rgba(6, 5, 12, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, 'PAUSED', 640, 340, 48, '#ffd76a', 'center', true);
    text(ctx, 'P resume  ·  S save  ·  M mute', 640, 384, 15, '#e8e4d8', 'center');
  }
}
