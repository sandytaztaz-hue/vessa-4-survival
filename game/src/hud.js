// hud.js — every HUD panel for Vessa-4, drawn in the same rust-metal art as the world:
// dark panels, amber accents, thin light borders, never pure white boxes, never emoji.
// Labels sit on dark pills; damage numbers stay clear of labels and panels.

import { W, H, rr, pill } from './render.js';
import { RECIPES, HOTBAR } from './world.js';

const PANEL = 'rgba(16,10,12,0.86)';
const PANEL_EDGE = 'rgba(255,196,110,0.35)';
const AMBER = '#ffb03a';
const INK = '#f5e6c8';
const DIM = '#c9b48f';

function panel(ctx, x, y, w, h, r) {
  ctx.fillStyle = PANEL;
  rr(ctx, x, y, w, h, r || 10);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, fill, label, valueText) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x, y, w, h, h / 2); ctx.fill();
  if (frac > 0) {
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, fill); g.addColorStop(1, fill);
    ctx.fillStyle = g;
    rr(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2); ctx.fill();
  }
  ctx.fillStyle = INK;
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y - 8);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w, y - 8);
}

// Top-left: 4 status bars + resource chips.
export function drawStats(ctx, s) {
  panel(ctx, 14, 12, 232, 132, 10);
  const b = s.bars;
  const rows = [
    ['HEALTH', b.health / 100, '#ff5a5a', b.health + ' / 100'],
    ['HUNGER', b.hunger / 100, '#7be07b', Math.round(b.hunger) + '%'],
    ['THERMAL / O2', b.thermal / 100, '#ffb03a', Math.round(b.thermal) + '%'],
    ['SUIT ENERGY', b.energy / 100, '#7ec8ff', Math.round(b.energy) + '%'],
  ];
  rows.forEach(([label, frac, color, txt], i) => {
    bar(ctx, 28, 38 + i * 26, 204, 9, frac, color, label, txt);
  });
  // resource chips
  ctx.font = 'bold 12px Verdana, sans-serif';
  const chips = [
    ['RUST', s.res.rust, '#e08a4a'],
    ['PLATE', s.res.plate, '#c9d1d8'],
    ['GLOW', s.res.glow, '#5affb4'],
  ];
  chips.forEach(([name, n, color], i) => {
    const x = 28 + i * 70;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x + 6, 132, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(name + ' ' + n, x + 15, 132);
  });
}

// Top-center banner: phase, weather, timer, counters.
export function drawBanner(ctx, s, opts) {
  const o = opts || {};
  const phaseText = o.phaseText || s.phaseText || phaseLabel(s);
  const weather = o.weather || s.weather;
  const timer = o.timer || s.timer;
  const hostiles = o.hostiles != null ? o.hostiles : s.hostiles;
  const kills = o.kills != null ? o.kills : s.kills;
  const built = o.built != null ? o.built : s.built;
  ctx.font = 'bold 14px Verdana, sans-serif';
  const phaseW = ctx.measureText(phaseText).width + 30;
  const cx = W / 2;
  const bx = cx - phaseW / 2 - 8;
  // phase pill
  ctx.fillStyle = s.phase === 'night' || s.phase === 'storm' ? 'rgba(90,16,40,0.92)' : 'rgba(40,60,30,0.92)';
  rr(ctx, bx, 14, phaseW, 30, 15); ctx.fill();
  ctx.strokeStyle = s.phase === 'day' ? 'rgba(140,220,140,0.6)' : 'rgba(255,120,140,0.6)';
  ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(phaseText, bx + phaseW / 2, 30);
  // weather chip + timer + counters on one dark strip to the right
  const strip = weather + '   ' + timer + '   HOSTILES ' + hostiles + ' · KILLS ' + kills + ' · BUILT ' + built;
  ctx.font = 'bold 12px Verdana, sans-serif';
  const sw = ctx.measureText(strip).width + 28;
  const sx = bx + phaseW + 10;
  ctx.fillStyle = PANEL;
  rr(ctx, sx, 14, sw, 30, 15); ctx.fill();
  ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = weather.indexOf('STORM') >= 0 ? '#ff9ecf' : '#cfe8ff';
  ctx.textAlign = 'center';
  ctx.fillText(strip, sx + sw / 2, 30);
}

function phaseLabel(s) {
  if (s.phase === 'day') return 'DAY 1 · SAFE HARVEST';
  if (s.phase === 'storm') return 'NIGHT 1 · RUSTMOON HUNT';
  if (s.phase === 'night') return 'NIGHT 1 · RUSTMOON HUNT';
  if (s.phase === 'results') return 'NIGHT 1 · SURVIVED';
  return 'DAY 1 · SAFE HARVEST';
}

