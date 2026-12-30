# Curling Warung Es — Merah vs Kuning

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/kochak05/kochak05-curling-game/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/kochak05/kochak05-curling-game/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A curling rink in a tropical warung: you skip the red stones (**MERAH**)
against Bang Es and his gold ones (**KUNING**) at the Gelora Es Nusantara,
where the boards advertise es teh and gorengan and the ice is pebbled,
polished, and ready to curl.

Built for make.fun's **"Make the best curling game"** bounty
([best-curling-game-20261228-2125](https://make.fun/bounty/best-curling-game-20261228-2125)),
$100 pool, 50 paid places.

![Sweeping a red stone toward the house — brush trail, both teams in the rings, end, hammer and score on screen](screenshots/1-cover.jpg)

## The match

- **4 ends, 4 stones each per end**, extra end if tied. The **hammer**
  (last stone of the end) passes to the team that did not score; a blank
  end keeps it. Closest stone to the button scores — one point per stone
  nearer than the opponent's best.
- **Call the shot:** DRAW to the button, GUARD in front of the house, or
  HIT for a take-out. The call suggests a line; aim, weight and turn are
  still yours, and the dotted path shows where the stone would run and
  rest on empty ice, curl included.
- **Weight bands** on the power meter — GUARD / DRAW / HIT / PEEL — match
  the shot they name. Too light and the stone never crosses the hog line
  and is removed; too heavy and it sails through the house.
- **Turn (curl):** put rotation on the handle and the stone bends sideways
  as it slows, more with more turn. Aim off the line and let it curl back.
- **Sweeping:** hold click or Space while your stone runs and the two
  brooms polish the ice in front of it — the stone travels farther and
  straighter, leaving a bright brush trail. Sweep stamina runs out, so
  spend it where the shot is won. Bang Es sweeps his own draws too.
- **Bang Es is a real skip:** he lists the draws, guards and take-outs a
  skip would call, simulates each on a copy of the sheet with the game's
  own physics, scores the resting position (shot stone, counting stones,
  guards), and plays the best with a human-sized error that shrinks as
  the match goes on. The same search powers your shot-call buttons.
- **Physics:** ice friction, curl that grows as the stone slows, equal-mass
  granite collisions (the hit stone runs straight, the shooter rolls off),
  hog line, back line and side lines all enforced.
- **Sound:** WebAudio-synthesised stone rumble that follows the fastest
  stone, granite clacks, broom swishes and a warung bell for your points.
  `M` mutes.

![Aiming a take-out: dotted curling path, ghost rest position, HIT called](screenshots/2-aim.jpg)
![Take-out — the gold stone is knocked off the button](screenshots/3-takeout.jpg)
![End scored: counting stones ringed in gold, hammer passes](screenshots/4-end-score.jpg)

## Controls

- **Mouse:** move to aim · wheel for weight · click to throw, keep holding
  to sweep
- **Keyboard:** ←/→ aim · ↑/↓ weight · `A`/`D` turn · `1`/`2`/`3` call
  draw/guard/hit · Space/Enter throw (hold Space to sweep) · `R` restart ·
  `M` mute

## Tech

Vanilla JS canvas, no libraries, no assets, no network requests — serve
`game/` from any static server, or run `node serve.ts`. The source is split
by job: `config.js` (sheet, teams, weight bands), `physics.js` (friction,
curl, collisions, sweeping, path prediction), `ai.js` (Bang Es's shot
search), `render.js` (the rink from above, brush trail, scoreboard),
`audio.js` (synthesised sound), `main.js` (match flow and input).

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `dossier.json` with the vendored
make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game (`?shot=cover|aim|hit|score`
presets freeze real game states), taken headlessly in Chrome.
