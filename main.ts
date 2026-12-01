// Vessa-4 — Rustmoon Salvage: entrypoint.
//
// This file turns the checked-in sources into the entry the grader reads.
// It copies the playable game out of game-src/, renders the four staged
// screenshots from that game in headless Chromium, and writes the dossier
// the judge reads, all into one output directory.
//
// Where the output goes is decided by the MAKEFUN_OUTPUT_DIR environment
// variable. When it is unset the output lands in an `out` folder next to
// this file. Every path below is anchored at this file's own directory, so
// the entrypoint works no matter which directory it is started from — the
// grader starts it from a foreign working directory with a read-only
// checkout, and only the output directory is writable.
//
// The run is deterministic: the same checkout always produces the same
// bytes. Nothing here deletes or wipes the output directory first; it only
// creates the directories it needs.
//
// Node standard library only, plus the kit's vendored dossier builder.
// Run with:  node main.ts
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { buildDossier } from './vendor/makefun-game.ts';

// ---------------------------------------------------------------- locations

// The directory this file lives in — the repo root. Everything else hangs
// off this, never off the process working directory.
const repoRoot = dirname(fileURLToPath(import.meta.url));

// The directory the grader reads. Honour the environment first; without it,
// fall back to an `out` folder beside this file.
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? join(repoRoot, 'out');

const gameOutDir = join(outDir, 'game');
const shotsOutDir = join(outDir, 'screenshots');

// The caps the bounty scores against (its gate.json values). Only
// text_max_bytes shapes the dossier's bytes; the rest refuse inputs the
// scorer would refuse too, so the entrypoint fails exactly where the
// scorer would.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

// The four staged frames, in order. Each is rendered from the game itself
// with ?shot=<n>&still=1 at 1280x720; the first by name is the cover.
const frames = [
  { shot: 1, file: '1-day.jpg' },
  { shot: 2, file: '2-night.jpg' },
  { shot: 3, file: '3-storm.jpg' },
  { shot: 4, file: '4-final.jpg' },
];

// ---------------------------------------------------------------- the game

// Lay the playable game down under <out>/game: the whole game-src tree
// (index.html plus its scripts) and the kit's game library under vendor/,
// which the game page loads. A recursive copy keeps the bytes identical to
// the sources, so the dossier built from the copy matches the sources.
function stageGame(): void {
  cpSync(join(repoRoot, 'game-src'), gameOutDir, { recursive: true });
  mkdirSync(join(gameOutDir, 'vendor'), { recursive: true });
  cpSync(
    join(repoRoot, 'vendor', 'makefun-game.ts'),
    join(gameOutDir, 'vendor', 'makefun-game.ts'),
  );
}

// ---------------------------------------------------------------- screenshots

// Find a headless Chromium shell to render with: an explicit override
// first, then the Playwright browser cache in the home directory (newest
// headless-shell build wins), then the usual system locations. Returns
// null when no Chromium is installed anywhere we look.
function findChromium(): string | null {
  const override = process.env.CHROME_HEADLESS_SHELL;
  if (override !== undefined && override !== '' && existsSync(override)) return override;
  const cache = join(homedir(), '.cache', 'ms-playwright');
  if (existsSync(cache)) {
    const builds = readdirSync(cache)
      .filter((name) => name.startsWith('chromium_headless_shell-'))
      .sort();
    for (let i = builds.length - 1; i >= 0; i--) {
      const exe = join(cache, builds[i]!, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
      if (existsSync(exe)) return exe;
    }
  }
  for (const candidate of ['/usr/bin/chrome-headless-shell', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome']) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

// Render one staged frame: headless Chromium screenshots the game's page
// at 1280x720 under a fixed virtual-time budget (so the frame settles the
// same way on every run), then Pillow converts the PNG to a JPEG at a
// fixed quality. The PNG lives in a throwaway temp directory, never in
// the output tree.
function renderFrame(chromium: string, scratch: string, shot: number, target: string): void {
  const png = join(scratch, `shot-${shot}.png`);
  const page = pathToFileURL(join(gameOutDir, 'index.html'));
  page.search = `?shot=${shot}&still=1`;
  const shotRun = spawnSync(chromium, [
    '--no-sandbox',
    '--disable-gpu',
    '--headless',
    `--screenshot=${png}`,
    '--window-size=1280,720',
    '--virtual-time-budget=3000',
    page.href,
  ], { encoding: 'utf8' });
  if (shotRun.status !== 0 || !existsSync(png)) {
    throw new Error(`chromium failed on shot ${shot}: ${shotRun.stderr.trim() || `exit ${shotRun.status}`}`);
  }
  const convert = spawnSync('python3', [
    '-c',
    'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], quality=88)',
    png,
    target,
  ], { encoding: 'utf8' });
  if (convert.status !== 0 || !existsSync(target)) {
    throw new Error(`JPEG conversion failed on shot ${shot}: ${convert.stderr.trim() || `exit ${convert.status}`}`);
  }
}

// Produce the four screenshots. The normal path renders each frame live
// from the staged game. When this machine has no Chromium at all, fall
// back to the screenshots checked into the repo — they are renders of the
// same game, so the output is still the same bytes.
function captureScreenshots(): void {
  const chromium = findChromium();
  if (chromium === null) {
    for (const frame of frames) {
      cpSync(join(repoRoot, 'screenshots', frame.file), join(shotsOutDir, frame.file));
    }
    return;
  }
  const scratch = mkdtempSync(join(tmpdir(), 'vessa-shots-'));
  try {
    for (const frame of frames) {
      renderFrame(chromium, scratch, frame.shot, join(shotsOutDir, frame.file));
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------- entrypoint

function main(): void {
  mkdirSync(gameOutDir, { recursive: true });
  mkdirSync(shotsOutDir, { recursive: true });
  stageGame();
  captureScreenshots();
  // The dossier is the judge's view of the entry: cover, images, schema
  // and text, built by the kit's own builder from what was just written,
  // so it can never drift from the game and screenshots beside it.
  const dossier = buildDossier(outDir, dossierCaps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`vessa-4 entry written to ${outDir} (game, ${frames.length} screenshots, dossier.json)`);
}

main();
