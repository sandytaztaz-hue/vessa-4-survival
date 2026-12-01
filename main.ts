// Vessa-4 — Rustmoon Salvage: hand-in entrypoint.
//
// The grader may start this program from any directory, so the only
// anchor used here is this file's own location. From that anchor the
// entrypoint copies the playable game and the screenshots into the
// hand-in folder (creating it, never clearing it) and then has the
// vendored kit helper write the dossier for those exact files.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const base = dirname(fileURLToPath(import.meta.url));
const target = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
mkdirSync(target, { recursive: true });
cpSync(join(base, 'game'), join(target, 'game'), { recursive: true });
cpSync(join(base, 'screenshots'), join(target, 'screenshots'), { recursive: true });

const bytes = buildDossier(target, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(target, 'dossier.json'), bytes);
console.log(`dossier written: ${bytes.length} bytes -> ${join(target, 'dossier.json')}`);