// Boss health bar, top-center under the banner.
export function drawBossBar(ctx, boss) {
  const w = 420, x = W / 2 - w / 2, y = 56;
  panel(ctx, x - 8, y - 6, w + 16, 40, 10);
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(boss.name, x, y + 8);
  ctx.textAlign = 'right';
  ctx.fillText(boss.hp + ' / ' + boss.maxHp, x + w, y + 8);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  rr(ctx, x, y + 20, w, 9, 4); ctx.fill();
  const frac = Math.max(0, boss.hp / boss.maxHp);
  const g = ctx.createLinearGradient(x, y + 20, x + w, y + 20);
  g.addColorStop(0, '#ff3a3a'); g.addColorStop(1, '#ff9a3a');
  ctx.fillStyle = g;
  rr(ctx, x, y + 20, Math.max(9, w * frac), 9, 4); ctx.fill();
}

// Circular radar, top-right, with N marker and legend.
export function drawRadar(ctx, s, opts) {
  const o = opts || {};
  const cx = 1196, cy = 92, r = 62;
  ctx.fillStyle = 'rgba(10,14,18,0.9)';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,110,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.66, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.33, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
  // N marker
  ctx.fillStyle = INK; ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('N', cx, cy - r + 9);
  // sweep
  const sweep = (s.t || 0) * 0.7;
  const sg = ctx.createConicGradient ? null : null;
  ctx.strokeStyle = 'rgba(120,255,170,0.5)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(sweep) * r, cy + Math.sin(sweep) * r); ctx.stroke();
  // blips: base at center, stalkers red triangles, nodes green diamonds
  const toRadar = (wx, wy) => {
    const dx = (wx - s.hero.x) / 1300, dy = (wy - s.hero.y) / 1300;
    return [cx + dx * r * 0.9, cy + dy * r * 0.9];
  };
  ctx.fillStyle = AMBER;
  ctx.fillRect(cx - 3, cy - 3, 6, 6);
  for (const n of s.nodes || []) {
    const [bx, by] = toRadar(n.x, n.y);
    if (Math.hypot(bx - cx, by - cy) > r - 4) continue;
    ctx.fillStyle = '#5affb4';
    ctx.beginPath(); ctx.moveTo(bx, by - 4); ctx.lineTo(bx + 4, by); ctx.lineTo(bx, by + 4); ctx.lineTo(bx - 4, by);
    ctx.closePath(); ctx.fill();
  }
  for (const c of s.creatures || []) {
    const [bx, by] = toRadar(c.x, c.y);
    if (Math.hypot(bx - cx, by - cy) > r - 4) continue;
    ctx.fillStyle = '#ff4a3a';
    ctx.beginPath(); ctx.moveTo(bx, by - 5); ctx.lineTo(bx + 5, by + 4); ctx.lineTo(bx - 5, by + 4);
    ctx.closePath(); ctx.fill();
  }
  if (s.boss) {
    const [bx, by] = toRadar(s.boss.x, s.boss.y);
    ctx.fillStyle = '#ff3a3a';
    ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
  }
  // legend under the radar
  pill(ctx, '▲ STALKER   ■ BASE   ◆ NODE', cx, cy + r + 16, { size: 10 });
}

// Objectives checklist, top-right under the radar.
export function drawObjectives(ctx, s) {
  const x = 1010, y = 208, w = 256, h = 96;
  panel(ctx, x, y, w, h, 10);
  ctx.fillStyle = AMBER; ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('OBJECTIVES', x + 12, y + 16);
  ctx.font = '12px Verdana, sans-serif';
  s.objectives.forEach((ob, i) => {
    const oy = y + 40 + i * 20;
    const done = ob.done >= ob.need;
    ctx.fillStyle = done ? '#7be07b' : INK;
    ctx.fillText((done ? '✓ ' : '○ ') + ob.text, x + 12, oy);
    ctx.textAlign = 'right';
    ctx.fillStyle = done ? '#7be07b' : DIM;
    ctx.fillText(ob.done + '/' + ob.need, x + w - 12, oy);
    ctx.textAlign = 'left';
  });
}

