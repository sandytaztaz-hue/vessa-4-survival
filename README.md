# vessa-4-survival

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/sandytaztaz-hue/vessa-4-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/sandytaztaz-hue/vessa-4-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Vessa-4 — Rustmoon Salvage, rebuilt in full 3D HD. Ryn the salvage scout holds a moon base on the rust-amber moon Vessa-4: harvest glowing nodes by day, defend the base from dust stalkers and the Rust Colossus by night, and ride out the ion storm with traps firing and the field fabricator online. Every frame is painted by the game's own code with layered depth — a cratered moon, hazy ridges, speckled regolith — and every object shaded top-lit with a dark underside, a soft ground shadow and a rim light: a real armoured hero with a glowing visor, solid quadruped stalkers with glowing eyes, a massive horned rust colossus, and a built base of shelter, plate walls, shock traps, pulse turrets and ember beacons. Five fabricator recipes, three tools (Rust Cutter, Coil Lance, Aegis Field), an 8-slot hotbar, a radar with stalker/base/node blips, health/hunger/thermal/suit-energy readouts, and a day/night cycle under a giant pale moon. A complete survival game with day/night, hunger, crafting, base building, boss hunts and 3 save slots. All art is drawn in canvas and all music and sound effects are synthesized with WebAudio — no files, no network, original names throughout.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser and press Enter to start a new game. No build step, no network requests: every file the game loads lives under `game/`.

## How to play

- WASD / arrows — move Ryn
- Click — harvest nodes, fight stalkers
- E — show / hide the fabricator panel · Q — use a Rust-Gel Ration
- 1–8 — hotbar slots · P — pause · M — mute · Shift+S — save (3 slots) · R — restart

## Screenshots

The four screenshots in `screenshots/` are real renders of this game's own code, staged deterministically with `?shot=1|2|3|4` and captured in headless Chromium at 1280×720: 1-day (safe harvest), 2-night (Rust Colossus breach), 3-storm (ion storm), 4-final (dense overview of every system).

---

<sub>Entered on [make.fun](https://make.fun/?ref=6sv3wnda&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
