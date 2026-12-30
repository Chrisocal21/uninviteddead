# Day Log

*Belongs to Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

What Claude is doing during a long run, written down while it happens. **If Chris asks "what is happening?", read "Right now", then the newest lines, and answer in a few short, plain sentences.** Times are Pacific. If "Last update" is more than an hour old, say so: the run may have stopped.

## Right now

**Last update:** Dec 30, 2026, 11:08 AM

- **Step:** Step 5: cooking with real recipes
- **Doing:** The new roads are going live. Cooking is written and gets its first try in the game next: pick a recipe at a fire, watch it cook, take it off before it burns.
- **Next:** Look at the live site from the truck, then cook three meals in the game. After that the rounder menus (step 6).
- **The live game:** New roads and sidewalks in both towns, the new pistol, weapon parts and the Weapons tab.
- **Stuck or broken:** Nothing
- **Waiting on Chris:** nothing

## Newest pictures

All of them, with captions: [docs/pictures](pictures/README.md).

![Faded lines, sealed cracks, and the woods closing in.](pictures/2026-12-30/1049-highway.jpg)

*10:49 AM, step 4: Faded lines, sealed cracks, and the woods closing in.*

![Two worn tracks, weeds down the middle, loose stones to the sides.](pictures/2026-12-30/1049-gravel-road.jpg)

*10:49 AM, step 4: Two worn tracks, weeds down the middle, loose stones to the sides.*

![Worn asphalt with patches and cracks, concrete sidewalks with real slabs and curbs, and gravel where the edge broke off.](pictures/2026-12-30/1047-new-street.jpg)

*10:47 AM, step 4: Worn asphalt with patches and cracks, concrete sidewalks with real slabs and curbs, and gravel where the edge broke off.*

## Today's steps

| Step | What | State |
|---|---|---|
| 1 | Make it safe, and measure | done |
| 2 | Speed | done |
| 3 | Weapon parts | done |
| 4 | Roads | done |
| 5 | Buildings that sit in the land | working on it |
| 6 | The menus: rounder and more modern | waiting |
| 7 | Play the loop, and fix what is wrong | waiting |
| 8 | Hand it over | waiting |

What each step means is in [PHASE_TRACKER.md](PHASE_TRACKER.md), under "Today".

## What happened, newest first

**Dec 30, 2026**

- **11:08 AM** The new roads are on main: worn, cracked asphalt, edges that crumble into gravel, wheel tracks on the forest roads, slab sidewalks. They are also faster: Main Street went from 66 to 75 fps on the small chip, and from 75 to 85 with the older way of drawing.
- **10:39 AM** Weapon parts are live: 26 parts for the pistol, the shotgun, the knives and the hatchet, and a Weapons tab in the pause menu. 956 tests pass, and it is as fast as before
- **10:17 AM** Weapon parts work in the game: put on, aimed, fired, saved and loaded again. Fixed on the way: the butt pad hung in the wrong place, bluing also colored the wood, and three small faults of the tab
- **10:06 AM** Weapon parts: types, 946 tests and the build are good. Next come the pictures
- **10:06 AM** The speed version is live. All 14 places draw as before, at the same speed or a little better, and the first seconds of a game stop less than half as long
- **9:50 AM** Ten speed measurements thrown away: a test browser of mine was still open, so two games shared the chip. They are being measured again, and a run now refuses to start next to another game
- **9:50 AM** Started the picture folder: pictures from the game with captions, for each step of the day
- **9:41 AM** Weapon parts: fitted to the newest guns. Two of the 28 parts are taken out, because the shotgun is full length by now
- **9:41 AM** The first seconds of a game: the longest stop is down from 395 to 156 ms on a first visit, and from 375 to 127 ms later
- **9:41 AM** The speed run found a fault in my new version before it went live: on a slow chip, Continue could leave you on the title. Repeated three times, fixed, and checked three times
- **9:19 AM** Compared pictures in 14 places with the speed change on and off (night, flashlight, reloading, a falling tree, building, driving, doors, phone): equal to the pixel.
- **9:14 AM** Fixed those three. Longest stop on a first visit 395 ms before, 156 ms now. On a later visit 375 ms before, 127 ms now. All 925 tests pass.
- **9:03 AM** Found why the game stops after you pick a hero: it opened the sound at that moment, looked for ways around the town all at once, and got the big map ready while you were already playing.
- **9:01 AM** The speed change passed all 922 tests.
- **9:00 AM** Step 1 done. The speed test of the game as it is: 43 to 65 fps on the small graphics chip, woods slowest. The older way of drawing (WebGL) is 15 to 20% faster on that chip. All 14 results are in SPEED_LOG.md.
- **8:39 AM** Six unfinished pieces of work are on GitHub now, each on its own branch, so they are no longer only on one laptop. Started the big speed test.
- **8:34 AM** Started the seven hour plan.
