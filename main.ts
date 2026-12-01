// VESSA-4 — Rustmoon Salvage: repo entrypoint.
// Runs on Node (stdlib only). Writes the playable game plus a dossier into an
// output directory. Resolves every path from its own location, never uses bare
// relative paths, only creates directories (never deletes or wipes anything),
// and is deterministic: running it twice gives byte-identical output.
// Usage: node main.ts [outDir]   (default: ./out next to this file)
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const outDir = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(rootDir, 'out');

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function writeFile(rel, data) {
  const dest = path.join(outDir, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, data);
  return sha256(data);
}

function copyFile(srcRel, destRel) {
  const data = fs.readFileSync(path.join(rootDir, srcRel));
  return writeFile(destRel, data);
}

const dossier = {
  title: 'VESSA-4 — Rustmoon Salvage',
  competition: 'best-survival-game-20261130-2200',
  description:
    'Survival game on the rust-red moon world VESSA-4 (orbit Sector 07). ' +
    'Salvage scout Ryn crash-lands, harvests Rust, Plate and Glow, crafts in ' +
    'the Field Fabricator, builds a base, and survives the Rustmoon Hunt: ' +
    'dust stalkers at night and the boss RUST COLOSSUS (175/175).',
  hero: 'Ryn, salvage scout in a weathered armoured suit',
  resources: ['RUST', 'PLATE', 'GLOW'],
  tools: [
    'Rust Cutter — extracts Rust, Plate & Glow; cuts nearby stalkers',
    'Coil Lance — fires high-velocity plasma bolts, costs 7 Energy',
    'Aegis Field — projects a kinetic barrier absorbing 80% damage'
  ],
  recipes: [
    'Rust-Gel Ration — 2 GLOW + 1 RUST — +42 Hunger, +22 HP',
    'Thermal Rust-Stew — 3 GLOW + 1 RUST — +65 Hunger, +45 Thermal',
    'Hull Patch + Fuel — 2 PLATE + 1 RUST — repairs and refuels base',
    'Plate Wall x2 — 3 PLATE — blocks and fortifies base',
    'Ember Beacon — 2 RUST + 2 PLATE — warmth, slows stalkers'
  ],
  enemies: ['Dustjaw', 'Silent Mara', 'Redpaw', 'Ash'],
  boss: 'RUST COLOSSUS — 175/175',
  base: [
    'shelter', 'plate walls', 'field fabricator', 'shock traps',
    'pulse turrets', 'ember beacons', 'storage crates', 'ore piles',
    'landing pad', 'beacon array'
  ],
  controls: {
    move: 'WASD / arrow keys',
    harvest_attack: 'mouse click',
    tools: '1 Rust Cutter, 2 Coil Lance, 3 Aegis Field',
    fabricator: 'E toggle, F craft selected recipe',
    audio: 'M toggle'
  },
  screenshots: [
    '1-day.jpg — Day 1 safe harvest, Ryn mid-swing with the cutter',
    '2-night.jpg — Night 1 Rustmoon Hunt, Ryn firing the Coil Lance, boss breaching',
    '3-storm.jpg — Night 1 Ion Storm, Ryn bracing with the Aegis Field',
    '4-final.jpg — Dusk dense overview, Ryn kneeling to activate the Ember Beacon'
  ],
  shots: 4,
  render: 'canvas 2D, 1280x720, all art drawn by game/src/main.js, no external assets'
};

fs.mkdirSync(outDir, { recursive: true });
const hashes = {};
hashes['game/index.html'] = copyFile('game-src/index.html', 'game/index.html');
hashes['game/src/main.js'] = copyFile('game-src/src/main.js', 'game/src/main.js');
hashes['dossier.json'] = writeFile(
  'dossier.json',
  Buffer.from(JSON.stringify(dossier, null, 2) + '\n', 'utf8')
);

// Screenshots are real renders of the game's own code, captured separately
// and committed under screenshots/. If present, include them in the output.
const shotsDir = path.join(rootDir, 'screenshots');
if (fs.existsSync(shotsDir)) {
  for (const name of fs.readdirSync(shotsDir).sort()) {
    if (/^[1-4]-[a-z]+\.jpg$/.test(name)) {
      hashes['screenshots/' + name] = copyFile(
        path.join('screenshots', name),
        path.join('screenshots', name)
      );
    }
  }
}

console.log('vessa-4: wrote ' + outDir);
for (const key of Object.keys(hashes).sort()) {
  console.log('  ' + key + ' ' + hashes[key].slice(0, 12));
}
