# Hammer & House — Curling

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/omniscient336/makefun-curling-20270101/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/omniscient336/makefun-curling-20270101/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

A complete top-down curling match under arena floodlights — night-final
stands, painted championship ice, broadcast scoreboard — against a rival
skip, built for the
[make.fun curling bounty](https://make.fun/bounty/best-curling-game-20261228-2125).
Four ends, six stones a side, the hammer to whoever did not score last.

Play it by opening `game/index.html` in a desktop browser — no network,
no build step. Call your shot first — 1 Draw, 2 Guard, 3 Takeout, or
click the on-ice Shot Call panel — and the game presets power and line
for it. Mouse aims, wheel or arrow keys set power, A/D puts the curl
on, SPACE or click throws, and steering your two sweepers ahead of the
stone while holding SPACE sweeps it farther. M toggles sound. The
thrower, skip and sweepers are on the ice with you, shot stone is
ringed and tagged, and match stats (shots, stones in the house,
takeout hits) track your game. The rival draws to the button, guards
a house it owns, and takes out your shot stone.

Run `node main.ts` to hand the entry in: it copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json`.

Quality toolchain: `toolchain/` holds Vitest unit tests (physics, scoring,
AI, shot presets) and the ESLint config lives at the repo root; GitHub
Actions runs both on every push (`.github/workflows/qc.yml`).