// Fabricator panel, left edge. Open: all 5 recipes. Closed: one bar.
export function drawFabricator(ctx, s) {
  if (!s.fabOpen) {
    ctx.save();
    ctx.translate(16, 330);
    ctx.fillStyle = PANEL;
    rr(ctx, 0, 0, 34, 190, 8); ctx.fill();
    ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = AMBER; ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.save(); ctx.translate(17, 95); ctx.rotate(-Math.PI / 2);
    ctx.fillText('FIELD FABRICATOR  [C]', 0, 0);
    ctx.restore();
    ctx.restore();
    return;
  }
  const x = 14, y = 150, w = 268, h = 340;
  panel(ctx, x, y, w, h, 10);
  ctx.fillStyle = AMBER; ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('FIELD FABRICATOR', x + 12, y + 18);
  ctx.fillStyle = '#7be07b'; ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('FABRICATOR ONLINE', x + w - 12, y + 18);
  ctx.textAlign = 'left';
  // resource counts
  ctx.font = 'bold 12px Verdana, sans-serif';
  [['RUST', s.res.rust, '#e08a4a'], ['PLATE', s.res.plate, '#c9d1d8'], ['GLOW', s.res.glow, '#5affb4']].forEach(([n, v, c], i) => {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(x + 20 + i * 80, y + 42, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillText(n + ' ' + v, x + 30 + i * 80, y + 42);
  });
  RECIPES.forEach((r, i) => {
    const ry = y + 62 + i * 54;
    const afford = s.res.rust >= r.cost[0] && s.res.plate >= r.cost[1] && s.res.glow >= r.cost[2];
    ctx.fillStyle = afford ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.25)';
    rr(ctx, x + 8, ry, w - 16, 48, 7); ctx.fill();
    ctx.strokeStyle = afford ? 'rgba(255,196,110,0.4)' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = INK; ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.fillText(r.name, x + 16, ry + 13);
    ctx.fillStyle = '#7ec8ff'; ctx.font = 'bold 10px Verdana, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(r.tag, x + w - 16, ry + 13);
    ctx.textAlign = 'left';
    ctx.fillStyle = DIM; ctx.font = '11px Verdana, sans-serif';
    ctx.fillText(r.cost[0] + ' RUST · ' + r.cost[1] + ' PLATE · ' + r.cost[2] + ' GLOW', x + 16, ry + 28);
    ctx.fillStyle = '#c9e8c9'; ctx.font = '11px Verdana, sans-serif';
    ctx.fillText(r.effect, x + 16, ry + 42);
  });
}

// 8-slot hotbar, bottom center, with counts.
export function drawHotbar(ctx, s) {
  const slot = 58, gap = 6, total = 8 * slot + 7 * gap;
  const x0 = W / 2 - total / 2, y = H - 78;
  panel(ctx, x0 - 10, y - 8, total + 20, slot + 20, 12);
  HOTBAR.forEach((h, i) => {
    const x = x0 + i * (slot + gap);
    const sel = s.selected === i;
    ctx.fillStyle = sel ? 'rgba(255,176,58,0.28)' : 'rgba(0,0,0,0.45)';
    rr(ctx, x, y, slot, slot, 8); ctx.fill();
    ctx.strokeStyle = sel ? AMBER : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = sel ? 2 : 1; ctx.stroke();
    ctx.fillStyle = sel ? AMBER : DIM;
    ctx.font = 'bold 10px Verdana, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(String(i + 1), x + 5, y + 4);
    drawHotbarIcon(ctx, h.id, x + slot / 2, y + 28);
    ctx.fillStyle = INK; ctx.font = '10px Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(h.name, x + slot / 2, y + slot - 9);
    // count badge for items
    const count = hotbarCount(s, h.id);
    if (count != null) {
      ctx.fillStyle = count > 0 ? '#7be07b' : '#ff7a6a';
      ctx.font = 'bold 11px Verdana, sans-serif';
      ctx.textAlign = 'right'; ctx.textBaseline = 'top';
      ctx.fillText('x' + count, x + slot - 5, y + 4);
    }
  });
  // selected tool description line
  const sel = HOTBAR[s.selected];
  ctx.fillStyle = INK; ctx.font = '12px Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('[' + (s.selected + 1) + '] ' + sel.name + ' — ' + sel.desc, W / 2, y - 22);
}

function hotbarCount(s, id) {
  if (id === 'gel') return Math.floor(s.res.glow / 1) > 0 ? 2 : 0;
  if (id === 'wall') return Math.floor(s.res.plate / 3);
  if (id === 'beacon') return Math.min(Math.floor(s.res.rust / 2), Math.floor(s.res.glow / 2));
  if (id === 'scrap') return s.res.rust;
  if (id === 'cell') return s.res.glow;
  return null;
}

