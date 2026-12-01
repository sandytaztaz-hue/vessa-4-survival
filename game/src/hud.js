// VESSA-4 HUD: dark glass panels with thin bright borders, glossy bars and
// crisp text. Layout matches the reference exactly: stats top-left, phase
// banner top-centre, radar top-right, fabricator on the left, comms and the
// hotbar along the bottom.

import { VIEW_W, VIEW_H, STATS, RECIPES, TOOLS, HOTBAR } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glass(ctx, x, y, w, h, r, border) {
  ctx.fillStyle = 'rgba(10,16,20,0.82)';
  rr(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = border || 'rgba(120,200,190,0.45)';
  ctx.lineWidth = 1.2;
  rr(ctx, x, y, w, h, r);
  ctx.stroke();
}

function glossyBar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, color);
  g.addColorStop(1, shade(color, -0.45));
  ctx.fillStyle = g;
  const fw = Math.max(h, w * Math.min(1, Math.max(0, frac)));
  rr(ctx, x, y, fw, h, h / 2);
  ctx.fill();
  const gloss = ctx.createLinearGradient(x, y, x, y + h * 0.55);
  gloss.addColorStop(0, 'rgba(255,255,255,0.5)');
  gloss.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gloss;
  rr(ctx, x, y, fw, h * 0.55, h / 2);
  ctx.fill();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + 255 * amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + 255 * amt));
  const b = Math.max(0, Math.min(255, (n & 255) + 255 * amt));
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

const BAR_COLORS = {
  HEALTH: '#ff5a6a', 'HUNGER': '#5ce08a', 'THERMAL / O2': '#ffb13e', 'SUIT ENERGY': '#57c8ff',
};

export function drawStatsPanel(ctx, stats, stock) {
  const x = 14, y = 12, w = 216, h = 138;
  glass(ctx, x, y, w, h, 12);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  let cy = y + 18;
  for (const s of STATS) {
    const v = Math.round(stats[s]);
    ctx.font = '700 11px Arial, sans-serif';
    ctx.fillStyle = '#cfe8e2';
    ctx.fillText(s, x + 12, cy);
    ctx.font = '700 11px Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(s === 'HEALTH' ? `${v} / 100` : `${v}%`, x + w - 12, cy);
    ctx.textAlign = 'left';
    glossyBar(ctx, x + 12, cy + 7, w - 24, 7, v / 100, BAR_COLORS[s]);
    cy += 27;
  }
  // Resource chips.
  const chips = [['RUST', stock.RUST, '#ff9a5a'], ['PLATE', stock.PLATE, '#c8ccd2'], ['GLOW', stock.GLOW, '#7df0b2']];
  let cx = x + 12;
  ctx.font = '700 11px Arial, sans-serif';
  for (const [name, n, color] of chips) {
    const label = `${name} ${n}`;
    const cw = ctx.measureText(label).width + 22;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    rr(ctx, cx, y + h - 24, cw, 17, 8);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx + 9, y + h - 15.5, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eef6f2';
    ctx.fillText(label, cx + 16, y + h - 15);
    cx += cw + 6;
  }
}

export function drawBanner(ctx, view) {
  const cx = VIEW_W / 2;
  const phaseText = `${view.phase} · ${view.phaseLabel}`;
  const storm = view.weather === 'ION STORM';
  ctx.font = '800 13px Arial, sans-serif';
  const pw = ctx.measureText(phaseText).width + 30;
  const ww = 118;
  const tw = 62;
  const cw = ctx.measureText(`HOSTILES ${view.hostiles} · KILLS ${view.kills} · BUILT ${view.built}`).width + 24;
  const total = pw + ww + tw + cw + 36;
  const x0 = cx - total / 2;
  glass(ctx, x0, 12, total, 34, 17, 'rgba(140,220,210,0.5)');
  // Phase pill.
  const phaseColor = view.phase.startsWith('NIGHT') ? '#ff5a6a' : storm ? '#ff7ad9' : '#2fbf7f';
  ctx.fillStyle = phaseColor;
  rr(ctx, x0 + 6, 18, pw, 22, 11);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(phaseText, x0 + 6 + pw / 2, 29.5);
  // Weather chip.
  let wx = x0 + 6 + pw + 6;
  ctx.strokeStyle = storm ? '#ff7ad9' : 'rgba(200,230,225,0.7)';
  ctx.lineWidth = 1.2;
  rr(ctx, wx, 18, ww, 22, 11);
  ctx.stroke();
  ctx.fillStyle = storm ? '#ffd7ef' : '#dff5ef';
  ctx.font = '700 11px Arial, sans-serif';
  ctx.fillText(storm ? '⚡ ION STORM' : view.weather, wx + ww / 2, 29.5);
  // Timer.
  wx += ww + 6;
  ctx.fillStyle = '#ffd23e';
  ctx.font = '800 13px Arial, sans-serif';
  ctx.fillText(view.timer, wx + tw / 2, 29.5);
  // Counters.
  wx += tw + 6;
  ctx.fillStyle = '#e8f2ee';
  ctx.font = '700 11px Arial, sans-serif';
  ctx.fillText(`HOSTILES ${view.hostiles} · KILLS ${view.kills} · BUILT ${view.built}`, wx + cw / 2, 29.5);

  // Boss bar directly under the banner.
  if (view.boss) {
    const bx = cx - 130, by = 54;
    glass(ctx, bx, by, 260, 30, 9, 'rgba(255,90,70,0.6)');
    ctx.fillStyle = '#ffb0a0';
    ctx.font = '800 11px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(view.boss.name, bx + 12, by + 9);
    ctx.textAlign = 'right';
    ctx.fillText(`${view.boss.hp} / ${view.boss.max}`, bx + 248, by + 9);
    ctx.textAlign = 'center';
    glossyBar(ctx, bx + 12, by + 17, 236, 7, view.boss.hp / view.boss.max, '#ff4d6a');
  }
}

