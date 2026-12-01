// Vessa-4 — saves: 3 local slots holding day, stats, inventory and
// base state. Plain JSON in localStorage; a missing slot is empty.

const KEY = 'vessa-4-r3-saves';

export function listSaves() {
  try {
    const raw = localStorage.getItem(KEY);
    const all = raw ? JSON.parse(raw) : {};
    return [1, 2, 3].map((n) => ({ slot: n, data: all[`slot${n}`] || null }));
  } catch { return [1, 2, 3].map((n) => ({ slot: n, data: null })); }
}

export function saveGame(slot, state) {
  try {
    const raw = localStorage.getItem(KEY);
    const all = raw ? JSON.parse(raw) : {};
    all[`slot${slot}`] = {
      savedAt: new Date().toISOString(),
      day: state.day, points: state.points, kills: state.kills,
      health: state.hero.health, hunger: state.hero.hunger,
      inv: state.inv, base: state.base,
    };
    localStorage.setItem(KEY, JSON.stringify(all));
    return true;
  } catch { return false; }
}

export function loadGame(slot) {
  const found = listSaves().find((s) => s.slot === slot);
  return found ? found.data : null;
}
