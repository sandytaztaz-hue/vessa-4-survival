// VESSA-4 world renderer: every frame is painted on one canvas with layered
// depth — sky, moon, hazy ridges, textured regolith — and every object shaded
// top-lit with a dark underside, a soft ground shadow and a rim light on the
// side facing the moon or the beacons. No flat fills, no cartoon outlines.

import { VIEW_W, VIEW_H, HORIZON_Y, PALETTES } from './config.js';
import { BASE, NODES } from './world.js';
import { mulberry32, range } from './random.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function groundShadow(ctx, x, y, rx, ry, alpha) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, rx);
  g.addColorStop(0, `rgba(0,0,0,${alpha})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.translate(-x, -y);
  ctx.beginPath();
  ctx.arc(x, y, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- sky, moon, ridges ----------------------------------------------------

function drawSky(ctx, pal, key, t, rng) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 40);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(0.55, pal.skyMid);
  g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, HORIZON_Y + 40);

  if (key === 'night' || key === 'storm' || key === 'dusk') {
    // Stars, denser and brighter away from the moon.
    for (let i = 0; i < 130; i++) {
      const x = rng() * VIEW_W, y = rng() * 260, s = rng();
      ctx.fillStyle = `rgba(255,255,240,${0.25 + s * 0.6})`;
      ctx.fillRect(x, y, s > 0.85 ? 2 : 1, s > 0.85 ? 2 : 1);
    }
  }

  // The giant pale moon: halo, lit disc, soft craters, terminator shade.
  const mx = 655, my = 205, mr = 132;
  const halo = ctx.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 2.1);
  halo.addColorStop(0, key === 'day' ? 'rgba(255,244,210,0.35)' : 'rgba(190,235,225,0.28)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - mr * 2.2, my - mr * 2.2, mr * 4.4, mr * 4.4);
  const disc = ctx.createRadialGradient(mx - 40, my - 50, 20, mx, my, mr);
  disc.addColorStop(0, '#f4efe2');
  disc.addColorStop(0.7, pal.moonTint);
  disc.addColorStop(1, key === 'day' ? '#cbbd9a' : '#9fb8b2');
  ctx.fillStyle = disc;
  ellipse(ctx, mx, my, mr, mr);
  ctx.fill();
  // Craters: soft darker bowls with a lit lower rim.
  const cr = mulberry32(4107);
  for (let i = 0; i < 9; i++) {
    const a = cr() * Math.PI * 2, d = cr() * mr * 0.62;
    const cx = mx + Math.cos(a) * d, cy = my + Math.sin(a) * d, r = 7 + cr() * 17;
    ctx.fillStyle = 'rgba(120,110,90,0.20)';
    ellipse(ctx, cx, cy, r, r * 0.85);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.25, r * 0.9, r * 0.7, 0, 0.3, Math.PI - 0.3);
    ctx.stroke();
  }
  // Terminator: the moon's dark side creeps in from the lower right at night.
  if (key !== 'day') {
    const term = ctx.createRadialGradient(mx + 90, my + 80, 20, mx + 60, my + 40, mr * 1.15);
    term.addColorStop(0, 'rgba(20,40,48,0.34)');
    term.addColorStop(1, 'rgba(20,40,48,0)');
    ctx.fillStyle = term;
    ellipse(ctx, mx, my, mr, mr);
    ctx.fill();
  }
  if (key === 'day') {
    // Low warm sun glow, top left, and a haze band hugging the horizon.
    const sun = ctx.createRadialGradient(150, 60, 4, 150, 60, 260);
    sun.addColorStop(0, 'rgba(255,246,214,0.9)');
    sun.addColorStop(1, 'rgba(255,246,214,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, 420, 320);
  }
  const haze = ctx.createLinearGradient(0, HORIZON_Y - 46, 0, HORIZON_Y + 30);
  haze.addColorStop(0, 'rgba(255,255,255,0)');
  haze.addColorStop(1, pal.haze);
  ctx.fillStyle = haze;
  ctx.fillRect(0, HORIZON_Y - 46, VIEW_W, 76);
}

function ridge(ctx, rng, baseY, amp, color, hazeColor) {
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y + 6);
  let y = baseY;
  for (let x = 0; x <= VIEW_W; x += 64) {
    y = baseY + (rng() - 0.5) * amp;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, HORIZON_Y + 6);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, baseY - amp, 0, HORIZON_Y + 6);
  g.addColorStop(0, color);
  g.addColorStop(1, hazeColor);
  ctx.fillStyle = g;
  ctx.fill();
}

function drawMountains(ctx, pal, key, rng) {
  const far = mulberry32(9021);
  const near = mulberry32(5511);
  const farC = key === 'day' ? '#b08a63' : key === 'night' ? '#16323a' : key === 'storm' ? '#5e2b3e' : '#8a5a38';
  const nearC = key === 'day' ? '#8a6a48' : key === 'night' ? '#101f24' : key === 'storm' ? '#40202e' : '#6b4226';
  ridge(ctx, far, HORIZON_Y - 58, 74, farC, pal.haze);
  ridge(ctx, near, HORIZON_Y - 22, 46, nearC, pal.haze);
}

// ---- textured ground -------------------------------------------------------

function drawGround(ctx, pal, key, rng) {
  const g = ctx.createLinearGradient(0, HORIZON_Y, 0, VIEW_H);
  g.addColorStop(0, pal.groundTop);
  g.addColorStop(0.5, pal.groundMid);
  g.addColorStop(1, pal.groundLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON_Y, VIEW_W, VIEW_H - HORIZON_Y);

  // Large soft darker patches in the regolith.
  for (let i = 0; i < 14; i++) {
    const x = rng() * VIEW_W, y = HORIZON_Y + 20 + rng() * (VIEW_H - HORIZON_Y - 40);
    const r = 40 + rng() * 120;
    const pg = ctx.createRadialGradient(x, y, 4, x, y, r);
    pg.addColorStop(0, 'rgba(0,0,0,0.20)');
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pg;
    ellipse(ctx, x, y, r, r * 0.42);
    ctx.fill();
  }
  // Speckled regolith: thousands of tiny grains, denser and larger near the
  // viewer, each a slightly different shade so nothing reads as flat colour.
  const speck = mulberry32(777);
  for (let i = 0; i < 2100; i++) {
    const y = HORIZON_Y + Math.pow(speck(), 1.6) * (VIEW_H - HORIZON_Y);
    const depth = (y - HORIZON_Y) / (VIEW_H - HORIZON_Y);
    const x = speck() * VIEW_W;
    const s = 0.6 + depth * 2.4;
    const light = speck() > 0.5;
    ctx.fillStyle = light ? `rgba(255,235,200,${0.05 + speck() * 0.16})` : `rgba(0,0,0,${0.06 + speck() * 0.20})`;
    ctx.fillRect(x, y, s, s * 0.7);
  }
  // Scattered stones with a lit top edge and a shadowed base.
  const stone = mulberry32(31337);
  for (let i = 0; i < 46; i++) {
    const y = HORIZON_Y + 12 + Math.pow(stone(), 1.4) * (VIEW_H - HORIZON_Y - 30);
    const depth = (y - HORIZON_Y) / (VIEW_H - HORIZON_Y);
    const x = stone() * VIEW_W;
    const rx = (3 + stone() * 12) * (0.5 + depth);
    const ry = rx * 0.55;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ellipse(ctx, x + 2, y + ry * 0.55, rx, ry * 0.5);
    ctx.fill();
    const sg = ctx.createLinearGradient(x, y - ry, x, y + ry);
    sg.addColorStop(0, key === 'day' ? '#c8a37c' : key === 'night' ? '#4a5a58' : key === 'storm' ? '#7a4a58' : '#a37a52');
    sg.addColorStop(1, key === 'day' ? '#6e4e30' : key === 'night' ? '#1c2624' : key === 'storm' ? '#33202a' : '#54341e');
    ctx.fillStyle = sg;
    ellipse(ctx, x, y, rx, ry);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,210,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, y, rx * 0.85, ry * 0.8, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
  // Cracks in the dry ground.
  ctx.strokeStyle = 'rgba(0,0,0,0.30)';
  ctx.lineWidth = 1.2;
  const crack = mulberry32(4242);
  for (let i = 0; i < 9; i++) {
    let x = crack() * VIEW_W, y = HORIZON_Y + 30 + crack() * 340;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) { x += (crack() - 0.5) * 46; y += crack() * 16; ctx.lineTo(x, y); }
    ctx.stroke();
  }
}

// ---- glowing nodes ----------------------------------------------------------

function lightPool(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, color.replace('A', String(alpha)));
  g.addColorStop(1, color.replace('A', '0'));
  ctx.fillStyle = g;
  ellipse(ctx, x, y, r, r * 0.32);
  ctx.fill();
}

function drawGlowcap(ctx, x, y, s, key) {
  groundShadow(ctx, x, y + 4, 26 * s, 7 * s, 0.4);
  lightPool(ctx, x, y + 6, 62 * s, 'rgba(110,255,190,A)', 0.30);
  const halo = ctx.createRadialGradient(x, y - 14 * s, 2, x, y - 14 * s, 44 * s);
  halo.addColorStop(0, 'rgba(140,255,200,0.5)');
  halo.addColorStop(1, 'rgba(140,255,200,0)');
  ctx.fillStyle = halo;
  ellipse(ctx, x, y - 14 * s, 44 * s, 40 * s);
  ctx.fill();
  const caps = [[-14, 0, 0.9], [0, -6, 1.15], [15, 0, 0.85]];
  for (const [dx, dy, cs] of caps) {
    const cx = x + dx * s, cy = y + dy * s;
    const stem = ctx.createLinearGradient(cx, cy, cx, cy + 16 * s);
    stem.addColorStop(0, '#d8f2e2');
    stem.addColorStop(1, '#7fae94');
    ctx.fillStyle = stem;
    rr(ctx, cx - 3.5 * s * cs, cy, 7 * s * cs, 17 * s, 3 * s);
    ctx.fill();
    const cap = ctx.createRadialGradient(cx - 3 * s, cy - 4 * s, 1, cx, cy - 2 * s, 13 * s * cs);
    cap.addColorStop(0, '#d2ffe9');
    cap.addColorStop(0.55, '#7df0b2');
    cap.addColorStop(1, '#2f9d68');
    ctx.fillStyle = cap;
    ctx.beginPath();
    ctx.arc(cx, cy, 12 * s * cs, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy - 1 * s, 10 * s * cs, Math.PI * 1.15, Math.PI * 1.7);
    ctx.stroke();
  }
}

function drawCrystal(ctx, x, y, s) {
  groundShadow(ctx, x, y + 4, 24 * s, 6 * s, 0.4);
  lightPool(ctx, x, y + 5, 56 * s, 'rgba(120,230,255,A)', 0.28);
  const shards = [[-12, 4, 16, -0.25], [0, 0, 26, 0], [13, 5, 15, 0.3]];
  for (const [dx, dy, h, tilt] of shards) {
    const cx = x + dx * s, cy = y + dy * s, hh = h * s;
    const g = ctx.createLinearGradient(cx - 6 * s, cy, cx + 6 * s, cy - hh);
    g.addColorStop(0, '#3f8ea8');
    g.addColorStop(0.5, '#aee9f7');
    g.addColorStop(1, '#e8fbff');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx - 6 * s, cy);
    ctx.lineTo(cx + Math.sin(tilt) * hh * 0.4, cy - hh);
    ctx.lineTo(cx + 6 * s, cy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 6 * s, cy);
    ctx.lineTo(cx + Math.sin(tilt) * hh * 0.4, cy - hh);
    ctx.stroke();
  }
}

// ---- base structures ---------------------------------------------------------

function drawShelter(ctx, x, y, key) {
  groundShadow(ctx, x, y + 8, 95, 16, 0.5);
  // Curved corrugated roof: arched dome with alternating light/dark ribs.
  const roof = ctx.createLinearGradient(x - 95, y - 78, x - 95, y + 6);
  roof.addColorStop(0, '#7e8894');
  roof.addColorStop(0.45, '#4c545e');
  roof.addColorStop(1, '#23282e');
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - 95, y + 6);
  ctx.quadraticCurveTo(x - 95, y - 78, x, y - 82);
  ctx.quadraticCurveTo(x + 95, y - 78, x + 95, y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let i = -8; i <= 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.22)';
    ctx.fillRect(x + i * 12 - 6, y - 84, 6, 92);
  }
  ctx.restore();
  // Warm rim light on the moon-facing top edge.
  ctx.strokeStyle = key === 'day' ? 'rgba(255,230,170,0.8)' : 'rgba(150,230,215,0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - 92, y + 2);
  ctx.quadraticCurveTo(x - 92, y - 76, x, y - 80);
  ctx.quadraticCurveTo(x + 92, y - 76, x + 92, y + 2);
  ctx.stroke();
  // Lit doorway and lamp.
  ctx.fillStyle = '#1b1e22';
  rr(ctx, x - 16, y - 34, 32, 40, 4);
  ctx.fill();
  const lamp = ctx.createRadialGradient(x + 62, y - 26, 2, x + 62, y - 26, 46);
  lamp.addColorStop(0, 'rgba(255,196,110,0.85)');
  lamp.addColorStop(1, 'rgba(255,196,110,0)');
  ctx.fillStyle = lamp;
  ellipse(ctx, x + 62, y - 26, 46, 40);
  ctx.fill();
  ctx.fillStyle = '#3a3f45';
  ctx.fillRect(x + 58, y - 30, 8, 36);
  ctx.fillStyle = '#ffd98a';
  ellipse(ctx, x + 62, y - 30, 6, 6);
  ctx.fill();
  lightPool(ctx, x + 62, y + 8, 52, 'rgba(255,190,110,A)', 0.30);
  // Support struts and a vent pipe.
  ctx.strokeStyle = '#2c3138';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 88, y + 6); ctx.lineTo(x - 88, y - 34);
  ctx.moveTo(x + 88, y + 6); ctx.lineTo(x + 88, y - 34);
  ctx.stroke();
}

function drawWall(ctx, x, y) {
  groundShadow(ctx, x, y + 4, 42, 7, 0.45);
  const g = ctx.createLinearGradient(x - 40, y - 52, x - 40, y + 4);
  g.addColorStop(0, '#8b939c');
  g.addColorStop(0.5, '#565e66');
  g.addColorStop(1, '#2b3036');
  ctx.fillStyle = g;
  rr(ctx, x - 40, y - 52, 80, 56, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 38, y - 50); ctx.lineTo(x + 38, y - 50);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 26, y - 50); ctx.lineTo(x + i * 26, y + 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#c8ccd2';
  for (const [bx, by] of [[-32, -42], [32, -42], [-32, -8], [32, -8], [0, -42], [0, -8]]) {
    ellipse(ctx, x + bx, y + by, 2.5, 2.5);
    ctx.fill();
  }
}

function drawTrap(ctx, x, y, firing) {
  groundShadow(ctx, x, y + 4, 40, 7, 0.45);
  const g = ctx.createLinearGradient(x - 36, y - 8, x - 36, y + 6);
  g.addColorStop(0, '#6a7076');
  g.addColorStop(1, '#2e3338');
  ctx.fillStyle = g;
  rr(ctx, x - 36, y - 8, 72, 14, 3);
  ctx.fill();
  for (let i = -2; i <= 2; i++) {
    const tx = x + i * 14;
    const tg = ctx.createLinearGradient(tx, y - 26, tx, y - 6);
    tg.addColorStop(0, '#e8ecf0');
    tg.addColorStop(1, '#5a6167');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(tx - 6, y - 6);
    ctx.lineTo(tx, y - 28);
    ctx.lineTo(tx + 6, y - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(tx - 1, y - 28, 2, 4);
  }
  if (firing) {
    ctx.strokeStyle = 'rgba(255,220,90,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 20, y - 26); ctx.lineTo(x - 8, y - 44); ctx.lineTo(x + 4, y - 30);
    ctx.stroke();
  }
}

function drawTurret(ctx, x, y, firing, key) {
  groundShadow(ctx, x, y + 4, 34, 7, 0.5);
  const g = ctx.createLinearGradient(x - 18, y - 18, x - 18, y + 6);
  g.addColorStop(0, '#7d858d');
  g.addColorStop(1, '#2c3136');
  ctx.fillStyle = g;
  rr(ctx, x - 18, y - 18, 36, 24, 4);
  ctx.fill();
  // Rotating head and glowing barrel.
  ctx.save();
  ctx.translate(x, y - 22);
  ctx.rotate(-0.5);
  const hg = ctx.createLinearGradient(-10, -8, 10, 8);
  hg.addColorStop(0, '#9aa2ab');
  hg.addColorStop(1, '#3a4046');
  ctx.fillStyle = hg;
  rr(ctx, -12, -8, 24, 16, 5);
  ctx.fill();
  ctx.fillStyle = '#22262a';
  ctx.fillRect(10, -3, 30, 6);
  ctx.fillStyle = firing ? '#ffe9a8' : '#57e6ff';
  ellipse(ctx, 42, 0, 4, 4);
  ctx.fill();
  if (firing) {
    const flash = ctx.createRadialGradient(46, 0, 1, 46, 0, 22);
    flash.addColorStop(0, 'rgba(255,240,180,0.95)');
    flash.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = flash;
    ellipse(ctx, 46, 0, 22, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,180,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(46, 0); ctx.lineTo(46 + 58, -14);
    ctx.stroke();
  }
  ctx.restore();
  // Small status light.
  ctx.fillStyle = key === 'storm' ? '#ff5f7a' : '#57e6ff';
  ellipse(ctx, x - 8, y - 12, 2.5, 2.5);
  ctx.fill();
}

function drawBeacon(ctx, x, y) {
  groundShadow(ctx, x, y + 4, 26, 6, 0.4);
  lightPool(ctx, x, y + 6, 74, 'rgba(255,170,80,A)', 0.34);
  const g = ctx.createLinearGradient(x - 4, y - 58, x + 4, y);
  g.addColorStop(0, '#8b939c');
  g.addColorStop(1, '#33383d');
  ctx.fillStyle = g;
  ctx.fillRect(x - 4, y - 58, 8, 58);
  const orb = ctx.createRadialGradient(x - 3, y - 66, 1, x, y - 62, 26);
  orb.addColorStop(0, 'rgba(255,230,160,0.95)');
  orb.addColorStop(0.4, 'rgba(255,170,70,0.55)');
  orb.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = orb;
  ellipse(ctx, x, y - 62, 26, 24);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ellipse(ctx, x, y - 62, 9, 9);
  ctx.fill();
  ctx.fillStyle = '#c98a3a';
  ellipse(ctx, x, y - 62, 4, 4);
  ctx.fill();
}

function drawFabKiosk(ctx, x, y) {
  groundShadow(ctx, x, y + 4, 30, 6, 0.45);
  const g = ctx.createLinearGradient(x - 24, y - 44, x - 24, y + 4);
  g.addColorStop(0, '#5d6a72');
  g.addColorStop(1, '#23282c');
  ctx.fillStyle = g;
  rr(ctx, x - 24, y - 44, 48, 48, 5);
  ctx.fill();
  ctx.fillStyle = '#0e2a30';
  rr(ctx, x - 18, y - 38, 36, 22, 3);
  ctx.fill();
  ctx.fillStyle = '#57e6ff';
  ctx.font = '700 9px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FAB', x, y - 24);
  ctx.fillStyle = '#7dffb0';
  ctx.fillRect(x - 14, y - 12, 28, 3);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(x - 14, y - 6, 18, 3);
}

// ---- the hero: Ryn, a real person in a weathered armoured suit --------------

export function drawHero(ctx, x, y, pose, face, key) {
  groundShadow(ctx, x, y + 2, 30, 7, 0.55);
  const F = face >= 0 ? 1 : -1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(F, 1);
  ctx.scale(1.12, 1.12);

  // Backpack: battered canister pack with straps and a side tank.
  const pack = ctx.createLinearGradient(-26, -78, -8, -30);
  pack.addColorStop(0, '#5a5148');
  pack.addColorStop(1, '#2c2721');
  ctx.fillStyle = pack;
  rr(ctx, -30, -80, 16, 44, 5);
  ctx.fill();
  ctx.fillStyle = '#3a342c';
  rr(ctx, -33, -66, 6, 26, 3);
  ctx.fill();
  ctx.fillStyle = '#c9862e';
  ctx.fillRect(-29, -76, 14, 4);
  ctx.fillStyle = '#7dffb0';
  ctx.fillRect(-27, -58, 3, 10);

  // Legs: armoured greaves and boots, planted, one slightly forward.
  const legG = ctx.createLinearGradient(-12, -38, 12, 0);
  legG.addColorStop(0, '#6e6257');
  legG.addColorStop(1, '#33291f');
  ctx.fillStyle = legG;
  rr(ctx, -11, -40, 9, 38, 3);
  ctx.fill();
  rr(ctx, 3, -40, 9, 38, 3);
  ctx.fill();
  ctx.fillStyle = '#241c14';
  rr(ctx, -13, -6, 13, 7, 2);
  ctx.fill();
  rr(ctx, 2, -6, 13, 7, 2);
  ctx.fill();
  // Knee plates with a lit top edge.
  ctx.fillStyle = '#8a7a68';
  ellipse(ctx, -6, -26, 5, 4);
  ctx.fill();
  ellipse(ctx, 8, -26, 5, 4);
  ctx.fill();

  // Torso: bulky chest plate, top-lit, dark underside, chest lamp, belt.
  const chest = ctx.createLinearGradient(-16, -84, 16, -36);
  chest.addColorStop(0, '#9a8a76');
  chest.addColorStop(0.45, '#6b5c4a');
  chest.addColorStop(1, '#3a2f24');
  ctx.fillStyle = chest;
  rr(ctx, -17, -84, 34, 48, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,235,200,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-14, -82); ctx.lineTo(14, -82);
  ctx.stroke();
  // Chest plate seams and a glowing core lamp.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-17, -60); ctx.lineTo(17, -60);
  ctx.moveTo(0, -84); ctx.lineTo(0, -60);
  ctx.stroke();
  ctx.fillStyle = '#57e6ff';
  rr(ctx, -6, -74, 12, 5, 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(87,230,255,0.35)';
  rr(ctx, -8, -76, 16, 9, 3);
  ctx.fill();
  // Belt with pouches.
  ctx.fillStyle = '#2c241b';
  ctx.fillRect(-17, -40, 34, 6);
  ctx.fillStyle = '#c9862e';
  ctx.fillRect(-12, -39, 6, 4);
  ctx.fillRect(6, -39, 6, 4);

  // Pauldrons: heavy rounded shoulder plates with edge highlights.
  const paul = ctx.createLinearGradient(-24, -92, -6, -70);
  paul.addColorStop(0, '#b0a08a');
  paul.addColorStop(1, '#4a3d2e');
  ctx.fillStyle = paul;
  ellipse(ctx, -16, -80, 11, 9);
  ctx.fill();
  ellipse(ctx, 17, -80, 11, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,210,0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(-16, -80, 10, 8, 0, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(17, -80, 10, 8, 0, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();

  // Arms: both hands forward on the tool.
  const armG = ctx.createLinearGradient(0, -78, 30, -52);
  armG.addColorStop(0, '#7d6c59');
  armG.addColorStop(1, '#3a2f24');
  ctx.fillStyle = armG;
  ctx.save();
  ctx.translate(14, -76);
  ctx.rotate(pose === 'harvest' ? 0.7 : pose === 'aim' ? 0.35 : 0.9);
  rr(ctx, -3, -4, 26, 9, 4);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(-12, -74);
  ctx.rotate(pose === 'harvest' ? 0.9 : 0.55);
  rr(ctx, -3, -4, 22, 8, 4);
  ctx.fill();
  ctx.restore();

  // The tool, held in two hands: a cutter / lance with a glowing edge.
  ctx.save();
  ctx.translate(24, pose === 'harvest' ? -46 : -58);
  ctx.rotate(pose === 'harvest' ? 0.85 : pose === 'aim' ? 0.1 : 0.5);
  const toolG = ctx.createLinearGradient(0, -4, 0, 4);
  toolG.addColorStop(0, '#c9ced4');
  toolG.addColorStop(1, '#4a4f55');
  ctx.fillStyle = toolG;
  rr(ctx, -8, -4, 34, 8, 3);
  ctx.fill();
  ctx.fillStyle = pose === 'aim' ? '#ffb13e' : '#57e6ff';
  ctx.beginPath();
  ctx.moveTo(26, -4); ctx.lineTo(40, 0); ctx.lineTo(26, 4);
  ctx.closePath();
  ctx.fill();
  if (pose === 'aim') {
    ctx.strokeStyle = 'rgba(255,177,62,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, 0); ctx.lineTo(58, 0);
    ctx.stroke();
  }
  ctx.restore();

  // Helmet: domed, weathered, with a glowing visor slit and a small antenna.
  const helm = ctx.createLinearGradient(-12, -112, 12, -84);
  helm.addColorStop(0, '#b3a893');
  helm.addColorStop(0.5, '#77694f');
  helm.addColorStop(1, '#3a2f22');
  ctx.fillStyle = helm;
  ctx.beginPath();
  ctx.arc(0, -96, 13, Math.PI, 0);
  ctx.lineTo(13, -84);
  ctx.lineTo(-13, -84);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,210,0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, -96, 12, Math.PI * 1.15, Math.PI * 1.75);
  ctx.stroke();
  // Glowing visor slit.
  ctx.fillStyle = '#0b1c20';
  rr(ctx, -9, -100, 19, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#6ff2ff';
  rr(ctx, -8, -99, 17, 3.5, 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(111,242,255,0.35)';
  rr(ctx, -9, -101, 19, 7, 3);
  ctx.fill();
  // Antenna with a blinking tip.
  ctx.strokeStyle = '#4a4034';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -108); ctx.lineTo(-12, -120);
  ctx.stroke();
  ctx.fillStyle = '#ff5f5f';
  ellipse(ctx, -12, -121, 2.2, 2.2);
  ctx.fill();
  // Weathering: scratches and dust on the plates.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-10, -70); ctx.lineTo(-4, -66);
  ctx.moveTo(6, -52); ctx.lineTo(12, -48);
  ctx.stroke();
  ctx.restore();

  // Name label above the hero.
  ctx.font = '700 11px Arial, sans-serif';
  const label = 'RYN — SALVAGE SCOUT';
  const w = ctx.measureText(label).width + 16;
  ctx.fillStyle = 'rgba(8,12,14,0.78)';
  rr(ctx, x - w / 2, y - 146, w, 18, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,220,210,0.5)';
  ctx.lineWidth = 1;
  rr(ctx, x - w / 2, y - 146, w, 18, 9);
  ctx.stroke();
  ctx.fillStyle = '#dff5ef';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y - 136);
}

// ---- dust stalkers ------------------------------------------------------------

export function drawStalker(ctx, x, y, stalker, key) {
  groundShadow(ctx, x, y + 2, 34, 7, 0.5);
  const dust = key === 'day' ? ['#a98a6d', '#6b5238', '#3a2a1a'] : key === 'night' ? ['#7d8a86', '#46524e', '#232b29'] : key === 'storm' ? ['#9a6a72', '#5e3a44', '#33202a'] : ['#a5825e', '#644832', '#38220f'];
  // Tail.
  ctx.strokeStyle = dust[1];
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 26);
  ctx.quadraticCurveTo(x - 48, y - 34, x - 52, y - 18);
  ctx.stroke();
  // Hind and front legs, planted, long enough to read as a quadruped.
  ctx.fillStyle = dust[2];
  for (const [lx, lh] of [[-20, 26], [-8, 28], [10, 28], [22, 26]]) {
    rr(ctx, x + lx - 3, y - lh, 6, lh + 2, 2);
    ctx.fill();
  }
  // Body: a dusty quadruped mass, top-lit, dark belly, fur-like shading.
  const body = ctx.createLinearGradient(x - 32, y - 46, x + 32, y - 4);
  body.addColorStop(0, dust[0]);
  body.addColorStop(0.55, dust[1]);
  body.addColorStop(1, dust[2]);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(x, y - 26, 32, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  // Fur strokes along the back.
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 1;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 11 - 4, y - 38);
    ctx.lineTo(x + i * 11 + 2, y - 30);
    ctx.stroke();
  }
  // Back ridge tufts.
  ctx.fillStyle = dust[2];
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 11 - 5, y - 36);
    ctx.lineTo(x + i * 11, y - 48);
    ctx.lineTo(x + i * 11 + 5, y - 36);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,240,210,0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(x, y - 24, 30, 15, 0, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  // Head: wedge snout, ears, glowing eyes.
  const head = ctx.createLinearGradient(x + 26, y - 48, x + 48, y - 20);
  head.addColorStop(0, dust[0]);
  head.addColorStop(1, dust[2]);
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.moveTo(x + 22, y - 44);
  ctx.lineTo(x + 48, y - 30);
  ctx.lineTo(x + 44, y - 18);
  ctx.lineTo(x + 22, y - 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = dust[2];
  ctx.beginPath();
  ctx.moveTo(x + 24, y - 44); ctx.lineTo(x + 26, y - 56); ctx.lineTo(x + 32, y - 44);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 34, y - 44); ctx.lineTo(x + 38, y - 55); ctx.lineTo(x + 42, y - 42);
  ctx.closePath();
  ctx.fill();
  const eyeGlow = ctx.createRadialGradient(x + 38, y - 34, 0.5, x + 38, y - 34, 8);
  eyeGlow.addColorStop(0, 'rgba(255,90,60,0.9)');
  eyeGlow.addColorStop(1, 'rgba(255,90,60,0)');
  ctx.fillStyle = eyeGlow;
  ellipse(ctx, x + 38, y - 34, 8, 8);
  ctx.fill();
  ctx.fillStyle = '#ff5a3c';
  ellipse(ctx, x + 38, y - 34, 2.4, 2.4);
  ctx.fill();
  ctx.fillStyle = '#1c1410';
  ellipse(ctx, x + 47, y - 26, 2.5, 2);
  ctx.fill();
  // Name, mood and a thin health bar.
  ctx.font = '700 11px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const name = stalker.name.toUpperCase();
  const mood = stalker.mood;
  const nw = Math.max(ctx.measureText(name).width, ctx.measureText(mood).width) + 14;
  ctx.fillStyle = 'rgba(8,12,14,0.72)';
  rr(ctx, x - nw / 2, y - 92, nw, 30, 6);
  ctx.fill();
  ctx.fillStyle = '#e8f2ee';
  ctx.fillText(name, x, y - 84);
  ctx.fillStyle = mood === 'BREACHING' ? '#ff7a6a' : '#ffd23e';
  ctx.font = '700 9px Arial, sans-serif';
  ctx.fillText(mood, x, y - 72);
  const bw = 46;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - bw / 2, y - 64, bw, 4);
  ctx.fillStyle = stalker.hp / stalker.max > 0.5 ? '#57e6a0' : '#ff7a5a';
  ctx.fillRect(x - bw / 2, y - 64, bw * (stalker.hp / stalker.max), 4);
}

// ---- the boss: Rust Colossus ---------------------------------------------------

export function drawBoss(ctx, x, y) {
  groundShadow(ctx, x, y + 4, 130, 20, 0.6);
  // Massive rusted body: riveted plates, glowing seams, heavy pistons.
  const body = ctx.createLinearGradient(x - 110, y - 190, x + 110, y);
  body.addColorStop(0, '#a85a2e');
  body.addColorStop(0.45, '#7a3a1c');
  body.addColorStop(1, '#3a1c0c');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(x - 105, y);
  ctx.quadraticCurveTo(x - 118, y - 150, x - 60, y - 178);
  ctx.lineTo(x + 60, y - 178);
  ctx.quadraticCurveTo(x + 118, y - 150, x + 105, y);
  ctx.closePath();
  ctx.fill();
  // Rust blotches and a darker lower panel so the plates read as metal, not flat.
  ctx.fillStyle = 'rgba(30,12,4,0.30)';
  for (const [bx, by, br] of [[-60, -60, 26], [50, -40, 30], [0, -130, 22], [-85, -120, 18], [80, -140, 16]]) {
    ellipse(ctx, x + bx, y + by, br, br * 0.6);
    ctx.fill();
  }
  const sheen = ctx.createLinearGradient(x - 100, y - 180, x - 20, y - 60);
  sheen.addColorStop(0, 'rgba(255,210,160,0.20)');
  sheen.addColorStop(1, 'rgba(255,210,160,0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.moveTo(x - 105, y);
  ctx.quadraticCurveTo(x - 118, y - 150, x - 60, y - 178);
  ctx.lineTo(x + 60, y - 178);
  ctx.quadraticCurveTo(x + 118, y - 150, x + 105, y);
  ctx.closePath();
  ctx.fill();
  // Shoulder armour plates.
  const shoulder = ctx.createLinearGradient(x - 110, y - 190, x - 40, y - 120);
  shoulder.addColorStop(0, '#c07a3e');
  shoulder.addColorStop(1, '#5a2c14');
  ctx.fillStyle = shoulder;
  ctx.beginPath();
  ctx.ellipse(x - 78, y - 158, 34, 20, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 78, y - 158, 34, 20, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 100, y - 90); ctx.lineTo(x + 100, y - 90);
  ctx.moveTo(x - 60, y - 178); ctx.lineTo(x - 60, y - 90);
  ctx.moveTo(x + 60, y - 178); ctx.lineTo(x + 60, y - 90);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,140,50,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 70, y - 92); ctx.lineTo(x - 30, y - 110); ctx.lineTo(x + 10, y - 94); ctx.lineTo(x + 55, y - 108);
  ctx.stroke();
  // Rivets.
  ctx.fillStyle = '#d8b48a';
  for (const [rx, ry] of [[-95, -60], [-95, -120], [95, -60], [95, -120], [-30, -160], [30, -160], [-30, -40], [30, -40]]) {
    ellipse(ctx, x + rx, y + ry, 3.5, 3.5);
    ctx.fill();
  }
  // Rim light on the top plates.
  ctx.strokeStyle = 'rgba(255,200,140,0.6)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - 100, y - 130);
  ctx.quadraticCurveTo(x - 110, y - 165, x - 60, y - 176);
  ctx.lineTo(x + 60, y - 176);
  ctx.quadraticCurveTo(x + 110, y - 165, x + 100, y - 130);
  ctx.stroke();
  // Head with two great curved horns and burning eyes.
  const head = ctx.createLinearGradient(x - 55, y - 248, x + 55, y - 168);
  head.addColorStop(0, '#c07a3e');
  head.addColorStop(1, '#4a2210');
  ctx.fillStyle = head;
  rr(ctx, x - 54, y - 246, 108, 74, 14);
  ctx.fill();
  // Horns: bone gradient, dark tips, curving out and up.
  const horn = ctx.createLinearGradient(x - 90, y - 290, x - 40, y - 220);
  horn.addColorStop(0, '#5a4632');
  horn.addColorStop(0.55, '#e8d5b0');
  horn.addColorStop(1, '#c9a06f');
  ctx.fillStyle = horn;
  ctx.beginPath();
  ctx.moveTo(x - 48, y - 224);
  ctx.quadraticCurveTo(x - 105, y - 252, x - 88, y - 296);
  ctx.quadraticCurveTo(x - 62, y - 262, x - 38, y - 236);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 48, y - 224);
  ctx.quadraticCurveTo(x + 105, y - 252, x + 88, y - 296);
  ctx.quadraticCurveTo(x + 62, y - 262, x + 38, y - 236);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff3b1f';
  ellipse(ctx, x - 22, y - 208, 7, 5);
  ctx.fill();
  ellipse(ctx, x + 22, y - 208, 7, 5);
  ctx.fill();
  const eyeG = ctx.createRadialGradient(x - 22, y - 208, 1, x - 22, y - 208, 20);
  eyeG.addColorStop(0, 'rgba(255,60,30,0.7)');
  eyeG.addColorStop(1, 'rgba(255,60,30,0)');
  ctx.fillStyle = eyeG;
  ellipse(ctx, x - 22, y - 208, 20, 16);
  ctx.fill();
  ctx.fillStyle = eyeG;
  ellipse(ctx, x + 22, y - 208, 20, 16);
  ctx.fill();
  // Grinding jaw.
  ctx.fillStyle = '#2a1206';
  rr(ctx, x - 30, y - 188, 60, 14, 4);
  ctx.fill();
  ctx.fillStyle = '#e8d5b0';
  for (let i = 0; i < 5; i++) ctx.fillRect(x - 26 + i * 12, y - 188, 6, 6);
  // Piston legs.
  ctx.fillStyle = '#5a2c14';
  rr(ctx, x - 88, y - 22, 30, 24, 4);
  ctx.fill();
  rr(ctx, x + 58, y - 22, 30, 24, 4);
  ctx.fill();
  ctx.fillStyle = '#c9862e';
  ctx.fillRect(x - 80, y - 20, 14, 8);
  ctx.fillRect(x + 66, y - 20, 14, 8);
  // Red BREACHING label.
  ctx.font = '700 12px Arial, sans-serif';
  const label = 'RUST COLOSSUS — BREACHING';
  const w = ctx.measureText(label).width + 18;
  ctx.fillStyle = 'rgba(60,6,6,0.85)';
  rr(ctx, x - w / 2, y - 318, w, 20, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,90,70,0.7)';
  ctx.lineWidth = 1;
  rr(ctx, x - w / 2, y - 318, w, 20, 10);
  ctx.stroke();
  ctx.fillStyle = '#ffb0a0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y - 307);
}

// ---- floating combat text, lightning, dust, vignette ---------------------------

function drawFloats(ctx, floats) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of floats) {
    ctx.font = '800 17px Arial, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
}

function drawLightning(ctx, bolts) {
  for (const b of bolts) {
    ctx.save();
    ctx.shadowColor = '#ff7ad9';
    ctx.shadowBlur = 18;
    ctx.strokeStyle = '#ffe9f6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.lineTo(b.x3, b.y2b);
    ctx.lineTo(b.x3 + 24, 340);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(255,120,180,0.10)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawDust(ctx, key, t, rng) {
  const n = key === 'storm' ? 90 : 46;
  for (let i = 0; i < n; i++) {
    const x = (rng() * VIEW_W + t * (8 + rng() * 22)) % VIEW_W;
    const y = HORIZON_Y + 20 + rng() * (VIEW_H - HORIZON_Y - 40);
    ctx.fillStyle = key === 'day' ? `rgba(255,240,210,${0.08 + rng() * 0.14})` : `rgba(180,240,225,${0.06 + rng() * 0.12})`;
    ctx.fillRect(x, y, 1.6, 1.6);
  }
}

function drawVignette(ctx) {
  const g = ctx.createRadialGradient(640, 360, 300, 640, 360, 760);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawLabels(ctx, labels) {
  ctx.font = '700 11px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const l of labels) {
    const w = ctx.measureText(l.text).width + 16;
    ctx.fillStyle = 'rgba(8,12,14,0.78)';
    rr(ctx, l.x - w / 2, l.y - 10, w, 18, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,120,0.55)';
    ctx.lineWidth = 1;
    rr(ctx, l.x - w / 2, l.y - 10, w, 18, 9);
    ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(l.text, l.x, l.y);
  }
}

// ---- the whole world, in painter order ------------------------------------------

export function drawWorld(ctx, view, t) {
  const key = view.key;
  const pal = PALETTES[key];
  const rng = mulberry32(1000 + view.seedOffset);
  drawSky(ctx, pal, key, t, mulberry32(2001));
  drawMountains(ctx, pal, key, mulberry32(3001));
  drawGround(ctx, pal, key, mulberry32(4001));

  // Nodes glow first so structures and actors sit in front of their light.
  const nodes = view.nodes || NODES;
  for (const n of nodes) {
    if (n.alive === false) continue;
    if (n.kind === 'glowcap') drawGlowcap(ctx, n.x, n.y, 1, key);
    else drawCrystal(ctx, n.x, n.y, 1);
  }

  // Base structures appear as the base is built: the shelter first, then
  // walls, then traps, turrets and beacons, then the fabricator kiosk.
  const built = view.built || 0;
  const firing = view.turretFiring || view.key === 'storm' || view.key === 'night';
  drawShelter(ctx, BASE.shelter.x, BASE.shelter.y, key);
  if (built >= 2) {
    drawWall(ctx, BASE.wallLeft.x, BASE.wallLeft.y);
    drawWall(ctx, BASE.wallRight.x, BASE.wallRight.y);
  }
  if (built >= 4) {
    drawBeacon(ctx, BASE.beacon.x, BASE.beacon.y);
    drawTurret(ctx, BASE.turret.x, BASE.turret.y, firing, key);
    drawTrap(ctx, BASE.trap.x, BASE.trap.y, firing);
  }
  if (built >= 6) drawFabKiosk(ctx, BASE.fabKiosk.x, BASE.fabKiosk.y);

  // Boss behind the pack, pack behind the hero.
  if (view.boss) drawBoss(ctx, view.boss.x, view.boss.y);
  for (const s of view.stalkers || []) drawStalker(ctx, s.x, s.y, s, key);

  // Hero, then the harvest beam to the node he is working.
  if (view.harvestNode && view.hero) {
    ctx.strokeStyle = 'rgba(87,230,255,0.75)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(view.hero.x + 40, view.hero.y - 52);
    ctx.lineTo(view.harvestNode.x, view.harvestNode.y - 10);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (view.hero) drawHero(ctx, view.hero.x, view.hero.y, view.hero.pose, view.hero.face, key);

  if (view.lightning) drawLightning(ctx, view.lightning);
  drawFloats(ctx, view.floats || []);
  if (view.labels) drawLabels(ctx, view.labels);
  drawDust(ctx, key, t, mulberry32(6001));

  // Warm ambient wash so the whole frame holds together.
  ctx.fillStyle = pal.ambient;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawVignette(ctx);
}
