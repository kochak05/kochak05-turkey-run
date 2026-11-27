# Gobble Run — Turkey Escape Game

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/kochak05/kochak05-turkey-run/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/kochak05/kochak05-turkey-run/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A turkey escapes becoming Thanksgiving dinner. A side-scrolling farm escape game,
built for make.fun's **"Make the best turkey escape game"** bounty
([turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01)).

![Gobble Run title screen](screenshots/1-start.jpg)

## The game

At sunset on the farm, the farmer is coming for Thanksgiving dinner. Run, turkey, run —
**1200 m to freedom**.

- **The chase:** the farmer runs behind you and closes in every time you get hit.
  Lose all 3 lives and you are **caught for dinner**. Reach 1200 m and you **escape**
  past the farm gate.
- **Obstacles:** fences, hay bales, rolling pumpkins, scarecrows, carving knives stuck
  in the dirt — and the **oven**, a wide, fire-glowing monster that needs a double jump.
- **Pickups:** corn (+10), golden corn (+50), feathers (+1 life, up to 3).
- **Speed:** the run gets faster the further you get; distance, score, lives and best
  score are on the HUD, with an escape progress bar at the bottom.
- **Looks:** parallax sunset — sun, drifting clouds, hills, a red barn, trees and a
  fence scrolling by — with an animated turkey (running legs, flapping wing, fanning
  tail), falling autumn leaves, feather bursts on a hit, and a dust puff on a double
  jump. Sounds are synthesised with WebAudio (gobbles, corn blips, a little escape
  fanfare) — no audio files, no network requests at all.

## Controls

| Key | Action |
| --- | --- |
| Space / ↑ / W / click / tap | Jump (press again in the air for a double jump) |
| ↓ / S | Duck / slide (dodges rolling pumpkins) |
| P / Esc | Pause |
| Space / Enter / click | Start / restart |

## Play it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` in a desktop browser (served over HTTP so the ES modules
load). Node 22 or later. No build step, no dependencies, no network requests.

Deterministic runs: `?seed=N` fixes the obstacle pattern, and
`?shot=start|play|chase|end` stages a screenshot scene.

## Files

- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and
  writes `dossier.json` (the summary the judge reads).
- `game/` — the playable game: `index.html` + ES modules under `game/src/`
  (`config`, `world`, `render`, `input`, `shots`, `audio`, `random`, `main`).
- `screenshots/` — 4 real renders of the game's own code: title, mid-run, close chase,
  and the escaped end screen.
- `serve.ts` — a tiny static server for local play-testing.
- `vendor/makefun-game.ts` — the make.fun library, copied from the kit unchanged.

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?ref=249w03hp&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
