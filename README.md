# Ash Terrace — Seed Courier of the Volcano Slope

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/rorkyendo/ash-terrace-flight-v3/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/rorkyendo/ash-terrace-flight-v3/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

A complete flight game in the browser: you are the seed courier of a
volcano-slope terrace village, flying a floatplane over stepped rice
terraces, a reflective winding river, stilt houses with lit windows and a
smoking crater cone.

**12 sorties** with different goals — gold ring gates, parachute seed and
clinic-pod drops, a crater thermal climb, an ashfall divert-or-push decision,
night lantern gates, a race against rival courier Bima, a bingo-fuel long
haul, a storm-wall crosswind, flood relief, a dawn patrol and a graded
precision landing. **2 airframes** (TM-2 Terrace Mule, KR-1 Kite Runner),
**18 refits** to buy with earned credits, **12 achievements**, **6 career
ranks**, 6-part airframe damage, stall and buffet, crosswind gusts, ground
effect, cockpit and chase cameras with 8 lit gauges, a terrace minimap with
the rival, flight-recorder debrief with altitude trace, and procedural
WebAudio engine, wind and chimes. Keyboard and mouse, fully offline, no
network requests.

## Play

Serve `game/` with any static file server and open `index.html`, or just open
the file in desktop Chrome. Controls: W/S throttle, arrows or mouse to steer,
SPACE to drop, F flaps, G gear, B brake, C camera, Y/N for the bingo-fuel
decision, P pause, H help, R restart.

## Layout

- `game/` — the static game (canvas 2D, split into named modules under `game/src/`)
- `screenshots/` — 4 screenshots rendered by the game itself (`?shot=1..4`)
- `main.ts` — Node 22 hand-in program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged

MIT licensed. Built for the make.fun best flight game bounty:
https://make.fun/bounty/best-flight-game-20261219-1200
