// Vessa-4 — entities: Ryn, dust stalkers, the Rust Colossus boss, the
// base (shelter, walls, turrets, beacons, traps) and floating damage
// numbers. Plain data plus the small rules that move them; drawing lives
// in render.js.

import { STALKERS, BOSS } from './config.js';

export function makeHero() {
  return {
    kind: 'hero', name: 'Ryn', x: 640, y: 500, dir: 1,
    speed: 175, health: 96, hunger: 64, thermal: 100, energy: 95,
    swing: 0, hurt: 0, tool: 1,
  };
}

export function makeStalkers(n) {
  const spots = [
    { x: 880, y: 540, a: -2.4 }, { x: 420, y: 570, a: 2.6 },
    { x: 1010, y: 470, a: -2.9 }, { x: 330, y: 470, a: 2.2 },
  ];
  return STALKERS.slice(0, n).map((s, i) => ({
    kind: 'stalker', id: s.id, name: s.name, title: s.title,
    coat: s.coat, belly: s.belly, size: s.size,
    hp: s.hp, maxHp: s.hp, mood: i === 2 ? 'LUNGING' : 'CIRCLING',
    x: spots[i].x, y: spots[i].y, angle: spots[i].a, pace: 0, lunge: 0, dist: 0,
  }));
}

export function makeBoss() {
  return {
    kind: 'boss', name: BOSS.name, hp: BOSS.hp, maxHp: BOSS.maxHp,
    x: 640, y: 400, size: 2.1, mood: 'BREACHING', pace: 0,
  };
}

export function makeBase(built) {
  return {
    built,
    shelter: { x: 420, y: 470, w: 150, h: 80 },
    walls: built >= 2 ? [{ x: 520, y: 430 }, { x: 760, y: 430 }] : [],
    turrets: built >= 4 ? [{ x: 560, y: 420 }, { x: 720, y: 420 }] : [],
    beacons: built >= 6 ? [{ x: 480, y: 500 }, { x: 800, y: 500 }] : [{ x: 480, y: 500 }],
    traps: built >= 6 ? [{ x: 600, y: 540 }, { x: 690, y: 545 }] : [],
  };
}

export function makeFloats() {
  return [];
}

export function addFloat(floats, x, y, text, color) {
  floats.push({ x, y, text, color: color || '#ffd76a', life: 1 });
  if (floats.length > 12) floats.shift();
}

export function updateFloats(floats, dt) {
  for (const f of floats) { f.y -= 26 * dt; f.life -= dt * 0.55; }
  return floats.filter((f) => f.life > 0);
}

// Stalkers pace around the base: angle drifts, distance breathes, and a
// lunging stalker closes in then is driven back by the cutter and light.
export function updateStalker(stalker, base, dt, t) {
  stalker.pace += dt;
  const cx0 = base.x, cy0 = base.y;
  const orbit = 185 + Math.sin(t * 0.4 + stalker.x) * 45;
  const targetA = stalker.angle + dt * 0.22 * (stalker.id === 'redpaw' ? 1.6 : 1);
  stalker.angle = targetA;
  const cx = cx0 + Math.cos(stalker.angle) * orbit;
  const cy = cy0 + Math.sin(stalker.angle) * orbit * 0.55 + 40;
  if (stalker.mood === 'LUNGING') {
    stalker.lunge = Math.min(1, stalker.lunge + dt * 0.9);
    stalker.x += (cx0 - stalker.x) * dt * 0.9;
    stalker.y += (cy0 - stalker.y) * dt * 0.9;
    if (stalker.lunge >= 1) { stalker.mood = 'RETREATING'; stalker.lunge = 0; }
  } else if (stalker.mood === 'RETREATING') {
    stalker.x += (cx - stalker.x) * dt * 1.4;
    stalker.y += (cy - stalker.y) * dt * 1.4;
    if (Math.hypot(cx - stalker.x, cy - stalker.y) < 24) stalker.mood = 'CIRCLING';
  } else {
    stalker.x += (cx - stalker.x) * dt * 1.2;
    stalker.y += (cy - stalker.y) * dt * 1.2;
  }
  stalker.dist = Math.hypot(stalker.x - cx0, stalker.y - cy0);
}

export function updateBoss(boss, dt, t) {
  boss.pace += dt;
  boss.x += Math.sin(t * 0.8) * 12 * dt;
  boss.y += Math.cos(t * 0.6) * 4 * dt;
}