export function drawRadar(ctx, view) {
  const cx = 1202, cy = 78, r = 62;
  ctx.fillStyle = 'rgba(8,14,16,0.85)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,220,210,0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(140,220,210,0.25)';
  ctx.lineWidth = 1;
  for (const rr2 of [20, 40]) {
    ctx.beginPath();
    ctx.arc(cx, cy, rr2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
  ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
  ctx.stroke();
  // Sweep highlight inside the radar.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
  ctx.clip();
  const grad = ctx.createLinearGradient(cx, cy - r, cx + r, cy + r);
  grad.addColorStop(0, 'rgba(87,230,180,0.0)');
  grad.addColorStop(1, 'rgba(87,230,180,0.10)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, r, -0.9, 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // North marker.
  ctx.fillStyle = '#dff5ef';
  ctx.font = '700 11px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - r + 12);
  ctx.fillText('S', cx, cy + r - 6);
  // Base at centre, nodes as green diamonds, stalkers as red triangles.
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  const nodeRng = [[-30, -18], [24, -30], [-14, 28], [34, 12], [-38, 4], [10, 34], [44, -8], [-6, -40]];
  ctx.fillStyle = '#7df0b2';
  const count = view.radar?.nodes ?? 6;
  for (let i = 0; i < count; i++) {
    const [dx, dy] = nodeRng[i % nodeRng.length];
    ctx.save();
    ctx.translate(cx + dx, cy + dy);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-2.5, -2.5, 5, 5);
    ctx.restore();
  }
  const stRng = [[-44, -34], [40, -40], [46, 30], [-40, 38]];
  ctx.fillStyle = '#ff5a4a';
  const scount = view.radar?.stalkers ?? (view.stalkers ? view.stalkers.length : 0);
  for (let i = 0; i < scount; i++) {
    const [dx, dy] = stRng[i % stRng.length];
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy + dy - 5);
    ctx.lineTo(cx + dx + 5, cy + dy + 4);
    ctx.lineTo(cx + dx - 5, cy + dy + 4);
    ctx.closePath();
    ctx.fill();
  }
  // Legend chips under the radar, right-aligned to the radar's right edge.
  const legends = [['▲ STALKER', '#ff5a4a'], ['■ BASE', '#ffd23e'], ['◆ NODE', '#7df0b2']];
  ctx.font = '700 10px Arial, sans-serif';
  const widths = legends.map(([text]) => ctx.measureText(text).width + 12);
  let lx = cx + r - widths.reduce((a, b) => a + b, 0) - (legends.length - 1) * 5;
  for (let li = 0; li < legends.length; li++) {
    const [text, color] = legends[li];
    const w = widths[li];
    ctx.fillStyle = 'rgba(8,14,16,0.8)';
    rr(ctx, lx, cy + r + 8, w, 17, 8);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, lx + 6, cy + r + 17);
    lx += w + 5;
  }
  // Buttons: CRAFT/HIDE and AUDIO.
  const by = cy + r + 32;
  const b1 = view.fabOpen ? 'HIDE [E]' : 'CRAFT [E]';
  ctx.font = '700 11px Arial, sans-serif';
  const w1 = ctx.measureText(b1).width + 20;
  const w2 = ctx.measureText('AUDIO ON [M]').width + 20;
  const bx = cx + r - w1 - w2 - 8;
  glass(ctx, bx, by, w1, 24, 8, 'rgba(160,220,210,0.5)');
  ctx.fillStyle = '#dff5ef';
  ctx.textAlign = 'center';
  ctx.fillText(b1, bx + w1 / 2, by + 13);
  glass(ctx, bx + w1 + 8, by, w2, 24, 8, 'rgba(160,220,210,0.5)');
  ctx.fillStyle = '#dff5ef';
  ctx.fillText('AUDIO ON [M]', bx + w1 + 8 + w2 / 2, by + 13);
}

