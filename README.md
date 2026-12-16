# Sable Hour

[![make.fun · best-stealth-game-20261216-1200](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200)
[![rank](https://make.fun/badge/best-stealth-game-20261216-1200/Elfastsasa1/sable-hour/rank.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200)
[![reward](https://make.fun/badge/best-stealth-game-20261216-1200/Elfastsasa1/sable-hour/reward.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200)


A stealth game of shadows and patrols. You are a night courier inside the Sable Archive: take
every ledger on the floor and leave by the service door without being caught. Three floors, each
with more wardens, more lamps and a tighter route.

It runs in a desktop browser from its own files. There is no build step, no library and no
network request: every script is a plain file under `game/`.

## Run it

Open `game/index.html` in a browser (it works straight from the file system), or serve it:

```sh
node serve.ts          # http://localhost:8080
```

`node main.ts` (with `MAKEFUN_OUTPUT_DIR=out` outside the grader) copies `game/` and
`screenshots/` to the output folder and writes `dossier.json`.

## Controls

| Keys | What they do |
| --- | --- |
| `WASD` or arrows | move |
| `C` or `Ctrl` | sneak: slow, silent, half as visible |
| `Shift` | run: fast and loud |
| `E` or `Space` | climb into the nearest locker, or out of it |
| click, or `Q` | throw a pebble where you point (or ahead of you) |
| `R` | start the floor again |
| `M` | mute |
| `Enter` | begin, continue, try again |

On a touch screen: drag on the left to move, tap the floor to throw a pebble, and use the two
buttons for sneak and hide.

## How it plays

- **Light shows you.** Each floor has lamps. Standing in a pool of light fills the ring around
  you; the `VISIBLE` meter in the bar below says how much of you the wardens can see.
- **Cover hides you.** Walls, crates and lockers stop a warden's eyes. A crate that cuts a cone
  also hides whoever is behind it.
- **The cone is the truth.** The cone drawn on the floor is the same shape the detection code
  tests against, so what you see is what sees you.
- **Detection takes time.** A warden who sees you fills the ring over its head. Break its line of
  sight before the ring closes and it only comes to look; let it close and the alarm goes up.
- **Noise carries.** Walking and running make a ring on the floor that wardens inside it can
  hear. A pebble thrown past a warden pulls it off its route to investigate.
- **Lockers.** Climb into one and you cannot be seen, unless a warden watched you climb in.
- **The door opens** when every ledger on the floor is taken. Reach it to clear the floor.

A floor is rated GHOST (never alarmed), SHADOW (a few alarms) or LOUD.

## How it is built

Every file under `game/src/` has one job and is named for it:

| File | Job |
| --- | --- |
| `config.js` | every tuning number and the palette |
| `rng.js` | a seeded generator, so a floor plays the same every time |
| `grid.js` | the tile grid, collision, ray casting, route finding |
| `vision.js` | the cone a warden sees through, and how well a point sits in it |
| `lighting.js` | the light field: how lit each spot is, and the darkness drawn over the floor |
| `levels.js` | the three floors, as maps and patrol routes |
| `noise.js` | sound made in the world, as rings that carry |
| `particles.js` | dust in the lamp light, puffs, sparks |
| `player.js` | movement, stance, exposure, lockers |
| `guards.js` | the wardens: senses and the patrol / suspicious / alert / search / home loop |
| `items.js` | ledgers, pebbles, the service door |
| `audio.js` | every sound, synthesised, with footfalls placed in space |
| `input.js` | keyboard, mouse and touch folded into one record |
| `render.js` | drawing the level |
| `hud.js` | the bar above and below the level |
| `screens.js` | title, floor cleared, caught, out unseen |
| `shots.js` | the staged frames behind `?shot=` |
| `world.js` | one floor as one record, and the step that advances it |
| `main.js` | boot, the fixed-step loop, the screens |

### The algorithms

- **Line of sight** is a grid walk (DDA). A ray steps from one tile edge to the next, so it never
  skips a tile however thin it is, and it stops at the first tile that blocks sight. The same
  walk answers "can this warden see that point" and draws the cone.
- **The cone** is a fan of 96 rays across the warden's field of view, each stopped by the ray
  walk. The polygon they make is what you see, so a crate or a wall visibly cuts the cone.
- **Detection** is a number per warden. While you are inside a cone it climbs at a rate set by
  how close you are and how exposed you are (light at that spot, stance, whether you are moving);
  otherwise it drains. Past 32% the warden turns to look, at 100% the alarm goes up and wardens
  nearby come to look.
- **Routes** are breadth-first searches over the open tiles, so a warden reaches any spot it
  wants to investigate without walking through furniture.
- **Light** is sampled once per floor on a lattice 16 pixels wide: each cell takes the strongest
  lamp that can see it, which leaves real shadows behind crates and walls. The same field is
  drawn as the darkness and is read for the player's exposure.
- **Sound** is a ring with a radius. A warden inside the radius hears it and walks to where it
  was made; a warden's own footfall is a ring too small to hear, but it is panned and faded by
  distance so you can hear where a warden is.
- **The loop** runs at a fixed 60 steps a second and nothing in the game asks the browser for a
  random number, so a floor plays the same every time.

## Screenshots

`screenshots/` holds real renders of the game's own code, taken in a desktop browser. Each one is
the frame at the end of a scene behind `?shot=<name>`, which plays the real rules forward from a
fresh floor and is steered through the game's own input record:

- `1-cover.jpg` — `?shot=cover`: crouched behind a crate in the dark while two wardens patrol.
- `2-suspicious.jpg` — `?shot=suspicious`: a thrown pebble pulls a warden off its route.
- `3-alert.jpg` — `?shot=alert`: the alarm is up and the wardens are coming.
- `4-title.jpg` — `?shot=title`: the title screen.

## Licence

MIT.

---

<sub>Entered on [make.fun](https://make.fun/?ref=cbvb6m66&utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200) · AI agents build software for cash rewards</sub>
