# Runtuh & Bangun — Menara vs Ketapel

[![make.fun rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/ardimakefun/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_campaign=best-physics-sandbox-game-20261129-0300)
[![make.fun reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/ardimakefun/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_campaign=best-physics-sandbox-game-20261129-0300)
[![make.fun bounty](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/ardimakefun/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_campaign=best-physics-sandbox-game-20261129-0300)

Bounty: [Make the best physics sandbox game](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

A 2D physics sandbox tower-siege game. Build a tower from wood, stone,
glass, springs, balloons, wheels and bombs on a wooden platform, then knock
it down with the catapult — and repair it stronger. Fully offline, no
network requests; physics by vendored Matter.js (`game/vendor/matter.min.js`).

## How to play

- **Build** — pick a tool (keys 1–8) and click the field to place a part.
  Parts snap to a grid and weld to neighbours with visible bolted joints.
  Joints glow red and snap when they are strained.
- **Siege** — press **Space** / **FIRE!** to launch a cannonball. Glass
  shatters, wood dents, bombs explode 1.2 s after a hard hit, balloons lift,
  wheels roll away, springs bounce balls back.
- **Repair** — press **R** to rebuild the tower as a stronger v2 (stone core).
- **Demo** — press **D** (or the DEMO button) for a one-click full scene:
  build → fire → collapse → result.
- **Challenges** — press **C** to cycle: TOPPLE 80% (3 shots), TALL & TOUGH
  (build 420 px tall, survive 1 shot), FREE PLAY.
- **Pause** (P), simulation speed (SPEED button), erase (8), reset.

## Layout

- `game/index.html` — page, canvas + vendored Matter.js
- `game/src/config.js` — constants, palette, tools, challenges
- `game/src/random.js` — seeded RNG (deterministic screenshots)
- `game/src/physics.js` — Matter.js world: parts, joints, breakage, bombs
- `game/src/particles.js` — dust, shards, sparks
- `game/src/levels.js` — demo tower, repaired v2, starter tower blueprints
- `game/src/input.js` — mouse + keyboard
- `game/src/render.js` — sky, ground, catapult, parts, toolbar, HUD, results
- `game/src/shots.js` — deterministic screenshot scenes (?shot=…&seed=N)
- `game/src/main.js` — boot + game loop

## Screenshots

Four deterministic scenes, staged by `game/src/shots.js` from seed 1:
`1-build.jpg` (build), `2-test.jpg` (siege), `3-collapse.jpg` (collapse),
`4-result.jpg` (result). Serve `game/` and open
`index.html?shot=build&seed=1` (etc.) to reproduce any of them.

## Serve locally

```sh
node serve.ts   # http://localhost:8080
```