function drawHotbarIcon(ctx, id, cx, cy) {
  ctx.save(); ctx.translate(cx, cy);
  ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (id === 'cutter') {
    ctx.strokeStyle = '#ffe9a8';
    ctx.beginPath(); ctx.moveTo(-12, 8); ctx.lineTo(12, -8); ctx.stroke();
    ctx.strokeStyle = '#8d99a6';
    ctx.beginPath(); ctx.moveTo(-12, 8); ctx.lineTo(-16, 12); ctx.stroke();
  } else if (id === 'lance') {
    ctx.strokeStyle = '#8ef2ff';
    ctx.beginPath(); ctx.moveTo(-14, 4); ctx.lineTo(14, -4); ctx.stroke();
    ctx.fillStyle = '#eafcff';
    ctx.beginPath(); ctx.arc(16, -5, 3, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'aegis') {
    ctx.strokeStyle = '#7ec8ff';
    ctx.beginPath(); ctx.arc(0, 4, 12, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, 4); ctx.lineTo(12, 4); ctx.stroke();
  } else if (id === 'gel') {
    ctx.fillStyle = '#5affb4';
    rr(ctx, -8, -8, 16, 16, 4); ctx.fill();
    ctx.fillStyle = '#0d3a24';
    ctx.font = 'bold 10px Verdana'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('+', 0, 1);
  } else if (id === 'wall') {
    ctx.fillStyle = '#b9c2cc';
    ctx.fillRect(-12, -6, 24, 12);
    ctx.strokeStyle = '#2c343c'; ctx.lineWidth = 1.5; ctx.strokeRect(-12, -6, 24, 12);
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, 6); ctx.stroke();
  } else if (id === 'beacon') {
    ctx.strokeStyle = '#3a3f45'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -6); ctx.stroke();
    ctx.fillStyle = '#ffb03a';
    ctx.beginPath(); ctx.arc(0, -9, 5, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'scrap') {
    ctx.fillStyle = '#e08a4a';
    ctx.beginPath(); ctx.moveTo(-10, 6); ctx.lineTo(0, -10); ctx.lineTo(10, 6); ctx.closePath(); ctx.fill();
  } else if (id === 'cell') {
    ctx.fillStyle = '#5affb4';
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0d3a24';
    ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Comms ticker, bottom center above the hotbar.
export function drawComms(ctx, s) {
  const text = '[VESSA COMMS] ' + s.comms;
  ctx.font = 'bold 13px Verdana, sans-serif';
  const tw = ctx.measureText(text).width;
  const w = Math.min(tw + 28, W - 40);
  const x = W / 2 - w / 2, y = H - 118;
  ctx.fillStyle = 'rgba(12,8,10,0.82)';
  rr(ctx, x, y, w, 26, 13); ctx.fill();
  ctx.strokeStyle = 'rgba(255,176,58,0.4)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = AMBER; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, W / 2, y + 14);
  // toast line above the ticker when present
  if (s.toast && s.toastT > 0) {
    ctx.fillStyle = '#7be07b'; ctx.font = 'bold 14px Verdana, sans-serif';
    ctx.fillText(s.toast, W / 2, y - 22);
  }
}

// Thin controls bar at the very bottom.
export function drawControls(ctx, s) {
  ctx.fillStyle = 'rgba(10,6,8,0.9)';
  ctx.fillRect(0, H - 18, W, 18);
  ctx.fillStyle = DIM; ctx.font = '11px Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('WASD move · Click / E harvest · 1–8 tools · F build · C fabricator · P pause · M mute', W / 2, H - 9);
}

// Results screen: full-screen summary, no gameplay HUD.
export function drawResults(ctx, s) {
  const r = s.results;
  // dimmed dusk backdrop
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241028'); g.addColorStop(0.6, '#4a2330'); g.addColorStop(1, '#1a0d0e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, W, H);
  // giant dim moon
  ctx.beginPath(); ctx.arc(1060, 120, 70, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(240,220,190,0.14)'; ctx.fill();
  ctx.fillStyle = 'rgba(180,140,90,0.10)';
  ctx.beginPath(); ctx.arc(1036, 100, 12, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1082, 140, 15, 0, Math.PI * 2); ctx.fill();
  const px = 300, py = 96, pw = 680, ph = 540;
  ctx.fillStyle = 'rgba(14,9,11,0.94)';
  rr(ctx, px, py, pw, ph, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,176,58,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 30px Verdana, sans-serif';
  ctx.fillText('NIGHT 1 SURVIVED — VESSA-4 HOLDS', W / 2, py + 42);
  ctx.fillStyle = DIM; ctx.font = '14px Verdana, sans-serif';
  ctx.fillText('Dawn breaks over the rust flats. The base still stands.', W / 2, py + 74);
  ctx.strokeStyle = 'rgba(255,196,110,0.3)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(px + 40, py + 96); ctx.lineTo(px + pw - 40, py + 96); ctx.stroke();
  // stats table
  const rows = [
    ['Score this night', '+' + r.scoreNight + ' pts'],
    ['Total score', r.score + ' pts'],
    ['Stalkers driven off / slain', r.drivenOff + ' driven off · ' + r.kills + ' slain'],
    ['Salvage gathered', r.rust + ' RUST · ' + r.plate + ' PLATE · ' + r.glow + ' GLOW'],
    ['Structures standing', r.structures + ' of ' + r.structuresBuilt + ' built'],
  ];
  ctx.font = '14px Verdana, sans-serif';
  rows.forEach(([label, val], i) => {
    const ry = py + 122 + i * 28;
    ctx.fillStyle = DIM; ctx.textAlign = 'left';
    ctx.fillText(label, px + 48, ry);
    ctx.fillStyle = INK; ctx.textAlign = 'right'; ctx.font = 'bold 14px Verdana, sans-serif';
    ctx.fillText(val, px + pw - 48, ry);
    ctx.font = '14px Verdana, sans-serif';
  });
  // per-system status block
  const by = py + 276;
  ctx.fillStyle = AMBER; ctx.font = 'bold 13px Verdana, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('BASE & SUIT STATUS', px + 48, by);
  const sysRows = [
    ['Base integrity', r.baseIntegrity, '#7be07b'],
    ['Suit energy', r.suitEnergy, '#7ec8ff'],
  ];
  sysRows.forEach(([label, frac, color], i) => {
    const ry = by + 26 + i * 30;
    ctx.fillStyle = INK; ctx.font = '12px Verdana, sans-serif';
    ctx.fillText(label, px + 48, ry);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, px + 200, ry - 7, 300, 12, 6); ctx.fill();
    ctx.fillStyle = color;
    rr(ctx, px + 200, ry - 7, Math.max(12, 300 * frac), 12, 6); ctx.fill();
    ctx.fillStyle = INK; ctx.textAlign = 'right'; ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.fillText(Math.round(frac * 100) + '%', px + pw - 48, ry);
    ctx.textAlign = 'left'; ctx.font = '12px Verdana, sans-serif';
  });
  ctx.fillStyle = INK; ctx.font = '12px Verdana, sans-serif';
  ctx.fillText('Beacon grid: ' + r.beaconGrid, px + 48, by + 86);
  ctx.fillStyle = '#7be07b';
  ctx.fillText('All 3 beacons warm — stalkers slowed in the light', px + 48, by + 106);
  // score-per-night bar graph
  const gy = py + 396;
  ctx.fillStyle = AMBER; ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillText('SCORE PER NIGHT', px + 48, gy);
  const nights = r.nightScores;
  const maxV = Math.max(...nights, 1);
  nights.forEach((v, i) => {
    const bx = px + 48 + i * 150;
    const bh = Math.max(8, (v / maxV) * 44);
    ctx.fillStyle = i === nights.length - 1 ? '#ffb03a' : '#5a6672';
    ctx.fillRect(bx, gy + 56 - bh, 110, bh);
    ctx.fillStyle = INK; ctx.font = 'bold 12px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(String(v), bx + 55, gy + 56 - bh - 10);
    ctx.fillStyle = DIM; ctx.font = '11px Verdana, sans-serif';
    ctx.fillText('NIGHT ' + (i + 1), bx + 55, gy + 70);
    ctx.textAlign = 'left';
  });
  ctx.strokeStyle = 'rgba(255,196,110,0.3)';
  ctx.beginPath(); ctx.moveTo(px + 40, gy + 56); ctx.lineTo(px + pw - 40, gy + 56); ctx.stroke();
  // teaser + key hints
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 14px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Night 2 comes at dusk — visit the fabricator first', W / 2, py + ph - 40);
  ctx.fillStyle = DIM; ctx.font = '12px Verdana, sans-serif';
  ctx.fillText('Press Enter for the fabricator  ·  S to save  ·  Esc for title', W / 2, py + ph - 18);
}
