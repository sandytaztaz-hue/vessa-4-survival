// main.ts — entrypoint for the Vessa-4 Rustmoon Salvage entry.
//
// Run under Node 22 or later, from any working directory. It stages the entry
// into the output directory (MAKEFUN_OUTPUT_DIR, or a directory beside this
// file when the variable is absent) and writes the dossier the kit's builder
// produces from the staged game and screenshots.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The output directory is created when missing and never wiped: files already
// inside it are left alone, and the entry's own files are written over them.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || join(here, 'out');

mkdirSync(outDir, { recursive: true });
mkdirSync(join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });

cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

console.log(`Vessa-4 Rustmoon Salvage staged into ${outDir}`);
