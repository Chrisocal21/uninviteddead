# Day Log

*Belongs to Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

What Claude is doing during a long run, written down while it happens. **If Chris asks "what is happening?", read "Right now", then the newest lines, and answer in a few short, plain sentences.** Times are Pacific. If "Last update" is more than an hour old, say so: the run may have stopped.

## Right now

**Last update:** Dec 30, 2026, 12:07 PM

- **Step:** Step 7: play the loop, and fix what is wrong
- **Doing:** Taking pictures of the newest game for showing off, and the same views next to photos of the real places. Then a new game from the title, played the way you would.
- **Next:** Play a whole day and a night in a house of your own, write down every fault, and fix the broken things first.
- **The live game:** Cooking with twelve recipes, the sawed-off, and rounder menus. New roads and sidewalks, the new pistol, weapon parts.
- **Stuck or broken:** Nothing
- **Waiting on Chris:** nothing

## Newest pictures

All of them, with captions: [docs/pictures](pictures/README.md).

![Twelve recipes, what each one takes, and what it does for you.](pictures/2026-12-30/1155-menus-recipes.jpg)

*11:55 AM, step 6: Twelve recipes, what each one takes, and what it does for you.*

![Rounder, fewer frames, more room, and one clearly chosen thing.](pictures/2026-12-30/1153-menus-crafting.jpg)

*11:53 AM, step 6: Rounder, fewer frames, more room, and one clearly chosen thing.*

![The way into the game.](pictures/2026-12-30/1152-title-screen.jpg)

*11:52 AM, step 6: The way into the game.*

## Today's steps

| Step | What | State |
|---|---|---|
| 1 | Make it safe, and measure | done |
| 2 | Speed | done |
| 3 | Weapon parts | done |
| 4 | Roads | done |
| 5 | Cooking with real recipes | done |
| 6 | The menus: rounder and more modern | done |
| 7 | Play the loop, and fix what is wrong | working on it |
| 8 | Hand it over | waiting |

What each step means is in [PHASE_TRACKER.md](PHASE_TRACKER.md), under "Today".

## What happened, newest first

**Dec 30, 2026**

- **12:07 PM** Three things went live: cooking with twelve recipes, the double barrel made over as a sawed-off, and rounder menus with one clear color for what is chosen. All 967 tests pass, and the game is as fast as before (68 to 84 fps on the small chip).
- **11:37 AM** Cooking tried in the game: camp stew, chili, fish, potatoes, tea and oats, on a campfire, a stove and a barrel. Take it off in time or it burns. Recipe cards turn up in kitchens. Also found and fixed on the live game: after the first pause, words like G to search stayed hidden.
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