export function drawFabricator(ctx, view) {
  const x = 14, y = 164, w = 216;
  const open = !!view.fabOpen;
  const rows = open ? RECIPES.length : 0;
  const h = 34 + (open ? 26 + rows * 52 : 0);
  glass(ctx, x, y, w, h, 12);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#cfe8e2';
  ctx.font = '800 12px Arial, sans-serif';
  ctx.fillText('FIELD FABRICATOR', x + 12, y + 17);
  const badge = view.fabState === 'FABRICATOR ONLINE' ? 'ONLINE' : view.fabState;
  const online = badge === 'FABRICATOR ONLINE';
  ctx.font = '700 9px Arial, sans-serif';
  const bw = ctx.measureText(badge).width + 14;
  ctx.fillStyle = online ? 'rgba(120,90,255,0.85)' : 'rgba(255,255,255,0.12)';
  rr(ctx, x + w - bw - 10, y + 8, bw, 17, 8);
  ctx.fill();
  ctx.fillStyle = online ? '#ffffff' : '#b8c8c2';
  ctx.textAlign = 'center';
  ctx.fillText(badge, x + w - bw / 2 - 10, y + 17);
  ctx.textAlign = 'left';
  if (!open) return;
  // Resource counts.
  const chips = [['RUST', view.stock.RUST], ['PLATE', view.stock.PLATE], ['GLOW', view.stock.GLOW]];
  let cx = x + 12;
  ctx.font = '800 13px Arial, sans-serif';
  for (const [name, n] of chips) {
    const cw = (w - 24 - 12) / 3;
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    rr(ctx, cx, y + 32, cw, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(String(n), cx + cw / 2, y + 42);
    ctx.font = '700 8px Arial, sans-serif';
    ctx.fillStyle = '#9fb8b0';
    ctx.fillText(name, cx + cw / 2, y + 52);
    ctx.font = '800 13px Arial, sans-serif';
    cx += cw + 6;
  }
  // Recipes.
  let ry = y + 66;
  ctx.textAlign = 'left';
  for (const r of RECIPES) {
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    rr(ctx, x + 8, ry, w - 16, 48, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,200,190,0.25)';
    ctx.lineWidth = 1;
    rr(ctx, x + 8, ry, w - 16, 48, 7);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11.5px Arial, sans-serif';
    ctx.fillText(r.name, x + 16, ry + 12);
    ctx.fillStyle = '#7df0d8';
    ctx.font = '700 8px Arial, sans-serif';
    const tw = ctx.measureText(r.tag).width + 10;
    ctx.fillStyle = 'rgba(87,230,200,0.25)';
    rr(ctx, x + w - tw - 16, ry + 5, tw, 13, 6);
    ctx.fill();
    ctx.fillStyle = '#8ff5dd';
    ctx.textAlign = 'center';
    ctx.fillText(r.tag, x + w - tw / 2 - 16, ry + 12);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffb13e';
    ctx.font = '700 10px Arial, sans-serif';
    ctx.fillText(r.costText, x + 16, ry + 27);
    ctx.fillStyle = '#b8c8c2';
    ctx.font = '400 10px Arial, sans-serif';
    ctx.fillText(r.effect, x + 16, ry + 40);
    ry += 52;
  }
}

export function drawComms(ctx, view) {
  const cx = VIEW_W / 2;
  ctx.font = '700 13px Arial, sans-serif';
  const text = `[VESSA COMMS] ${view.comms}`;
  const w = Math.min(720, ctx.measureText(text).width + 28);
  const y = 618;
  ctx.fillStyle = 'rgba(8,12,14,0.85)';
  rr(ctx, cx - w / 2, y, w, 26, 13);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,62,0.35)';
  ctx.lineWidth = 1;
  rr(ctx, cx - w / 2, y, w, 26, 13);
  ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + 14);
  // Current tool line.
  const tool = TOOLS[view.tool - 1];
  ctx.fillStyle = '#e8f2ee';
  ctx.font = '700 12.5px Arial, sans-serif';
  ctx.fillText(`[${tool.id}] ${tool.name} — ${tool.desc}`, cx, y + 40);
}

