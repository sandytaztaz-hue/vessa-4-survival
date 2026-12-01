// render.js — all canvas drawing for Vessa-4: top-down world, side-profile scenes,
// the Rust Colossus, the four distinct stalkers, and every structure. Shaded vector
// art with depth: gradients, rim light, glow falloff, soft shadows, dust and embers.

export const W = 1280;
export const H = 720;

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function pill(ctx, text, cx, y, opts) {
  const o = opts || {};
  ctx.font = (o.bold ? 'bold ' : '') + (o.size || 13) + 'px "Segoe UI", Verdana, sans-serif';
  const tw = ctx.measureText(text).width;
  const pad = o.pad || 9;
  const w = tw + pad * 2;
  const h = (o.size || 13) + 11;
  const x = cx - w / 2;
  ctx.fillStyle = o.bg || 'rgba(12,8,10,0.82)';
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (o.border) { ctx.strokeStyle = o.border; ctx.lineWidth = 1; ctx.stroke(); }
  ctx.fillStyle = o.color || '#f5e6c8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + h / 2 + 0.5);
  return { x, y, w, h };
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function shadow(ctx, x, y, rx, ry, alpha) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,' + (alpha || 0.35) + ')';
  ctx.fill();
}

export function glow(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha == null ? 0.55 : alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------ palettes
export const PALETTES = {
  dusk: {
    skyTop: '#3a2350', skyMid: '#7a3d5e', skyLow: '#e08a4a',
    ground: '#6e3524', groundDark: '#4a2318', groundLight: '#8a4a30',
    moon: '#f2d9b0', moonGlow: 'rgba(242,217,176,0.5)',
    fog: 'rgba(122,61,94,0.25)',
  },
  night: {
    skyTop: '#060d18', skyMid: '#0d2233', skyLow: '#123a44',
    ground: '#4a2c22', groundDark: '#2e1a14', groundLight: '#6b4230',
    moon: '#dfe9e4', moonGlow: 'rgba(190,220,215,0.45)',
    fog: 'rgba(10,30,40,0.3)',
  },
  storm: {
    skyTop: '#2a0a2e', skyMid: '#6e1f4d', skyLow: '#c33a5e',
    ground: '#54262a', groundDark: '#38161d', groundLight: '#74343a',
    moon: '#e8b8c8', moonGlow: 'rgba(232,150,180,0.4)',
    fog: 'rgba(110,31,77,0.3)',
  },
};

// ------------------------------------------------------------------ top-down ground
export function drawGroundTop(ctx, s, cam, pal) {
  ctx.fillStyle = pal.ground;
  ctx.fillRect(0, 0, W, H);
  // large soft shading patches
  for (let i = 0; i < 10; i++) {
    const px = ((i * 397) % 1280), py = ((i * 251) % 720);
    const g = ctx.createRadialGradient(px, py, 0, px, py, 260);
    g.addColorStop(0, i % 2 ? 'rgba(0,0,0,0.16)' : 'rgba(255,180,110,0.07)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(px - 260, py - 260, 520, 520);
  }
  const toScreen = (wx, wy) => [(wx - cam.cx) * cam.scale + W / 2, (wy - cam.cy) * cam.scale + H / 2];
  // craters
  for (const c of s.craters || []) {
    const [x, y] = toScreen(c.x, c.y);
    const r = c.r * cam.scale;
    if (x < -r || x > W + r || y < -r || y > H + r) continue;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fillStyle = pal.groundDark; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x - r * 0.15, y - r * 0.18, r * 0.7, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, 0, Math.PI * 0.9, Math.PI * 1.7);
    ctx.strokeStyle = 'rgba(255,200,140,0.18)'; ctx.lineWidth = 2; ctx.stroke();
  }
  // cracks
  ctx.strokeStyle = 'rgba(20,8,6,0.5)'; ctx.lineWidth = 2;
  for (const c of s.cracks || []) {
    const [x, y] = toScreen(c.x, c.y);
    const [x2, y2] = toScreen(c.x2, c.y2);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
  }
  // scattered stones with a light edge
  for (const st of s.stones || []) {
    const [x, y] = toScreen(st.x, st.y);
    const r = Math.max(1.5, st.r * cam.scale);
    if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = st.shade > 0.5 ? '#7a4a34' : '#3c1f16'; ctx.fill();
    ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,210,160,0.25)'; ctx.fill();
  }
  // distant mesas along the top edge (depth layer 1)
  ctx.fillStyle = 'rgba(40,16,22,0.85)';
  const mesaXs = [40, 300, 620, 900, 1150];
  mesaXs.forEach((mx, i) => {
    const mh = 34 + (i % 3) * 14;
    ctx.beginPath();
    ctx.moveTo(mx - 90, 0); ctx.lineTo(mx - 70, -mh + 18); ctx.lineTo(mx + 60, -mh + 10);
    ctx.lineTo(mx + 95, 0); ctx.closePath(); ctx.fill();
  });
  // giant rust-moon low on the horizon, top edge (depth layer 1)
  const mx = 960, my = 46, mr = 58;
  glow(ctx, mx, my, mr + 46, pal.moonGlow, 0.5);
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2);
  const mg = ctx.createRadialGradient(mx - 22, my - 26, 6, mx, my, mr);
  mg.addColorStop(0, '#fdf6e3'); mg.addColorStop(0.6, pal.moon); mg.addColorStop(1, '#c99a6a');
  ctx.fillStyle = mg; ctx.fill();
  ctx.fillStyle = 'rgba(160,110,70,0.35)';
  [[-28, -12, 12], [18, 22, 15], [30, -28, 9], [-8, 30, 10]].forEach(([dx, dy, r]) => {
    ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, Math.PI * 2); ctx.fill();
  });
}

