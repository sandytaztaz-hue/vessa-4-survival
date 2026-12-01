// Vessa-4 — crafting: the field fabricator's 5 recipes and the score.
// Recipes are data; canCraft / craft are the only rules.

import { RECIPES } from './config.js';

export function canCraft(inv, id) {
  const def = RECIPES.find((c) => c.id === id);
  if (!def) return false;
  return Object.entries(def.cost).every(([k, v]) => (inv[k] ?? 0) >= v);
}

export function craft(inv, id) {
  const def = RECIPES.find((c) => c.id === id);
  if (!def || !canCraft(inv, id)) return null;
  for (const [k, v] of Object.entries(def.cost)) inv[k] -= v;
  if (id === 'wall') inv.wall = (inv.wall ?? 0) + 2;
  else if (id === 'ration') inv.gel = (inv.gel ?? 0) + 1;
  else if (id === 'beacon') inv.beacon = (inv.beacon ?? 0) + 1;
  else inv[id] = (inv[id] ?? 0) + 1;
  return def;
}

export { RECIPES };