export function drawHotbar(ctx, view) {
  const slot = 52, gap = 6;
  const total = HOTBAR.length * slot + (HOTBAR.length - 1) * gap;
  const x0 = (VIEW_W - total) / 2;
  const y = 668;
  ctx.textBaseline = 'middle';
  HOTBAR.forEach((item, i) => {
    const x = x0 + i * (slot + gap);
    const active = item.slot === view.tool;
    ctx.fillStyle = active ? 'rgba(30,80,78,0.9)' : 'rgba(10,16,20,0.85)';
    rr(ctx, x, y, slot, 44, 9);
    ctx.fill();
    ctx.strokeStyle = active ? '#57e6c8' : 'rgba(140,200,190,0.4)';
    ctx.lineWidth = active ? 2 : 1.2;
    rr(ctx, x, y, slot, 44, 9);
    ctx.stroke();
    ctx.fillStyle = '#9fb8b0';
    ctx.font = '700 10px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(item.slot), x + 6, y + 10);
    // Icon: a small drawn glyph per slot kind.
    drawSlotIcon(ctx, x + slot / 2, y + 22, item);
    if (item.count !== null) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10px Arial, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`x${item.count}`, x + slot - 5, y + 38);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cfe8e2';
    ctx.font = '700 8px Arial, sans-serif';
    ctx.fillText(item.label, x + slot / 2, y + 40);
  });
}

function drawSlotIcon(ctx, cx, cy, item) {
  ctx.save();
  ctx.translate(cx, cy);
  if (item.label === 'CUTTER') {
    ctx.strokeStyle = '#57e6ff';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-14, 4); ctx.lineTo(12, -4); ctx.stroke();
    ctx.fillStyle = '#57e6ff';
    ctx.beginPath(); ctx.moveTo(12, -4); ctx.lineTo(20, 0); ctx.lineTo(12, 4); ctx.closePath(); ctx.fill();
  } else if (item.label === 'LANCE') {
    ctx.strokeStyle = '#ffb13e';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(10, 0); ctx.stroke();
    ctx.fillStyle = '#ffb13e';
    ctx.beginPath(); ctx.moveTo(10, -4); ctx.lineTo(18, 0); ctx.lineTo(10, 4); ctx.closePath(); ctx.fill();
  } else if (item.label === 'AEGIS') {
    ctx.strokeStyle = '#8fb8ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 10, -Math.PI * 0.75, Math.PI * 0.75); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 5, -Math.PI * 0.75, Math.PI * 0.75); ctx.stroke();
  } else if (item.label === 'GEL') {
    ctx.fillStyle = '#7df0b2';
    rr(ctx, -9, -6, 18, 12, 4); ctx.fill();
  } else if (item.label === 'WALL') {
    ctx.fillStyle = '#c8ccd2';
    rr(ctx, -10, -7, 20, 14, 2); ctx.fill();
    ctx.fillStyle = '#565e66';
    ctx.fillRect(-10, 0, 20, 2);
  } else if (item.label === 'BEACON') {
    ctx.fillStyle = '#ffb13e';
    ctx.beginPath(); ctx.arc(0, -4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8b939c';
    ctx.fillRect(-1.5, 1, 3, 8);
  } else {
    ctx.strokeStyle = 'rgba(160,180,175,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export function drawTitleBlock(ctx) {
  const x = 16, y = 528;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffd23e';
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillText('VESSA-4 ORBIT · SECTOR 07', x, y);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 52px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.fillText('VESSA-4', x, y + 52);
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText('RUSTMOON SALVAGE', x, y + 74);
}

export function drawHud(ctx, view) {
  drawStatsPanel(ctx, view.stats, view.stock);
  drawBanner(ctx, view);
  drawRadar(ctx, view);
  drawFabricator(ctx, view);
  drawComms(ctx, view);
  drawHotbar(ctx, view);
  if (view.titleBlock) drawTitleBlock(ctx);
  if (view.message) {
    ctx.font = '700 13px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(view.message).width + 28;
    ctx.fillStyle = 'rgba(8,12,14,0.85)';
    rr(ctx, VIEW_W / 2 - w / 2, 590, w, 26, 13);
    ctx.fill();
    ctx.fillStyle = '#dff5ef';
    ctx.fillText(view.message, VIEW_W / 2, 603);
  }
}
