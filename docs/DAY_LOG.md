# Day Log

*Belongs to Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

What Claude is doing during a long run, written down while it happens. **If Chris asks "what is happening?", read "Right now", then the newest lines, and answer in a few short, plain sentences.** Times are Pacific. If "Last update" is more than an hour old, say so: the run may have stopped.

## Right now

**Last update:** Dec 30, 2026, 9:19 AM

- **Step:** 2 of 8, Speed
- **Doing:** The game no longer stops so long right after you pick a hero, and it skips work for things that did not change. Both are built. I am checking that nothing on screen gets stuck, then I measure the speed.
- **Next:** The speed test on the new version, then it goes live. After that step 3, weapon parts.
- **The live game:** As it was last night, nothing new yet. It works.
- **Stuck or broken:** nothing
- **Waiting on Chris:** nothing

## Today's steps

| Step | What | State |
|---|---|---|
| 1 | Make it safe, and measure | done |
| 2 | Speed | working on it |
| 3 | Weapon parts | waiting |
| 4 | Roads | waiting |
| 5 | Buildings that sit in the land | waiting |
| 6 | The menus: rounder and more modern | waiting |
| 7 | Play the loop, and fix what is wrong | waiting |
| 8 | Hand it over | waiting |

What each step means is in [PHASE_TRACKER.md](PHASE_TRACKER.md), under "Today".

## What happened, newest first

**Dec 30, 2026**

- **9:19 AM** Compared pictures in 14 places with the speed change on and off (night, flashlight, reloading, a falling tree, building, driving, doors, phone): equal to the pixel.
- **9:14 AM** Fixed those three. Longest stop on a first visit 395 ms before, 156 ms now. On a later visit 375 ms before, 127 ms now. All 925 tests pass.
- **9:03 AM** Found why the game stops after you pick a hero: it opened the sound at that moment, looked for ways around the town all at once, and got the big map ready while you were already playing.
- **9:01 AM** The speed change passed all 922 tests.
- **9:00 AM** Step 1 done. The speed test of the game as it is: 43 to 65 fps on the small graphics chip, woods slowest. The older way of drawing (WebGL) is 15 to 20% faster on that chip. All 14 results are in SPEED_LOG.md.
- **8:39 AM** Six unfinished pieces of work are on GitHub now, each on its own branch, so they are no longer only on one laptop. Started the big speed test.
- **8:34 AM** Started the seven hour plan.
