# Hammer & House — Curling

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/omniscient336/makefun-curling-20270101/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/omniscient336/makefun-curling-20270101/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

A complete curling championship in one offline HTML file — Aurora (you)
against the Ember rival skip, built for the
[make.fun curling bounty](https://make.fun/bounty/best-curling-game-20261228-2125).
Open `game/index.html` in a desktop browser: no server, no network, no
build step. The modular source lives in `game/src/` and is bundled inline
by `toolchain/build.mjs` so the game also runs straight from `file://`.

## The match

- **Formats**: Quick Match (4 ends) or Championship (8 ends), chosen on
  the menu with the rival's strength — Club, Provincial or Championship.
- **Authentic structure**: 8 stones a side per end, alternating throws,
  hammer (last stone) to whoever did not score, blank ends keep the hammer.
- **Real rules**: hog-line removal, free-guard zone, stones out of play
  past the back line, standard counting (only stones nearer than the
  opponent's best score), end-by-end scorecard table.
- **Four shot calls** — 1 Draw, 2 Guard, 3 Freeze, 4 Takeout — each with
  simulation-calibrated weight and line, then free adjustment: mouse aims
  with a dotted trajectory and a "rests here" ghost, wheel sets power,
  A/D sets curl, SPACE delivers and, held while steering the sweepers,
  sweeps the stone farther with a golden brush trail.
- **Physics**: ice friction, curl that bites late as the stone slows,
  sweeping that cuts friction and curl, elastic stone-on-stone collisions
  with takeouts and freezes, hit flashes, shot grading after every stone.
- **Rival skip**: reads the house — takes out your shot stone, guards a
  house it owns, freezes against you late in the end, otherwise draws to
  the button; difficulty scales its aim and weight errors. Seeded RNG
  keeps matches reproducible.
- **Presentation**: broadcast-clean arena, painted-ice house, granite
  stones with oriented handles, thrower/skip/sweepers on the sheet,
  synthesized rink audio (M mutes), 60 fps with a cached static sheet.

## Quality toolchain

`toolchain/` holds the bundler, deterministic screenshot scenes
(`?scene=menu|aim|sweep|score`), a puppeteer interaction + performance
smoke test, and unit tests for presets, sweeping, hog-line, curl,
scoring, the rival skip and the aim preview. GitHub Actions runs the
tests and syntax lint on every push.

Run `node main.ts` to hand the entry in: it copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json`.
