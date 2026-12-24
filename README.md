# ember-vale-open-world

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/valdodamanik12-blip/ember-vale-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/valdodamanik12-blip/ember-vale-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Ember Vale — Courier of the Lantern Road.** An open-world delivery adventure in the browser: cross a living vale on foot or by buggy, follow the golden Lantern Road through seven landmarks, deliver five parcels, gather ember shards, and light the Great Lantern before dusk.

## The world

- **A whole vale to cross** — rolling hills, an autumn forest, a river with two bridges, a harbor on the eastern sea, and a mountain rim on every horizon. The Lantern Road runs from Havenbrook Village to the Ember Tower, with a branch climbing to the Starfall Observatory.
- **Seven landmarks** — Havenbrook Village, Copperleaf Market, the Saffron Windmill (its sails really turn), the Shrine of the Ninth Bell, Lantern Harbor with bobbing boats and a striped lighthouse, the Ember Tower, and the Starfall Observatory. Discovering each one is tracked on your map.
- **A task with a route** — five parcels carried in order along the road: moon-peaches, saffron flour, ninth-bell candles, a sealed tide-chart, and finally the Great Lantern's new heart-flame. A golden beacon and compass diamond always point the way; the minimap and full vale map (M) show the route, shards and landmarks.
- **On foot or by vehicle** — run with stamina and a jump, swim the river slowly, or hop into the courier buggy (E) and drive the road at speed, dust flying. Off-road is slower; the road rewards route choice.
- **A living place** — villagers stroll their home landmarks and chat (E), deer bound away when you approach, gulls circle the harbor, clouds drift, lantern posts line the whole road and glow at dusk, and a nine-minute day cycles from dawn to a starry night.
- **Sound from nothing** — a pentatonic music loop, birdsong, footsteps, engine, shard chimes and the ninth bell, all synthesized with WebAudio. No audio files, no libraries, no network: a hand-written software 3D renderer draws every polygon.

## Controls

| Keys | Action |
|---|---|
| W A S D | move / drive |
| Mouse drag | orbit camera |
| Wheel | zoom |
| Shift | sprint |
| Space | jump / handbrake |
| E | talk, deliver, enter or leave the buggy |
| H | buggy horn (startles deer) |
| M | full vale map |
| N | sound on/off |
| P | pause / handbook |
| R | restart run |

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`. The hand-in program is `main.ts` (Node 22, standard library only):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots live in `screenshots/`; `shots.json` lists the `?shot=` poses they were taken from (`title`, `road`, `vehicle`, `map`).

---

<sub>Entered on [make.fun](https://make.fun/?ref=f1z3jcpa&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