// ------------------------------------------------------------------ top-down nodes
export function drawNodeTop(ctx, s, cam, n) {
  const x = (n.x - cam.cx) * cam.scale + W / 2;
  const y = (n.y - cam.cy) * cam.scale + H / 2;
  const bob = Math.sin((s.t || 0) * 2 + n.bob) * 2;
  shadow(ctx, x, y + 8, 22 * cam.scale, 7 * cam.scale, 0.3);
  if (n.kind === 'glow') {
    glow(ctx, x, y + bob, 46, 'rgba(90,255,180,0.55)', 0.7);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + n.bob;
      const px = x + Math.cos(a) * 13, py = y + Math.sin(a) * 9 + bob;
      ctx.beginPath(); ctx.ellipse(px, py - 8, 4.5, 9, Math.cos(a) * 0.3, 0, Math.PI * 2);
      const g = ctx.createLinearGradient(px, py - 17, px, py);
      g.addColorStop(0, '#d8ffe9'); g.addColorStop(1, '#2fae72');
      ctx.fillStyle = g; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(x, y - 6 + bob, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#eafff2'; ctx.fill();
  } else if (n.kind === 'rust') {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const px = x + Math.cos(a) * 11, py = y + Math.sin(a) * 8;
      ctx.beginPath();
      ctx.moveTo(px - 8, py + 5); ctx.lineTo(px, py - 9); ctx.lineTo(px + 8, py + 5); ctx.closePath();
      const g = ctx.createLinearGradient(px, py - 9, px, py + 5);
      g.addColorStop(0, '#e08a4a'); g.addColorStop(1, '#7a3a1e');
      ctx.fillStyle = g; ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,220,170,0.5)';
    ctx.fillRect(x - 3, y - 12, 2, 6);
  } else { // plate shards
    for (let i = 0; i < 3; i++) {
      const px = x - 12 + i * 12, py = y + (i % 2) * 6 - 3;
      ctx.save();
      ctx.translate(px, py); ctx.rotate((i - 1) * 0.35);
      const g = ctx.createLinearGradient(-8, -6, 8, 6);
      g.addColorStop(0, '#cfd6de'); g.addColorStop(0.5, '#8d99a6'); g.addColorStop(1, '#5a6672');
      ctx.fillStyle = g;
      ctx.fillRect(-8, -6, 16, 12);
      ctx.strokeStyle = 'rgba(20,26,32,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(-8, -6, 16, 12);
      ctx.restore();
    }
  }
}

// ------------------------------------------------------------------ top-down structures
export function drawStructureTop(ctx, s, cam, st) {
  const x = (st.x - cam.cx) * cam.scale + W / 2;
  const y = (st.y - cam.cy) * cam.scale + H / 2;
  const k = cam.scale;
  if (st.kind === 'shelter') {
    shadow(ctx, x, y + 10, 62 * k, 18 * k, 0.4);
    glow(ctx, x, y, 95 * k, 'rgba(255,190,90,0.4)', 0.6);
    const g = ctx.createRadialGradient(x - 14, y - 16, 6, x, y, 58 * k);
    g.addColorStop(0, '#e8ecf2'); g.addColorStop(0.55, '#9aa4b0'); g.addColorStop(1, '#4c565f');
    ctx.beginPath(); ctx.arc(x, y, 56 * k, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, 56 * k, 0, Math.PI * 2);
    ctx.strokeStyle = '#2c343c'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 34 * k, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(44,52,60,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 14 * k, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd76a'; ctx.fill();
    glow(ctx, x, y, 30 * k, 'rgba(255,215,106,0.7)', 0.8);
  } else if (st.kind === 'wall') {
    shadow(ctx, x, y + 6, 34 * k, 7 * k, 0.35);
    ctx.save(); ctx.translate(x, y); ctx.rotate(st.rot || 0);
    const g = ctx.createLinearGradient(0, -9 * k, 0, 9 * k);
    g.addColorStop(0, '#b9c2cc'); g.addColorStop(1, '#5f6b76');
    ctx.fillStyle = g;
    rr(ctx, -32 * k, -9 * k, 64 * k, 18 * k, 3); ctx.fill();
    ctx.strokeStyle = '#2c343c'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-11 * k, -9 * k); ctx.lineTo(-11 * k, 9 * k);
    ctx.moveTo(11 * k, -9 * k); ctx.lineTo(11 * k, 9 * k);
    ctx.strokeStyle = 'rgba(44,52,60,0.7)'; ctx.stroke();
    ctx.restore();
  } else if (st.kind === 'turret') {
    shadow(ctx, x, y + 6, 26 * k, 9 * k, 0.35);
    glow(ctx, x, y, 34 * k, 'rgba(120,220,255,0.35)', 0.5);
    ctx.beginPath(); ctx.arc(x, y, 20 * k, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(x - 6, y - 6, 2, x, y, 20 * k);
    g.addColorStop(0, '#aeb8c2'); g.addColorStop(1, '#4a545e');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#232a31'; ctx.lineWidth = 2; ctx.stroke();
    const a = st.aim || -0.6;
    ctx.strokeStyle = '#1c2228'; ctx.lineWidth = 6 * k; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 30 * k, y + Math.sin(a) * 30 * k); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * 30 * k, y + Math.sin(a) * 30 * k, 4 * k, 0, Math.PI * 2);
    ctx.fillStyle = '#8ef2ff'; ctx.fill();
  } else if (st.kind === 'beacon') {
    shadow(ctx, x, y + 5, 16 * k, 6 * k, 0.3);
    glow(ctx, x, y - 6, 60 * k, 'rgba(255,170,60,0.55)', 0.75);
    ctx.fillStyle = '#3a3f45'; ctx.fillRect(x - 3 * k, y - 22 * k, 6 * k, 24 * k);
    ctx.beginPath(); ctx.arc(x, y - 26 * k, 8 * k, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(x - 3, y - 29 * k, 1, x, y - 26 * k, 9 * k);
    g.addColorStop(0, '#fff3c4'); g.addColorStop(0.5, '#ffb03a'); g.addColorStop(1, '#c25a12');
    ctx.fillStyle = g; ctx.fill();
  } else if (st.kind === 'trap') {
    shadow(ctx, x, y + 4, 20 * k, 6 * k, 0.3);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 4 * k, y + Math.sin(a) * 4 * k);
      ctx.lineTo(x + Math.cos(a + 0.35) * 18 * k, y + Math.sin(a + 0.35) * 18 * k);
      ctx.lineTo(x + Math.cos(a - 0.35) * 18 * k, y + Math.sin(a - 0.35) * 18 * k);
      ctx.closePath();
      ctx.fillStyle = '#9aa4b0'; ctx.fill();
      ctx.strokeStyle = '#3a424a'; ctx.lineWidth = 1; ctx.stroke();
    }
    if (st.sparking) {
      ctx.strokeStyle = '#cfe9ff'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        const a = Math.random() * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22); ctx.stroke();
      }
    }
  } else if (st.kind === 'crates') {
    shadow(ctx, x, y + 5, 26 * k, 8 * k, 0.3);
    [[-14, -8], [8, -6], [-4, 8]].forEach(([dx, dy]) => {
      ctx.fillStyle = '#8a6a3a'; ctx.fillRect(x + dx - 9 * k, y + dy - 7 * k, 18 * k, 14 * k);
      ctx.strokeStyle = '#4a3517'; ctx.lineWidth = 1.5; ctx.strokeRect(x + dx - 9 * k, y + dy - 7 * k, 18 * k, 14 * k);
      ctx.beginPath(); ctx.moveTo(x + dx - 9 * k, y + dy - 7 * k); ctx.lineTo(x + dx + 9 * k, y + dy + 7 * k);
      ctx.strokeStyle = 'rgba(74,53,23,0.7)'; ctx.stroke();
    });
  } else if (st.kind === 'pad') {
    ctx.beginPath(); ctx.ellipse(x, y, 46 * k, 26 * k, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#3d3a38'; ctx.fill();
    ctx.strokeStyle = '#ffb03a'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#ffb03a'; ctx.font = 'bold ' + Math.round(15 * k) + 'px Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('V-4', x, y + 1);
  }
  if (st.label) {
    ctx.font = 'bold 11px Verdana, sans-serif';
    const tw = ctx.measureText(st.label).width;
    ctx.fillStyle = 'rgba(12,8,10,0.78)';
    rr(ctx, x - tw / 2 - 7, y + 26 * k, tw + 14, 17, 8); ctx.fill();
    ctx.fillStyle = '#f5e6c8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(st.label, x, y + 26 * k + 9);
  }
}

