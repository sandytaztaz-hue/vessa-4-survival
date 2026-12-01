# vessa-4-survival

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/sandytaztaz-hue/vessa-4-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/sandytaztaz-hue/vessa-4-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Vessa-4 — Rustmoon Salvage: 4 stalkers, 1 colossus, 5 recipes, 8 tools. A complete survival game on the rust-red desert moon Vessa-4. You are **Ryn**, a salvage scout in a white-and-grey EVA suit with an amber visor. Harvest rust, plate and glow spores by day, craft rations, walls, turrets and beacons at the Field Fabricator, and hold the base through the night against four stalkers that each hunt differently — and against the **Rust Colossus**, a 175-HP machine-beast with a blazing furnace core.

Entered on [make.fun](https://make.fun/bounty/best-survival-game-20261130-2200) — "Make the best survival game" bounty, $100 in USDC.

## Run it

```sh
node main.ts
```

Then open the staged game, or play directly: open `game/index.html` in a desktop browser. Everything runs offline from its own files; no network requests.

## How to play

- **WASD / arrow keys** — move
- **Click / E** — harvest with the Rust Cutter, or fire the selected tool
- **1–8** — select a hotbar slot (Cutter, Lance, Aegis, Gel, Wall, Beacon, Scrap, Cell)
- **F** — build the selected structure at the cursor when affordable
- **C** — open / close the Field Fabricator
- **P** — pause · **M** — mute

## The loop

Day is for safe harvest. At night the stalkers come: **Dustjaw** the tusked burrower, **Silent Mara** the tall pale-eyed stalker, **Redpaw** the charger with red-hot paws, and **Ash** the hunched spitter. An ion storm cuts visibility and drains warmth. Gathering leads to crafting that answers the danger: rations heal and feed, walls block, pulse turrets fire tracer bolts, shock traps spark, ember beacons slow stalkers and keep you warm. Survive night 1 and the results screen totals your salvage, your kills and your standing structures — then night 2 comes at dusk.

## Systems

- 4 distinct stalker creatures, each with its own silhouette, gait and tell
- 1 boss: the Rust Colossus, 175 HP, riveted hull, furnace core, piston legs
- 5 fabricator recipes (Rust-Gel Ration, Thermal Rust-Stew, Hull Patch + Fuel, Plate Wall x2, Ember Beacon)
- 8 hotbar tools, 7 buildable structures (shelter, wall, turret, trap, beacon, crates, landing pad)
- Day / night / ion-storm rhythm, 4 status bars (health, hunger, thermal/O2, suit energy)
- Radar with north marker and legend, objectives checklist, comms ticker
- Synthesized WebAudio effects (pickup, hit, build, alarm) and a quiet ambient drone
- A results screen after night 1 with per-night score graph

## License

MIT — see LICENSE.

---

<sub>Entered on [make.fun](https://make.fun/?ref=6sv3wnda&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
