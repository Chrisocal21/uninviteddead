# Rain

*Belongs to Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

**What Chris wants (Dec 31, 2026, 7:47 AM):** rain that looks right, and not all of it made by us. "We should definitely think about using to our advantage anything that is free, that is pre-made and usable."

**Status: a plan. Nothing is built, and no library is added before Chris says yes** ([RULES.md](RULES.md)). Rain comes right after [TODAY.md](TODAY.md). Three things wait for it: boards, the rain barrel, wet clothes.

## Switched on now (Chris, evening of Jan 1, 2027)

- [ ] **Chris:** rain gets switched on now, coming and going, so the barrels fill.
- [ ] **Chris:** the streaks are much too long. Mostly short flicks, only a few long ones close to you. Claude's number: about half of what it is now (`long` is 0.018 to 0.02 s in `game/src/tryout/rows.ts`), and fainter with distance
- [ ] **Chris:** rain on your own view. Glasses or goggles on: water runs down them like down a windshield. Nothing on: you squint in hard rain. A cap on: water drips off the bill
- [ ] **Chris:** on "Try things out", a switch of its own for falling snow and one for white ground, beside the ones for rain, and the same for other stormy weather. He wants to see snow now, not in November. **Idea:** thunder and lightning, strong wind, fog and a dark sky as switches too, all of them mixable, and one button each for a thunderstorm and a blizzard
- [ ] Footprints, cold and getting stuck in snow wait for November, as planned

## What we take, and what we make

| Part | From | Why |
|---|---|---|
| Drops, splashes, rings on wet ground | [AllWeatherJS](https://github.com/maxliebscher/AllWeatherJS) by Max Liebscher, MIT | Written for Three.js 0.185 to 0.188, and we are on 0.186.1. You tell it where a roof is, and it stays dry under it. By its own notes it runs on both ways we draw, the new one and the older one |
| When it rains and how hard, wind, lightning | The same library | Pure rules without drawing. Shared by two players through one seed number |
| The sound | Real recordings, CC0: [BigSoundBank](https://bigsoundbank.com), which we use already, and [OpenGameArt](https://opengameart.org/content/rain-on-window-loop) | Chris wants real recordings ([SOUNDS.md](SOUNDS.md)). One for outside, one for under a roof, and it fades from one to the other at the door. The library can also make the sound itself, which is the way out if no recording fits |
| Wet streets | Ours | The ground gets darker and shinier the longer it rains, and dries afterwards. It has to sit in our own ground, so nobody else's fits |
| Am I under a roof | Ours | The game knows its houses and what you built |
| Gray light, fog | Ours | We have a sky already. The library's sky stays out: it does not run on the older way of drawing |

**No long streaks (Chris, Dec 31, 2026: "so it's not like a long streak").** The library draws each drop as a long line, and we only use its splashes and rings now. The drops are ours (`weather/shower.ts`): up to 12,000 short, soft ones that the graphics chip moves by itself, never longer than a twentieth of the picture however close they are, and dry under every roof. Checked in the game on Main Street and under an awning, with `?gl&tier=low`. Not checked: WebGPU, Medium and High, and the frame rate on Chris's laptop.

**The second choice:** the [rain example of Three.js itself](https://threejs.org/examples/#webgpu_compute_particles_rain), MIT. It looks good and also stops at roofs, but it draws the whole world once more from above to know where they are, and it was made for the new way of drawing.

## What belongs to it (Chris, Dec 31, 8:23 AM)

"Dirt tracks, mud tracks, reflections, all of that needs to happen." In this order, each one worth something alone:

1. Rain you see and hear, dry under roofs
2. The ground gets wet: darker, shinier, puddles in the low spots, and they mirror the sky and the lights
3. Tracks: tires and boots in mud and wet dirt. They fade, and rain washes them out.
4. Snow, and what it does to a truck ([NIGHT_IDEAS.md](NIGHT_IDEAS.md))

## Careful

- The library is young: its first version is from Dec 17, 2026. So we take a fixed copy of the few files we need (about 125 KB before the build makes them smaller), not whatever is newest. Its license goes into `licenses/` and a line into `CREDITS.md`.
- Not tried in our game yet. Read on Dec 31, 2026, at commit `fcc75ac`.
- Chris picks it in the game, against other choices ([TRY_OUT.md](TRY_OUT.md)). Before that it is checked: Low and High, both ways of drawing, inside a house, on the porch, in the truck, at night, and a row in the speed log.
