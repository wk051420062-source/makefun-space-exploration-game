[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/wk051420062-source/makefun-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/wk051420062-source/makefun-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Starlight Survey

A complete, original space exploration game, built for the make.fun
bounty **“Make the best space exploration game”**
(https://make.fun/bounty/best-space-exploration-game-20261204-1200).

## The game

You are the pilot of the survey ship **Wayfinder**, alone in a star sector
with five uncharted planets. Fly to each one, hold the scanner on it until
its survey completes, and bring the ore home in the log. Mind the tanks —
fuel only comes back at Wayfinder Station — and mind the rocks: an asteroid
strike costs hull, and a breached hull ends the mission.

The five worlds:

1. **Ember** — Iron ore, +50
2. **Verdant** — Xenoflora, +60
3. **Azure** — Water ice, +55
4. **Aurelia** — Helium-3, +70
5. **Frost** — Cryo crystals, +65

Survey all five and the sector is charted: mission complete, with your ore
total, planets and time.

## How to play

- **Thrust:** WASD or arrow keys — the ship has inertia, so brake early.
- **Scan:** hold **Space** (or **E**) while inside a planet's dashed scan ring.
- **Refuel:** fly back inside the ring around Wayfinder Station.
- **Pause:** P or Esc. **Restart:** Space or click on the title / end screens.
- **Sound:** scan ticks, survey chimes, impact thuds and a win arpeggio, all
  synthesised with WebAudio — no audio files, no network requests.

## Play it

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Open http://localhost:8080 in a desktop browser. The game is static files
under `game/` only: `index.html` plus ES modules, no build step, no network.

## Screenshots

`shots.json` lists the four staged shots (`?shot=start|play|survey|end`,
`&seed=1`); the renders are in `screenshots/`:

1. `1-start.jpg` — title screen over the drifting sector
2. `2-play.jpg` — mid-flight, en route to a planet
3. `3-survey.jpg` — a scan in progress, ring filling
4. `4-end.jpg` — sector surveyed, mission complete

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with the vendored
`vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

| Path | What it is |
| --- | --- |
| `game/index.html` | Page shell, canvas, status line |
| `game/src/main.js` | Boot, game loop, screens, sound triggers |
| `game/src/world.js` | Ship physics, planets, asteroids, scanning, fuel, log |
| `game/src/render.js` | Starfield, planets, ship, HUD, log panel |
| `game/src/input.js` | Thrust keys, scanner, start/pause |
| `game/src/audio.js` | Synthesised WebAudio effects |
| `game/src/shots.js` | Autopilot that stages the four screenshots |
| `game/src/config.js` | Tuning, planets, palette |
| `game/src/random.js` | Seeded random (mulberry32) |
| `main.ts` | Hand-in program (header rewritten for this game) |
| `vendor/makefun-game.ts` | make.fun library, copied from the kit unchanged |
| `serve.ts` | Local static server for play-testing |
| `shots.json` | Screenshot list |
| `screenshots/` | Four real renders of the game's own code |

MIT licensed (see `LICENSE`). All art, story, dialogue and names are
original — no copied commercial game.