// ------------------------------------------------------------------ hero, top-down
export function drawHeroTop(ctx, s, cam, hero) {
  const x = (hero.x - cam.cx) * cam.scale + W / 2;
  const y = (hero.y - cam.cy) * cam.scale + H / 2;
  const k = cam.scale * (hero.big ? 1.4 : 1);
  shadow(ctx, x, y + 12 * k, 24 * k, 8 * k, 0.4);
  // rim light: warm glow on the dusk side
  glow(ctx, x, y, 44 * k, 'rgba(255,180,90,0.35)', 0.6);
  // backpack tank
  ctx.save(); ctx.translate(x, y); ctx.rotate(hero.angle);
  ctx.fillStyle = '#5a6672';
  rr(ctx, -26 * k, -8 * k, 14 * k, 16 * k, 4); ctx.fill();
  ctx.fillStyle = '#ffb03a'; ctx.fillRect(-24 * k, -5 * k, 3 * k, 10 * k);
  // suit body
  const g = ctx.createRadialGradient(-4 * k, -6 * k, 2, 0, 0, 22 * k);
  g.addColorStop(0, '#f4f6f8'); g.addColorStop(0.6, '#c9d1d8'); g.addColorStop(1, '#7d8894');
  ctx.beginPath(); ctx.arc(0, 0, 20 * k, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = '#3c444c'; ctx.lineWidth = 2; ctx.stroke();
  // amber visor facing the heading
  ctx.beginPath(); ctx.arc(12 * k, 0, 8 * k, -Math.PI / 2.4, Math.PI / 2.4);
  ctx.fillStyle = '#ffb03a'; ctx.fill();
  ctx.beginPath(); ctx.arc(12 * k, 0, 8 * k, -Math.PI / 2.4, Math.PI / 2.4);
  ctx.strokeStyle = 'rgba(120,60,0,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
  // cutter arm + swing arc
  const sw = hero.swing || 0;
  const armA = sw > 0 ? sw * 1.6 - 0.8 : 0;
  ctx.rotate(armA);
  ctx.strokeStyle = '#8d99a6'; ctx.lineWidth = 5 * k; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(8 * k, 10 * k); ctx.lineTo(30 * k, 14 * k); ctx.stroke();
  // cutter head: glowing edge
  ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 3 * k;
  ctx.beginPath(); ctx.moveTo(30 * k, 8 * k); ctx.lineTo(40 * k, 18 * k); ctx.stroke();
  if (sw > 0) {
    ctx.beginPath(); ctx.arc(0, 0, 46 * k, 0.1, 1.1);
    ctx.strokeStyle = 'rgba(255,233,168,0.75)'; ctx.lineWidth = 3 * k; ctx.stroke();
  }
  ctx.restore();
  // name tag
  pill(ctx, 'RYN — SALVAGE SCOUT', x, y - 44 * k, { size: 11, border: 'rgba(255,176,58,0.55)' });
}

// ------------------------------------------------------------------ creatures, top-down
export function drawCreatureTop(ctx, s, cam, c) {
  const x = (c.x - cam.cx) * cam.scale + W / 2;
  const y = (c.y - cam.cy) * cam.scale + H / 2;
  const k = cam.scale;
  const def = c.def;
  const heading = c.angle || 0;
  shadow(ctx, x, y + 10 * k, 26 * k, 8 * k, 0.4);
  ctx.save(); ctx.translate(x, y); ctx.rotate(heading);
  if (c.kind === 'dustjaw') {
    // squat wide burrower, tusked jaw at the front, dust plume behind
    glow(ctx, -30 * k, 4 * k, 30 * k, 'rgba(200,160,110,0.4)', 0.6);
    ctx.fillStyle = 'rgba(190,150,100,0.55)';
    [[-34, 2, 9], [-42, -6, 7], [-26, 10, 6]].forEach(([dx, dy, r]) => {
      ctx.beginPath(); ctx.arc(dx * k, dy * k, r * k, 0, Math.PI * 2); ctx.fill();
    });
    const g = ctx.createRadialGradient(-6 * k, -6 * k, 4, 0, 0, 34 * k);
    g.addColorStop(0, '#c98a52'); g.addColorStop(1, '#7a4a22');
    ctx.beginPath(); ctx.ellipse(0, 0, 32 * k, 21 * k, 0, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#4a2a12'; ctx.lineWidth = 2; ctx.stroke();
    // wide jaw + tusks
    ctx.beginPath(); ctx.ellipse(26 * k, 0, 12 * k, 13 * k, 0, -Math.PI / 2, Math.PI / 2);
    ctx.fillStyle = '#5e3416'; ctx.fill();
    ctx.fillStyle = '#f5ead0';
    [[-4, -8], [4, -8]].forEach(([dx, dy]) => {
      ctx.beginPath(); ctx.moveTo((30 + dx) * k, dy * k);
      ctx.lineTo((40 + dx) * k, (dy + 3) * k); ctx.lineTo((30 + dx) * k, (dy + 6) * k);
      ctx.closePath(); ctx.fill();
    });
    ctx.fillStyle = def.eye;
    ctx.beginPath(); ctx.arc(14 * k, -8 * k, 3 * k, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14 * k, 8 * k, 3 * k, 0, Math.PI * 2); ctx.fill();
  } else if (c.kind === 'mara') {
    // tall slim stalker, long limbs, pale eyes — moves without dust
    ctx.strokeStyle = '#3a3e4c'; ctx.lineWidth = 3.5 * k; ctx.lineCap = 'round';
    [[-18, -16, -30, -26], [-18, 16, -30, 26], [16, -12, 30, -22], [16, 12, 30, 22]].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath(); ctx.moveTo(x1 * k, y1 * k); ctx.lineTo(x2 * k, y2 * k); ctx.stroke();
    });
    const g = ctx.createLinearGradient(0, -10 * k, 0, 10 * k);
    g.addColorStop(0, '#6a7080'); g.addColorStop(1, '#33363f');
    ctx.beginPath(); ctx.ellipse(0, 0, 13 * k, 26 * k, 0, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#22242c'; ctx.lineWidth = 1.5; ctx.stroke();
    // head with pale eyes
    ctx.beginPath(); ctx.arc(16 * k, 0, 8 * k, 0, Math.PI * 2); ctx.fillStyle = '#4a4e5c'; ctx.fill();
    ctx.fillStyle = def.eye;
    ctx.beginPath(); ctx.arc(20 * k, -3.5 * k, 2 * k, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(20 * k, 3.5 * k, 2 * k, 0, Math.PI * 2); ctx.fill();
  } else if (c.kind === 'redpaw') {
    // lean charger, dark fur, red-hot paws
    ctx.strokeStyle = '#2e1a16'; ctx.lineWidth = 4 * k; ctx.lineCap = 'round';
    [[-14, -8, -24, -14], [-14, 8, -24, 14], [14, -8, 24, -13], [14, 8, 24, 13]].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath(); ctx.moveTo(x1 * k, y1 * k); ctx.lineTo(x2 * k, y2 * k); ctx.stroke();
    });
    // glowing red paws
    glow(ctx, 24 * k, -13 * k, 10 * k, 'rgba(255,60,30,0.8)', 0.9);
    glow(ctx, 24 * k, 13 * k, 10 * k, 'rgba(255,60,30,0.8)', 0.9);
    ctx.fillStyle = '#ff4a22';
    ctx.beginPath(); ctx.arc(24 * k, -13 * k, 3.5 * k, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(24 * k, 13 * k, 3.5 * k, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createLinearGradient(-24 * k, 0, 24 * k, 0);
    g.addColorStop(0, '#3a221c'); g.addColorStop(1, '#5a352a');
    ctx.beginPath(); ctx.ellipse(0, 0, 26 * k, 12 * k, 0, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#1c0f0b'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(24 * k, 0, 8 * k, 0, Math.PI * 2); ctx.fillStyle = '#4a2e28'; ctx.fill();
    ctx.fillStyle = def.eye;
    ctx.beginPath(); ctx.arc(28 * k, -3 * k, 2 * k, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(28 * k, 3 * k, 2 * k, 0, Math.PI * 2); ctx.fill();
    // tail
    ctx.strokeStyle = '#3a221c'; ctx.lineWidth = 3 * k;
    ctx.beginPath(); ctx.moveTo(-24 * k, 0); ctx.quadraticCurveTo(-34 * k, -8 * k, -38 * k, 2 * k); ctx.stroke();
  } else { // ash
    // hunched ash-grey, ash cloud puffs
    ctx.fillStyle = 'rgba(160,160,155,0.5)';
    [[-6, -26, 10], [8, -30, 8], [0, -20, 7]].forEach(([dx, dy, r]) => {
      ctx.beginPath(); ctx.arc(dx * k, dy * k, r * k, 0, Math.PI * 2); ctx.fill();
    });
    const g = ctx.createRadialGradient(-6 * k, -8 * k, 4, 0, 0, 28 * k);
    g.addColorStop(0, '#a5a5a0'); g.addColorStop(1, '#55554f');
    ctx.beginPath(); ctx.ellipse(0, 0, 24 * k, 20 * k, 0, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#33332f'; ctx.lineWidth = 2; ctx.stroke();
    // hunched back ridge
    ctx.beginPath(); ctx.ellipse(-8 * k, -4 * k, 12 * k, 10 * k, 0.4, 0, Math.PI * 2);
    ctx.fillStyle = '#7d7d78'; ctx.fill();
    ctx.fillStyle = def.eye;
    ctx.beginPath(); ctx.arc(16 * k, -5 * k, 2.5 * k, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16 * k, 5 * k, 2.5 * k, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // label above the creature: NAME — STATE · distance
  const label = c.def.name + ' — ' + (c.state || 'CIRCLING') + ' · ' + (c.dist || 14) + ' m';
  pill(ctx, label, x, y - 46 * k, { size: 11, border: 'rgba(255,90,70,0.5)' });
}

// ------------------------------------------------------------------ side view
export function drawSideSky(ctx, pal, moonX, moonY, moonR) {
  const g = ctx.createLinearGradient(0, 0, 0, 470);
  g.addColorStop(0, pal.skyTop); g.addColorStop(0.55, pal.skyMid); g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 470);
  // stars
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 60; i++) {
    const sx = (i * 173) % 1280, sy = (i * 97) % 300;
    ctx.globalAlpha = 0.25 + ((i * 7) % 10) / 18;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // giant moon
  glow(ctx, moonX, moonY, moonR + 60, pal.moonGlow, 0.55);
  ctx.beginPath(); ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  const mg = ctx.createRadialGradient(moonX - moonR * 0.3, moonY - moonR * 0.35, 8, moonX, moonY, moonR);
  mg.addColorStop(0, '#fdf6e3'); mg.addColorStop(0.6, pal.moon); mg.addColorStop(1, '#b98d5f');
  ctx.fillStyle = mg; ctx.fill();
  ctx.fillStyle = 'rgba(150,100,60,0.3)';
  [[-moonR * 0.35, -moonR * 0.15, moonR * 0.16], [moonR * 0.25, moonR * 0.3, moonR * 0.2], [moonR * 0.4, -moonR * 0.4, moonR * 0.12]].forEach(([dx, dy, r]) => {
    ctx.beginPath(); ctx.arc(moonX + dx, moonY + dy, r, 0, Math.PI * 2); ctx.fill();
  });
  // distant mesas
  ctx.fillStyle = 'rgba(30,12,18,0.9)';
  [[60, 120], [300, 90], [640, 130], [980, 100], [1180, 120]].forEach(([mx, mw], i) => {
    const mh = 60 + (i % 3) * 26;
    ctx.beginPath();
    ctx.moveTo(mx - mw / 2, 470); ctx.lineTo(mx - mw / 2 + 18, 470 - mh);
    ctx.lineTo(mx + mw / 2 - 24, 470 - mh + 8); ctx.lineTo(mx + mw / 2, 470);
    ctx.closePath(); ctx.fill();
  });
}

export function drawSideGround(ctx, pal, horizonY) {
  const g = ctx.createLinearGradient(0, horizonY, 0, H);
  g.addColorStop(0, pal.groundLight); g.addColorStop(0.35, pal.ground); g.addColorStop(1, pal.groundDark);
  ctx.fillStyle = g; ctx.fillRect(0, horizonY, W, H - horizonY);
  // ground shading + cracks + stones
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 8; i++) {
    const cx = (i * 211) % 1280, cy = horizonY + 30 + ((i * 67) % 200);
    ctx.beginPath(); ctx.ellipse(cx, cy, 90 + (i % 3) * 40, 16, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(20,8,6,0.45)'; ctx.lineWidth = 2;
  for (let i = 0; i < 10; i++) {
    const x = (i * 137 + 40) % 1280, y = horizonY + 20 + ((i * 53) % 200);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40 + (i % 3) * 20, y + 8); ctx.stroke();
  }
  for (let i = 0; i < 40; i++) {
    const x = (i * 89 + 30) % 1280, y = horizonY + 12 + ((i * 41) % 220);
    ctx.beginPath(); ctx.arc(x, y, 2 + (i % 4), 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? '#7a4a34' : '#2e1a14'; ctx.fill();
  }
  // small glow clusters on the ground so the midground is never bare
  for (let i = 0; i < 9; i++) {
    const x = (i * 151 + 80) % 1280, y = horizonY + 60 + ((i * 83) % 160);
    glow(ctx, x, y - 6, 26, 'rgba(90,255,180,0.35)', 0.5);
    ctx.beginPath(); ctx.ellipse(x, y - 8, 3.5, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#5affb4'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 8, y - 4, 3, 6, 0.3, 0, Math.PI * 2);
    ctx.fillStyle = '#2fae72'; ctx.fill();
  }
  // foreground rocks at the frame edges
  ctx.fillStyle = '#241009';
  ctx.beginPath(); ctx.moveTo(0, 720); ctx.lineTo(0, 640); ctx.lineTo(70, 660); ctx.lineTo(120, 720); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1280, 720); ctx.lineTo(1280, 652); ctx.lineTo(1210, 668); ctx.lineTo(1160, 720); ctx.closePath(); ctx.fill();
}

// --- side-profile hero ---
export function drawHeroSide(ctx, x, gy, opts) {
  const o = opts || {};
  const s = o.scale || 1;
  const facing = o.facing == null ? 1 : o.facing;
  shadow(ctx, x, gy + 2, 26 * s, 6 * s, 0.45);
  ctx.save(); ctx.translate(x, gy); ctx.scale(facing * s, s);
  // legs
  ctx.strokeStyle = '#c9d1d8'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-2, -34); ctx.lineTo(-10, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -34); ctx.lineTo(12, 0); ctx.stroke();
  // torso: white-grey EVA suit with rim light
  const g = ctx.createLinearGradient(-12, -78, 12, -30);
  g.addColorStop(0, '#f4f6f8'); g.addColorStop(1, '#8d99a6');
  ctx.fillStyle = g;
  rr(ctx, -13, -76, 26, 44, 9); ctx.fill();
  ctx.strokeStyle = '#3c444c'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,180,90,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(11, -72); ctx.lineTo(11, -38); ctx.stroke();
  // backpack tank
  ctx.fillStyle = '#5a6672'; rr(ctx, -24, -72, 10, 30, 3); ctx.fill();
  ctx.fillStyle = '#ffb03a'; ctx.fillRect(-22, -66, 3, 18);
  // helmet + amber visor
  ctx.beginPath(); ctx.arc(2, -86, 13, 0, Math.PI * 2);
  const hg = ctx.createRadialGradient(-2, -90, 2, 2, -86, 13);
  hg.addColorStop(0, '#ffffff'); hg.addColorStop(1, '#aab4be');
  ctx.fillStyle = hg; ctx.fill();
  ctx.strokeStyle = '#3c444c'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath(); ctx.arc(6, -86, 7, -Math.PI / 2.2, Math.PI / 2.2);
  ctx.fillStyle = '#ffb03a'; ctx.fill();
  // lance arm forward
  ctx.strokeStyle = '#c9d1d8'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(6, -58); ctx.lineTo(30, -52); ctx.stroke();
  ctx.strokeStyle = '#3a424a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(28, -52); ctx.lineTo(58, -50); ctx.stroke();
  if (o.muzzle) {
    glow(ctx, 62, -50, 26, 'rgba(140,240,255,0.9)', 0.95);
    ctx.fillStyle = '#eafcff';
    ctx.beginPath(); ctx.arc(62, -50, 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  return { x, y: gy - 96 * s };
}

// --- side-profile Rust Colossus: a machine-beast, never a toy robot ---
export function drawColossusSide(ctx, x, gy, scale, opts) {
  const o = opts || {};
  const s = scale || 1;
  const armDown = o.armDown !== false;
  shadow(ctx, x, gy + 4, 150 * s, 16 * s, 0.5);
  // dust kicked up at the feet
  ctx.fillStyle = 'rgba(190,150,100,0.4)';
  [[-120, -8, 26], [-90, -2, 18], [110, -6, 24], [140, -2, 16]].forEach(([dx, dy, r]) => {
    ctx.beginPath(); ctx.arc(x + dx * s, gy + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
  });
  ctx.save(); ctx.translate(x, gy); ctx.scale(s, s);
  // piston legs: thick, jointed, braced wide
  const legGrad = ctx.createLinearGradient(0, -150, 0, 0);
  legGrad.addColorStop(0, '#6b4a30'); legGrad.addColorStop(0.5, '#4a3018'); legGrad.addColorStop(1, '#2e1c0e');
  [[-72, -8], [58, 6]].forEach(([lx, foot]) => {
    ctx.fillStyle = legGrad;
    rr(ctx, lx - 20, -158, 40, 150, 8); ctx.fill();
    ctx.strokeStyle = '#1c0f06'; ctx.lineWidth = 2.5; ctx.stroke();
    // piston rod + joint ring
    ctx.fillStyle = '#b9c2cc'; ctx.fillRect(lx - 6, -120, 12, 60);
    ctx.fillStyle = '#2c343c'; ctx.fillRect(lx - 22, -96, 44, 10);
    // foot plate
    ctx.fillStyle = '#3a2412';
    rr(ctx, lx - 34, -10 + foot, 68, 12, 4); ctx.fill();
    ctx.strokeStyle = '#1c0f06'; ctx.stroke();
  });
  // rear hydraulic arm (far side, darker)
  ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 26; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(52, -300); ctx.lineTo(108, -210); ctx.stroke();
  // torso hull: massive riveted plates, wider at the shoulders
  const hull = ctx.createLinearGradient(-150, -380, 150, -180);
  hull.addColorStop(0, '#8a5a34'); hull.addColorStop(0.45, '#6b3f1e'); hull.addColorStop(1, '#3a2210');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-150, -330); ctx.lineTo(-138, -392); ctx.quadraticCurveTo(0, -420, 138, -392);
  ctx.lineTo(150, -330); ctx.lineTo(132, -196); ctx.quadraticCurveTo(0, -172, -132, -196);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#1c0f06'; ctx.lineWidth = 3; ctx.stroke();
  // plate seams
  ctx.strokeStyle = 'rgba(20,10,4,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-140, -300); ctx.lineTo(140, -300); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-146, -240); ctx.lineTo(146, -240); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-40, -392); ctx.lineTo(-52, -196); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(40, -392); ctx.lineTo(52, -196); ctx.stroke();
  // shoulder pauldrons: angled armor slabs that break the box silhouette
  const paul = ctx.createLinearGradient(-170, -400, -100, -320);
  paul.addColorStop(0, '#9a6a3e'); paul.addColorStop(1, '#4a2c12');
  ctx.fillStyle = paul;
  ctx.beginPath();
  ctx.moveTo(-168, -330); ctx.lineTo(-150, -398); ctx.lineTo(-96, -386); ctx.lineTo(-112, -318);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#1c0f06'; ctx.lineWidth = 2.5; ctx.stroke();
  const paul2 = ctx.createLinearGradient(170, -400, 100, -320);
  paul2.addColorStop(0, '#9a6a3e'); paul2.addColorStop(1, '#4a2c12');
  ctx.fillStyle = paul2;
  ctx.beginPath();
  ctx.moveTo(168, -330); ctx.lineTo(150, -398); ctx.lineTo(96, -386); ctx.lineTo(112, -318);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#1c0f06'; ctx.lineWidth = 2.5; ctx.stroke();
  // tapered hip plate under the torso
  ctx.fillStyle = '#3a2210';
  ctx.beginPath();
  ctx.moveTo(-132, -196); ctx.lineTo(132, -196); ctx.lineTo(96, -158); ctx.lineTo(-96, -158);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#1c0f06'; ctx.lineWidth = 2; ctx.stroke();
  // rivets
  ctx.fillStyle = 'rgba(220,180,120,0.8)';
  for (let i = 0; i < 7; i++) {
    ctx.beginPath(); ctx.arc(-126 + i * 42, -366, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-126 + i * 42, -212, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  // rim light on the moon side
  ctx.strokeStyle = 'rgba(255,210,140,0.65)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-138, -392); ctx.quadraticCurveTo(0, -420, 138, -392); ctx.stroke();
  // furnace core blazing in the chest
  glow(ctx, 0, -300, 74, 'rgba(255,120,20,0.85)', 0.95);
  ctx.beginPath(); ctx.arc(0, -300, 34, 0, Math.PI * 2);
  const core = ctx.createRadialGradient(-8, -308, 4, 0, -300, 34);
  core.addColorStop(0, '#fff6c8'); core.addColorStop(0.45, '#ffb03a'); core.addColorStop(1, '#c23a08');
  ctx.fillStyle = core; ctx.fill();
  ctx.strokeStyle = '#5e1c00'; ctx.lineWidth = 4; ctx.stroke();
  // core grille bars
  ctx.strokeStyle = 'rgba(94,28,0,0.8)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-30, -300); ctx.lineTo(30, -300); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -330); ctx.lineTo(0, -270); ctx.stroke();
  // sensor-cluster head: angular, no face, no antennae
  ctx.fillStyle = '#4a2c14';
  ctx.beginPath();
  ctx.moveTo(-34, -392); ctx.lineTo(-26, -432); ctx.lineTo(26, -432); ctx.lineTo(34, -392);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#1c0f06'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#ff5a22';
  ctx.beginPath(); ctx.arc(-10, -412, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(12, -412, 5, 0, Math.PI * 2); ctx.fill();
  glow(ctx, -10, -412, 14, 'rgba(255,90,34,0.8)', 0.9);
  glow(ctx, 12, -412, 14, 'rgba(255,90,34,0.8)', 0.9);
  // the huge hydraulic arm smashing down onto the wall
  const armX = -118, armY = -360;
  ctx.strokeStyle = '#5e3a1c'; ctx.lineWidth = 34; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(armX, armY); ctx.lineTo(armX - 46, -238); ctx.stroke();
  ctx.strokeStyle = '#2c1a0a'; ctx.lineWidth = 34;
  ctx.beginPath(); ctx.moveTo(armX - 46, -238); ctx.lineTo(armX - 96, -128); ctx.stroke();
  // piston on the arm
  ctx.fillStyle = '#b9c2cc'; ctx.fillRect(armX - 66, -300, 12, 62);
  // claw fist
  ctx.fillStyle = '#3a2210';
  rr(ctx, armX - 128, -138, 64, 34, 8); ctx.fill();
  ctx.strokeStyle = '#1c0f06'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#c9d1d8';
  [[-128, -104], [-112, -104], [-96, -104]].forEach(([fx, fy]) => {
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 8, fy + 18); ctx.lineTo(fx + 16, fy); ctx.closePath(); ctx.fill();
  });
  // impact sparks + debris at the fist
  if (o.impact !== false) {
    glow(ctx, armX - 96, -104, 40, 'rgba(255,200,90,0.9)', 0.9);
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.35;
      const r = 26 + (i % 3) * 12;
      ctx.beginPath(); ctx.moveTo(armX - 96, -104);
      ctx.lineTo(armX - 96 + Math.cos(a) * r, -104 + Math.sin(a) * r); ctx.stroke();
    }
    ctx.fillStyle = '#8a5a34';
    [[-140, -60, 8], [-70, -40, 6], [-110, -20, 5]].forEach(([dx, dy, r]) => {
      ctx.beginPath(); ctx.arc(armX + dx, -104 + dy, r, 0, Math.PI * 2); ctx.fill();
    });
  }
  ctx.restore();
  return { top: gy - 432 * s, x, gy };
}

// --- side-profile creatures ---
export function drawCreatureSide(ctx, c, x, gy, s) {
  const k = s || 1;
  const def = c.def;
  shadow(ctx, x, gy + 2, 40 * k, 7 * k, 0.45);
  ctx.save(); ctx.translate(x, gy); ctx.scale(k, k);
  if (c.kind === 'dustjaw') {
    // low wide burrower, dust plume behind, jaw first
    ctx.fillStyle = 'rgba(190,150,100,0.55)';
    [[-52, -8, 16], [-66, -18, 12], [-40, -20, 10]].forEach(([dx, dy, r]) => {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    });
    const g = ctx.createLinearGradient(-40, -50, 40, 0);
    g.addColorStop(0, '#c98a52'); g.addColorStop(1, '#6e3f1c');
    ctx.beginPath(); ctx.ellipse(0, -22, 46, 24, 0, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#4a2a12'; ctx.lineWidth = 2; ctx.stroke();
    // jaw + tusks
    ctx.beginPath(); ctx.ellipse(40, -18, 16, 12, 0, -Math.PI / 2, Math.PI / 2);
    ctx.fillStyle = '#5e3416'; ctx.fill();
    ctx.fillStyle = '#f5ead0';
    ctx.beginPath(); ctx.moveTo(50, -28); ctx.lineTo(62, -22); ctx.lineTo(50, -16); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(50, -14); ctx.lineTo(62, -8); ctx.lineTo(50, -2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = def.eye;
    ctx.beginPath(); ctx.arc(26, -32, 3.5, 0, Math.PI * 2); ctx.fill();
    // stub legs
    ctx.strokeStyle = '#5e3416'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22, -6); ctx.lineTo(-22, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, -6); ctx.lineTo(18, 0); ctx.stroke();
  } else if (c.kind === 'mara') {
    // tall slim leaper, mid-air tilt, long limbs, pale eyes
    ctx.rotate(c.leap ? -0.35 : 0);
    ctx.strokeStyle = '#33363f'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, -52); ctx.lineTo(-26, -78); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -52); ctx.lineTo(30, -74); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(-24, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -8); ctx.lineTo(28, -2); ctx.stroke();
    const g = ctx.createLinearGradient(-10, -100, 10, -8);
    g.addColorStop(0, '#6a7080'); g.addColorStop(1, '#2e313b');
    ctx.beginPath(); ctx.ellipse(0, -56, 13, 48, 0, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#1c1e24'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(6, -106, 11, 0, Math.PI * 2); ctx.fillStyle = '#4a4e5c'; ctx.fill();
    ctx.fillStyle = def.eye;
    ctx.beginPath(); ctx.arc(12, -108, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, -102, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (c.kind === 'redpaw') {
    // lean charger stretched mid-stride, red-hot paws
    ctx.strokeStyle = '#2e1a16'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-24, -14); ctx.lineTo(-44, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-18, -12); ctx.lineTo(-34, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(20, -14); ctx.lineTo(42, -4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(26, -12); ctx.lineTo(48, 0); ctx.stroke();
    glow(ctx, 42, -4, 12, 'rgba(255,60,30,0.85)', 0.9);
    glow(ctx, 48, 0, 12, 'rgba(255,60,30,0.85)', 0.9);
    ctx.fillStyle = '#ff4a22';
    ctx.beginPath(); ctx.arc(42, -4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(48, 0, 4, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createLinearGradient(-46, -30, 46, -10);
    g.addColorStop(0, '#3a221c'); g.addColorStop(1, '#5a352a');
    ctx.beginPath(); ctx.ellipse(0, -20, 44, 15, 0.06, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#1c0f0b'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(40, -26, 11, 0, Math.PI * 2); ctx.fillStyle = '#4a2e28'; ctx.fill();
    ctx.fillStyle = def.eye;
    ctx.beginPath(); ctx.arc(46, -28, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a221c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-42, -22); ctx.quadraticCurveTo(-62, -30, -66, -12); ctx.stroke();
  } else { // ash
    // hunched, ash cloud puffing from its back
    ctx.fillStyle = 'rgba(160,160,155,0.55)';
    [[-10, -64, 14], [6, -72, 11], [16, -60, 9]].forEach(([dx, dy, r]) => {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    });
    const g = ctx.createLinearGradient(-36, -60, 36, 0);
    g.addColorStop(0, '#a5a5a0'); g.addColorStop(1, '#55554f');
    ctx.beginPath(); ctx.ellipse(0, -24, 38, 26, 0, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#33332f'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-14, -34, 18, 14, 0.3, 0, Math.PI * 2);
    ctx.fillStyle = '#7d7d78'; ctx.fill();
    ctx.beginPath(); ctx.arc(32, -30, 10, 0, Math.PI * 2); ctx.fillStyle = '#6e6e69'; ctx.fill();
    ctx.fillStyle = def.eye;
    ctx.beginPath(); ctx.arc(38, -32, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4a4a45'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-16, -4); ctx.lineTo(-16, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, -4); ctx.lineTo(16, 0); ctx.stroke();
  }
  ctx.restore();
  // label above the creature
  const label = c.def.name + ' — ' + (c.state || 'CIRCLING') + ' · ' + (c.dist || 14) + ' m';
  pill(ctx, label, x, gy - (c.kind === 'mara' ? 150 : 92) * k, { size: 11, border: 'rgba(255,90,70,0.5)' });
}

// --- side-profile structures ---
export function drawStructureSide(ctx, st, x, gy, s) {
  const k = s || 1;
  ctx.save(); ctx.translate(x, gy); ctx.scale(k, k);
  if (st.kind === 'shelter') {
    shadow(ctx, 0, 2, 70, 8, 0.4);
    glow(ctx, 0, -30, 90, 'rgba(255,190,90,0.4)', 0.6);
    const g = ctx.createLinearGradient(0, -64, 0, 0);
    g.addColorStop(0, '#e8ecf2'); g.addColorStop(0.6, '#9aa4b0'); g.addColorStop(1, '#4c565f');
    ctx.beginPath(); ctx.arc(0, 0, 64, Math.PI, 0); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#2c343c'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 40, Math.PI, 0); ctx.strokeStyle = 'rgba(44,52,60,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(-8, -16, 16, 16);
    glow(ctx, 0, -8, 26, 'rgba(255,215,106,0.7)', 0.8);
  } else if (st.kind === 'wall') {
    shadow(ctx, 0, 2, 34, 6, 0.35);
    const g = ctx.createLinearGradient(0, -52, 0, 0);
    g.addColorStop(0, '#b9c2cc'); g.addColorStop(1, '#5f6b76');
    ctx.fillStyle = g; ctx.fillRect(-30, -52, 60, 52);
    ctx.strokeStyle = '#2c343c'; ctx.lineWidth = 2; ctx.strokeRect(-30, -52, 60, 52);
    ctx.beginPath(); ctx.moveTo(-10, -52); ctx.lineTo(-10, 0); ctx.moveTo(10, -52); ctx.lineTo(10, 0);
    ctx.strokeStyle = 'rgba(44,52,60,0.7)'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,170,0.5)'; ctx.fillRect(-30, -52, 60, 4);
  } else if (st.kind === 'turret') {
    shadow(ctx, 0, 2, 26, 6, 0.35);
    glow(ctx, 0, -20, 34, 'rgba(120,220,255,0.35)', 0.5);
    ctx.fillStyle = '#4a545e'; ctx.fillRect(-18, -14, 36, 14);
    ctx.beginPath(); ctx.arc(0, -16, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#8d99a6'; ctx.fill();
    ctx.strokeStyle = '#232a31'; ctx.lineWidth = 2; ctx.stroke();
    const a = st.aim == null ? -0.5 : st.aim;
    ctx.strokeStyle = '#1c2228'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(Math.cos(a) * 34, -16 + Math.sin(a) * 34); ctx.stroke();
    ctx.beginPath(); ctx.arc(Math.cos(a) * 34, -16 + Math.sin(a) * 34, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#8ef2ff'; ctx.fill();
  } else if (st.kind === 'trap') {
    shadow(ctx, 0, 2, 22, 5, 0.3);
    for (let i = 0; i < 4; i++) {
      const sx = -18 + i * 12;
      ctx.beginPath(); ctx.moveTo(sx - 5, 0); ctx.lineTo(sx, -18 - (i % 2) * 5); ctx.lineTo(sx + 5, 0); ctx.closePath();
      ctx.fillStyle = '#9aa4b0'; ctx.fill();
      ctx.strokeStyle = '#3a424a'; ctx.lineWidth = 1; ctx.stroke();
    }
    if (st.sparking) {
      ctx.strokeStyle = '#cfe9ff'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        const a = -Math.PI * (0.2 + Math.random() * 0.6);
        ctx.beginPath(); ctx.moveTo(0, -10);
        ctx.lineTo(Math.cos(a) * 26, -10 + Math.sin(a) * 26); ctx.stroke();
      }
    }
  } else if (st.kind === 'beacon') {
    shadow(ctx, 0, 2, 14, 5, 0.3);
    glow(ctx, 0, -58, 52, 'rgba(255,170,60,0.55)', 0.75);
    ctx.fillStyle = '#3a3f45'; ctx.fillRect(-3, -52, 6, 52);
    ctx.beginPath(); ctx.arc(0, -58, 9, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(-3, -61, 1, 0, -58, 9);
    g.addColorStop(0, '#fff3c4'); g.addColorStop(0.5, '#ffb03a'); g.addColorStop(1, '#c25a12');
    ctx.fillStyle = g; ctx.fill();
  } else if (st.kind === 'crates') {
    shadow(ctx, 0, 2, 26, 6, 0.3);
    ctx.fillStyle = '#8a6a3a'; ctx.fillRect(-24, -16, 22, 16);
    ctx.fillRect(2, -14, 20, 14);
    ctx.strokeStyle = '#4a3517'; ctx.lineWidth = 1.5;
    ctx.strokeRect(-24, -16, 22, 16); ctx.strokeRect(2, -14, 20, 14);
  } else if (st.kind === 'pad') {
    ctx.beginPath(); ctx.ellipse(0, 0, 52, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#3d3a38'; ctx.fill();
    ctx.strokeStyle = '#ffb03a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffb03a'; ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('V-4', 0, -2);
  }
  ctx.restore();
  if (st.label) {
    // Label ABOVE the structure in side view: the hotbar lives at the bottom.
    const lift = { shelter: 84, wall: 70, turret: 58, trap: 44, beacon: 86, crates: 40, pad: 26 }[st.kind] || 50;
    pill(ctx, st.label, x, gy - lift, { size: 10 });
  }
}

// Aegis dome over the shelter (side view)
export function drawAegisDome(ctx, cx, gy, r) {
  const g = ctx.createLinearGradient(cx, gy - r, cx, gy);
  g.addColorStop(0, 'rgba(120,200,255,0.28)');
  g.addColorStop(1, 'rgba(120,200,255,0.06)');
  ctx.beginPath(); ctx.arc(cx, gy, r, Math.PI, 0); ctx.closePath();
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(160,220,255,0.75)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, gy, r * 0.66, Math.PI * 1.15, Math.PI * 1.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, gy, r * 0.66, Math.PI * 1.6, Math.PI * 1.85); ctx.stroke();
}

// Plasma bolt streak (side view)
export function drawBolt(ctx, x1, y1, x2, y2) {
  ctx.strokeStyle = 'rgba(140,240,255,0.9)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  glow(ctx, x2, y2, 18, 'rgba(140,240,255,0.8)', 0.9);
}

// Lightning bolt (storm)
export function drawLightning(ctx, x, yTop, yBot) {
  ctx.strokeStyle = 'rgba(255,150,220,0.95)'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.beginPath();
  let lx = x, ly = yTop;
  ctx.moveTo(lx, ly);
  const segs = 7;
  for (let i = 1; i <= segs; i++) {
    lx += (Math.random() - 0.5) * 56;
    ly = yTop + ((yBot - yTop) * i) / segs;
    ctx.lineTo(lx, ly);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
}

// Floating damage / pickup numbers
export function drawFloats(ctx, s, cam) {
  for (const f of s.floats || []) {
    let x, y;
    if (f.screen) { x = f.x; y = f.y - f.t * 26; }
    else { x = (f.x - cam.cx) * cam.scale + W / 2; y = (f.y - cam.cy) * cam.scale + H / 2 - f.t * 26; }
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
    ctx.font = 'bold 17px Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,6,8,0.85)';
    ctx.strokeText(f.text, x, y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, x, y);
    ctx.globalAlpha = 1;
  }
}
