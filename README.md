# Astral Drift

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/3564966480/makefun-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/3564966480/makefun-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A salvage-run space exploration game: pilot a lone ship across a star chart,
survey all six sites, mind your fuel and hull, and bring the cargo home.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` through any static server. The game runs offline in a
desktop browser — no network requests, no build step. `main.ts` (Node 22+)
hands the entry in: it copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json`.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

- **W / ↑** — thrust. **A / D or ← / →** — steer. **S / ↓** — brake.
- **Click** anywhere to drop a nav marker; **Q** toggles auto-pilot to it.
- **P** — pause. **R** — restart. **Enter** — launch from the title screen.
- Fly inside a site's survey ring and slow down — the scan runs on its own
  and logs the find. Dock at **Halcyon Gate** to refuel.
- Asteroids hurt: each hit costs 8% hull. Hull at 0%, or out of fuel and adrift,
  ends the run.

## The sites

| Site | Resource | Credits |
| --- | --- | --- |
| Vireo Prime | Biomass | 120 |
| Kestrel-9 | Titanium | 150 |
| Marrow Deep | Helium-3 | 200 |
| Iona | Obsidian Glass | 180 |
| Tessellate | Xenon Gas | 160 |
| Halcyon Gate | Salvage (+ refuel) | 100 |

Survey all six to complete the mission. Score = credits + hull bonus + time bonus.

## What it is

An original game: own idea, art, sounds (tiny WebAudio blips, no audio files)
and names. Plain HTML canvas + ES modules, no libraries. The world is seeded
(`seed=20261204` by default), so the same seed always builds the same chart —
the screenshots in `screenshots/` are real frames of the game playing itself
(`?shot=start|play|mid|end`), steered by the same autopilot a player can
toggle with Q.

---

<sub>Entered on [make.fun](https://make.fun/?ref=b8gh4req&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
