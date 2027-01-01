# Speed Log

*Belongs to Part 6 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

Every speed test goes in this file, so Chris can see in one table whether a change made the game slower. Newest rows go at the bottom. Never change an old row.

## When to run it

- **The full run:** once on `main` as it is, before the next change. Those are the first rows, and everything after is held against them. Then after any change made for speed, and at the end of a day's work.
- **The short run:** after every other merge into `main`, before the push. Only Main Street in Concrete, and Main Street with 24 of the dead about, in both ways of drawing. About 5 minutes. If the change is about one place (a road, the woods), add a stop there.
- The last rows on `main` are the "before", so nothing is measured twice.

## The full run

On Chris's laptop, one game tab, nothing else heavy open, 1536 x 776. The same way every time:

1. `pnpm dev`, then open the game with `?tier=low`. Afterwards the whole run again with `?gl&tier=low`, the older way of drawing.
2. In the Mods tab: God mode on, "The dead leave you alone" on, "Stop the clock" on, noon.
3. Go to each stop below from the Mods tab, wait 10 seconds, press F9, stand still for the 60 seconds, and copy the result.
4. At each stop, write down the drawings a frame (`ud.land.renderer.info.render.drawCalls` in the console) and look at the picture: nothing missing, nothing flickering, no errors in the console.

| Town | Stops |
|---|---|
| Concrete | Main Street, Deep Woods, The Old Bridge, and Main Street again with 24 of the dead about |
| Rockport | Main Street, Old Forest, The Bridge |

That is about 15 minutes for both ways of drawing, and the loading on top.

## What counts as good

- 60 fps at the stops, 45 with 24 of the dead about (rule 3 in [RULES.md](RULES.md)).
- **Always read the sharpness with the fps.** The game lowers the sharpness by itself to keep the speed up. The same fps at a lower sharpness is slower.
- Two runs of the same thing can differ by 5 fps. If a stop is more than 5 fps slower than before, or clearly less sharp, run it again. Still slower: do not push it. Write the row anyway, with "slower, not pushed", and find the cause first.
- An error in the console, or something missing in the picture, counts as failed, however fast it is.
- Only numbers that were really measured. A stop that was not run gets "not run" and the reason.

## The log

Unless a row says otherwise: Chris's laptop, on the small graphics chip built into it, not on the strong card. That is what a plain laptop has. The strong card is about three times as fast.

**What the eighteen years cost (Dec 31, 2026):** 74 fps in the clean town, 70 as it is now, over the same six spots. Two spots lose more: 9 on Main Street at the pharmacy, 8 on the east street. A second run of the clean town, with other work beside it, was 20 fps slower than the first, so those two are not proved and are measured again when the computer is quiet. **There is no single expensive layer:** each new layer was switched off and on by itself at three spots (single leaves and far tufts, blackberries, grass, bushes and ferns, paint and paper). None made more than 1.3 thousandths of a second of difference, and switching nothing at all already made up to 1.2.

**What the bigger map and the real places cost (Jan 1, 2027):** what is live against the day branch, one after the other, nobody at the computer. More than the 3 frames that were the limit, so it is looked into before anything goes live.

| | Live | Day branch |
|---|---|---|
| Frames, average of seven spots | 73 | 69 |
| First visit, until "New game" can be pressed | 66 s | 89 s |
| Later visits | 37 s | 49 s |
| Download up to there | 62.6 MB | 65.0 MB |
| Memory on the graphics chip, in town | 2.9 GB | 3.6 GB |
| Memory of the browser, in town | 5.4 GB | 7.1 GB |

The loading was measured with the finished build served from this laptop, so the time the download takes on the internet comes on top. The browser had no window on the screen; in an ordinary one the seconds may be others, but the two can be compared. The live game against itself, three starts each, differed by up to 2.5 frames at a spot.

| Date | Commit | What changed | Drawn with | Stop | Average fps | Slowest 1% | Sharpness | Drawings a frame | Picture and console |
|---|---|---|---|---|---|---|---|---|---|
| Dec 30, 2026 | 7984da7 | Nothing yet: main before today's work | WebGPU | Concrete, Main Street | 64.7 | 26.9 | 100% | 176 | good, no errors |
| Dec 30, 2026 | 7984da7 | Nothing yet: main before today's work | WebGPU | Concrete, Deep Woods | 43.4 | 20.7 | 85% | 210 | good, no errors |
| Dec 30, 2026 | 7984da7 | Nothing yet: main before today's work | WebGPU | Concrete, The Old Bridge | 53.3 | 22.4 | 85% | 233 | good, no errors |
| Dec 30, 2026 | 7984da7 | Nothing yet: main before today's work | WebGPU | Concrete, Main Street with 24 dead | 62.8 | 26.9 | 100% | 194 | good, no errors |
| Dec 30, 2026 | 7984da7 | Nothing yet: main before today's work | WebGPU | Rockport, Main Street | 61.4 | 28.7 | 99% | 116 | good, no errors |
| Dec 30, 2026 | 7984da7 | Nothing yet: main before today's work | WebGPU | Rockport, Old Forest | 44.1 | 19.4 | 85% | 220 | good, no errors |
| Dec 30, 2026 | 7984da7 | Nothing yet: main before today's work | WebGPU | Rockport, The Bridge | 50.8 | 23.7 | 85% | 189 | good, no errors |
| Dec 30, 2026 | 7984da7 | Nothing yet: main before today's work | WebGL | Concrete, Main Street | 76.3 | 41.5 | 100% | 173 | good, no errors |
| Dec 30, 2026 | 7984da7 | Nothing yet: main before today's work | WebGL | Concrete, Deep Woods | 51.9 | 34.3 | 85% | 210 | good, no errors |
| Dec 30, 2026 | 7984da7 | Nothing yet: main before today's work | WebGL | Concrete, The Old Bridge | 60.4 | 38.4 | 88% | 239 | good, no errors |
| Dec 30, 2026 | 7984da7 | Nothing yet: main before today's work | WebGL | Concrete, Main Street with 24 dead | 73.4 | 40.6 | 100% | 196 | good, no errors |
| Dec 30, 2026 | 7984da7 | Nothing yet: main before today's work | WebGL | Rockport, Main Street | 69.9 | 45.3 | 100% | 120 | good, no errors |
| Dec 30, 2026 | 7984da7 | Nothing yet: main before today's work | WebGL | Rockport, Old Forest | 53.7 | 39.0 | 85% | 220 | good, no errors |
| Dec 30, 2026 | 7984da7 | Nothing yet: main before today's work | WebGL | Rockport, The Bridge | 59.4 | 39.2 | 85% | 180 | good, no errors |
| Dec 30, 2026 | step 2 of Dec 30 | What did not change skips its work, and shorter stops at the start | WebGPU | Concrete, Main Street | 65.4 | 29.4 | 100% | 174 | good, no errors |
| Dec 30, 2026 | step 2 of Dec 30 | What did not change skips its work, and shorter stops at the start | WebGPU | Concrete, Deep Woods | 44.0 | 20.0 | 85% | 210 | good, no errors |
| Dec 30, 2026 | step 2 of Dec 30 | What did not change skips its work, and shorter stops at the start | WebGPU | Concrete, The Old Bridge | 53.7 | 24.6 | 85% | 227 | good, no errors |
| Dec 30, 2026 | step 2 of Dec 30 | What did not change skips its work, and shorter stops at the start | WebGPU | Concrete, Main Street with 24 dead | 62.4 | 28.6 | 100% | 198 | good, no errors |
| Dec 30, 2026 | step 2 of Dec 30 | What did not change skips its work, and shorter stops at the start | WebGPU | Rockport, Main Street | 61.0 | 28.7 | 99% | 120 | good, no errors |
| Dec 30, 2026 | step 2 of Dec 30 | What did not change skips its work, and shorter stops at the start | WebGPU | Rockport, Old Forest | 44.4 | 19.7 | 85% | 220 | good, no errors |
| Dec 30, 2026 | step 2 of Dec 30 | What did not change skips its work, and shorter stops at the start | WebGPU | Rockport, The Bridge | 51.6 | 24.1 | 85% | 177 | good, no errors |
| Dec 30, 2026 | step 2 of Dec 30 | What did not change skips its work, and shorter stops at the start | WebGL | Concrete, Main Street | 75.9 | 45.5 | 100% | 172 | good, no errors |
| Dec 30, 2026 | step 2 of Dec 30 | What did not change skips its work, and shorter stops at the start | WebGL | Concrete, Deep Woods | 52.7 | 33.8 | 85% | 210 | good, no errors |
| Dec 30, 2026 | step 2 of Dec 30 | What did not change skips its work, and shorter stops at the start | WebGL | Concrete, The Old Bridge | 60.2 | 42.2 | 88% | 230 | good, no errors |
| Dec 30, 2026 | step 2 of Dec 30 | What did not change skips its work, and shorter stops at the start | WebGL | Concrete, Main Street with 24 dead | 73.0 | 39.6 | 100% | 209 | good, no errors |
| Dec 30, 2026 | step 2 of Dec 30 | What did not change skips its work, and shorter stops at the start | WebGL | Rockport, Main Street | 69.3 | 44.2 | 100% | 121 | good, no errors |
| Dec 30, 2026 | step 2 of Dec 30 | What did not change skips its work, and shorter stops at the start | WebGL | Rockport, Old Forest | 53.3 | 33.5 | 85% | 220 | good, no errors |
| Dec 30, 2026 | step 2 of Dec 30 | What did not change skips its work, and shorter stops at the start | WebGL | Rockport, The Bridge | 60.3 | 45.2 | 85% | 186 | good, no errors |
| Dec 30, 2026 | step 3 of Dec 30 | 26 weapon parts and the Weapons tab | WebGPU | Concrete, Main Street | 65.7 | 29.0 | 100% | 182 | good, no errors |
| Dec 30, 2026 | step 3 of Dec 30 | 26 weapon parts and the Weapons tab | WebGPU | Concrete, Main Street with 24 dead | 62.9 | 27.7 | 100% | 206 | good, no errors |
| Dec 30, 2026 | step 3 of Dec 30 | 26 weapon parts and the Weapons tab | WebGL | Concrete, Main Street | 74.7 | 39.6 | 100% | 177 | good, no errors |
| Dec 30, 2026 | step 3 of Dec 30 | 26 weapon parts and the Weapons tab | WebGL | Concrete, Main Street with 24 dead | 72.3 | 38.5 | 100% | 200 | good, no errors |
| Dec 30, 2026 | step 4 of Dec 30 | New roads and sidewalks | WebGPU | Concrete, Main Street | 74.7 | 32.5 | 100% | 175 | good, no errors |
| Dec 30, 2026 | step 4 of Dec 30 | New roads and sidewalks | WebGPU | Concrete, Main Street with 24 dead | 70.6 | 33.4 | 100% | 205 | good, no errors |
| Dec 30, 2026 | step 4 of Dec 30 | New roads and sidewalks | WebGPU | Concrete, Deep Woods | 50.4 | 22.7 | 85% | 210 | good, no errors |
| Dec 30, 2026 | step 4 of Dec 30 | New roads and sidewalks | WebGPU | Concrete, The Old Bridge | 50.5 | 23.7 | 85% | 210 | good, no errors |
| Dec 30, 2026 | step 4 of Dec 30 | New roads and sidewalks | WebGL | Concrete, Main Street | 84.5 | 39.6 | 100% | 180 | good, no errors |
| Dec 30, 2026 | step 4 of Dec 30 | New roads and sidewalks | WebGL | Concrete, Main Street with 24 dead | 71.2 | 37.1 | 99% | 216 | good, no errors |
| Dec 30, 2026 | step 4 of Dec 30 | New roads and sidewalks | WebGL | Concrete, Deep Woods | 60.0 | 15.3 | 85% | 210 | one stop of a third of a second: something else ran on the laptop. Measured again below |
| Dec 30, 2026 | step 4 of Dec 30 | New roads and sidewalks | WebGL | Concrete, The Old Bridge | 60.9 | 39.9 | 88% | 210 | good, no errors |
| Dec 30, 2026 | step 4 of Dec 30 | New roads and sidewalks, second run | WebGL | Concrete, Deep Woods | 59.9 | 32.7 | 85% | 210 | good, no errors |
| Dec 30, 2026 | step 5 of Dec 30 | Cooking | WebGPU | Concrete, Main Street | 74.2 | 34.0 | 100% | 178 | good, no errors |
| Dec 30, 2026 | step 5 of Dec 30 | Cooking | WebGPU | Concrete, Main Street with 24 dead | 70.6 | 35.1 | 99% | 210 | good, no errors |
| Dec 30, 2026 | step 5 of Dec 30 | Cooking | WebGL | Concrete, Main Street | 67.7 | 41.5 | 100% | 175 | another browser was using the laptop. Measured again below |
| Dec 30, 2026 | step 5 of Dec 30 | Cooking | WebGL | Concrete, Main Street with 24 dead | 51.6 | 33.2 | 85% | 205 | another browser was using the laptop. Measured again below |
| Dec 30, 2026 | step 5 of Dec 30 | Cooking, second run | WebGL | Concrete, Main Street | 84.5 | 41.4 | 100% | 176 | good, no errors |
| Dec 30, 2026 | step 5 of Dec 30 | Cooking, second run | WebGL | Concrete, Main Street with 24 dead | 77.5 | 43.4 | 100% | 214 | good, no errors |
| Dec 30, 2026 | step 6 of Dec 30 | Rounder menus and the sawed-off | WebGPU | Concrete, Main Street | 74.6 | 32.9 | 100% | 174 | good, no errors |
| Dec 30, 2026 | step 6 of Dec 30 | Rounder menus and the sawed-off | WebGPU | Concrete, Main Street with 24 dead | 68.2 | 30.9 | 100% | 218 | good, no errors |
| Dec 30, 2026 | step 6 of Dec 30 | Rounder menus and the sawed-off | WebGL | Concrete, Main Street | 84.4 | 42.4 | 100% | 178 | good, no errors |
| Dec 30, 2026 | step 6 of Dec 30 | Rounder menus and the sawed-off | WebGL | Concrete, Main Street with 24 dead | 74.9 | 42.1 | 100% | 217 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | The end of the day: everything of today | WebGPU | Concrete, Main Street | 72.4 | 35.7 | 100% | 178 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | The end of the day: everything of today | WebGPU | Concrete, Deep Woods | 51.0 | 26.2 | 85% | 210 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | The end of the day: everything of today | WebGPU | Concrete, The Old Bridge | 61.5 | 29.8 | 87% | 230 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | The end of the day: everything of today | WebGPU | Concrete, Main Street with 24 dead | 69.3 | 34.0 | 100% | 198 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | The end of the day: everything of today | WebGPU | Rockport, Main Street | 67.2 | 34.0 | 100% | 119 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | The end of the day: everything of today | WebGPU | Rockport, Old Forest | 48.2 | 24.6 | 85% | 220 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | The end of the day: everything of today | WebGPU | Rockport, The Bridge | 57.1 | 28.7 | 85% | 180 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | The end of the day: everything of today | WebGL | Concrete, Main Street | 82.2 | 44.6 | 100% | 172 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | The end of the day: everything of today | WebGL | Concrete, Deep Woods | 60.6 | 40.0 | 85% | 210 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | The end of the day: everything of today | WebGL | Concrete, The Old Bridge | 60.2 | 42.9 | 99% | 236 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | The end of the day: everything of today | WebGL | Concrete, Main Street with 24 dead | 75.6 | 41.3 | 100% | 199 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | The end of the day: everything of today | WebGL | Rockport, Main Street | 75.8 | 44.6 | 100% | 121 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | The end of the day: everything of today | WebGL | Rockport, Old Forest | 57.8 | 42.2 | 85% | 220 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | The end of the day: everything of today | WebGL | Rockport, The Bridge | 60.2 | 40.8 | 92% | 177 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | Strong chip, High graphics | WebGPU | Concrete, Main Street | 62.4 | 38.6 | 82% | 467 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | Strong chip, High graphics | WebGPU | Concrete, Deep Woods | 33.1 | 28.1 | 70% | 401 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | Strong chip, High graphics | WebGL | Concrete, Main Street | 65.7 | 29.8 | 98% | 455 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | Strong chip, High graphics | WebGL | Concrete, Deep Woods | 38.9 | 35.1 | 70% | 401 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | Strong chip, Medium graphics | WebGPU | Concrete, Main Street | 88.2 | 50.0 | 100% | 355 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | Strong chip, Medium graphics | WebGPU | Concrete, Deep Woods | 61.8 | 45.8 | 70% | 368 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | Strong chip, Medium graphics | WebGL | Concrete, Main Street | 75.9 | 42.8 | 100% | 363 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | Strong chip, Medium graphics | WebGL | Concrete, Deep Woods | 61.7 | 46.5 | 92% | 368 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | Small chip, Medium graphics | WebGPU | Concrete, Main Street | 37.3 | 26.6 | 70% | 363 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | Small chip, Medium graphics | WebGPU | Concrete, Deep Woods | 18.9 | 12.2 | 70% | 368 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | Small chip, Medium graphics | WebGL | Concrete, Main Street | 46.5 | 31.3 | 70% | 359 | good, no errors |
| Dec 30, 2026 | step 8 of Dec 30 | Small chip, Medium graphics | WebGL | Concrete, Deep Woods | 24.3 | 18.2 | 70% | 368 | good, no errors |
| Dec 30, 2026 | step 12 of Dec 30 | Strong chip, Medium graphics: before more light in the woods | WebGPU | Concrete, Deep Woods | 61.4 | 45.1 | 71% | not read | good, no errors |
| Dec 30, 2026 | step 12 of Dec 30 | Strong chip, Medium graphics: with more light in the woods | WebGPU | Concrete, Deep Woods | 61.3 | 46.8 | 71% | not read | good, no errors |
| Dec 30, 2026 | bec9e72 | Strong chip, Medium graphics: the last of the day, with the wild food in it | WebGPU | Concrete, Main Street | 86.2 | 49.0 | 100% | not read | good, no errors |
| Dec 30, 2026 | bec9e72 | Strong chip, Medium graphics: the last of the day, with the wild food in it | WebGPU | Concrete, Deep Woods | 61.3 | 42.8 | 70% | not read | good, no errors |
| Dec 31, 2026 | 87c99a0 | Strong chip, Medium graphics: the open field in the southwest (-331, 359), looking north. A test was running beside it. Chris saw 17 fps there; the small chip is about three times slower, so that fits, but it was not measured on it today | WebGPU | Concrete, the open field | 54.1 | 32.5 | 70% | 416 | good, no errors |
| Dec 31, 2026 | 87c99a0 | Strong chip, Medium graphics: the open field in the southwest (-331, 359), looking south. A test was running beside it. Chris saw 17 fps there; the small chip is about three times slower, so that fits, but it was not measured on it today | WebGPU | Concrete, the open field | 55.8 | 31.6 | 70% | 351 | good, no errors |
| Dec 31, 2026 | 8ce5931 | Strong chip, Medium graphics: before the eighteen years, with the first evening as the start | WebGPU | Concrete, Main Street, looking east | 62.7 | 39.9 | 76% | 458 | good, no errors |
| Dec 31, 2026 | 8ce5931 | Strong chip, Medium graphics: before the eighteen years, with the first evening as the start | WebGPU | Concrete, the street of the first houses (-61, 318), looking south | 56.0 | 26.0 | 70% | 509 | good, no errors |
| Dec 31, 2026 | 8ce5931 | Strong chip, Medium graphics: before the eighteen years, with the first evening as the start | WebGPU | Concrete, the west street (-560, 43), looking east | 59.3 | 36.9 | 70% | 540 | good, no errors |
| Dec 31, 2026 | 8ce5931 | Strong chip, Medium graphics: before the eighteen years, with the first evening as the start | WebGPU | Concrete, Deep Woods | 60.5 | 42.7 | 73% | 374 | good, no errors |
| Dec 31, 2026 | d2a67a2 | Strong chip, Medium graphics: with the green, the blackberries, the notices and the line of cars. Other work ran beside it, so the slowest 1% says little | WebGPU | Concrete, Main Street, looking east | 69.5 | 18.8 | 100% | 457 | good, no errors |
| Dec 31, 2026 | d2a67a2 | Strong chip, Medium graphics: with the green, the blackberries, the notices and the line of cars. Other work ran beside it, so the slowest 1% says little | WebGPU | Concrete, the street of the first houses (-61, 318), looking south | 53.1 | 23.1 | 70% | 509 | good, no errors |
| Dec 31, 2026 | d2a67a2 | Strong chip, Medium graphics: with the green, the blackberries, the notices and the line of cars. Other work ran beside it, so the slowest 1% says little | WebGPU | Concrete, the west street (-560, 43), looking east | 67.5 | 24.7 | 100% | 549 | good, no errors |
| Dec 31, 2026 | d2a67a2 | Strong chip, Medium graphics: with the green, the blackberries, the notices and the line of cars. Other work ran beside it, so the slowest 1% says little | WebGPU | Concrete, Deep Woods | 61.0 | 45.3 | 72% | 376 | good, no errors |
| Dec 31, 2026 | d2a67a2 | Strong chip, Medium graphics: with the green, the blackberries, the notices and the line of cars. Other work ran beside it, so the slowest 1% says little | WebGPU | Concrete, the line of cars (-332, 239), looking west | 74.4 | 20.4 | 94% | 358 | good, no errors |
| Dec 31, 2026 | 4761f81 | Strong chip, Medium graphics: with the broken windows, the sagging roofs and nine houses gone | WebGPU | Concrete, Main Street, looking east | 75.7 | 47.0 | 100% | 462 | good, no errors |
| Dec 31, 2026 | 4761f81 | Strong chip, Medium graphics: with the broken windows, the sagging roofs and nine houses gone | WebGPU | Concrete, the street of the first houses (-61, 318), looking south | 66.6 | 29.0 | 100% | 521 | good, no errors |
| Dec 31, 2026 | 4761f81 | Strong chip, Medium graphics: with the broken windows, the sagging roofs and nine houses gone | WebGPU | Concrete, the east street (53, 420), looking south | 79.3 | 42.6 | 100% | 367 | good, no errors |
| Dec 31, 2026 | 4761f81 | Strong chip, Medium graphics: with the broken windows, the sagging roofs and nine houses gone. Second start, slower everywhere, also where nothing changed: other work ran beside it. To be measured again when it is quiet | WebGPU | Concrete, the west street (-560, 43), looking east | 60.7 | 16.0 | 70% | 548 | good, no errors |
| Dec 31, 2026 | 4761f81 | Strong chip, Medium graphics: with the broken windows, the sagging roofs and nine houses gone. Second start, slower everywhere, also where nothing changed: other work ran beside it. To be measured again when it is quiet | WebGPU | Concrete, Deep Woods | 59.3 | 22.3 | 70% | 376 | good, no errors |
| Dec 31, 2026 | 4761f81 | Strong chip, Medium graphics: with the broken windows, the sagging roofs and nine houses gone. Second start, slower everywhere, also where nothing changed: other work ran beside it. To be measured again when it is quiet | WebGPU | Concrete, the line of cars (-332, 239), looking west | 49.7 | 26.9 | 70% | 366 | good, no errors |
| Dec 31, 2026 | 4761f81 | Strong chip, Medium graphics: with the broken windows, the sagging roofs and nine houses gone. Second start, slower everywhere, also where nothing changed: other work ran beside it. To be measured again when it is quiet | WebGPU | Concrete, Main Street at the pharmacy, looking west | 46.0 | 23.9 | 70% | 424 | good, no errors |
| Dec 31, 2026 | 4f87251 | Strong chip, Medium graphics, one start after the other within minutes, to see what eighteen years cost. Clean town (`?age=0`) | WebGPU | Concrete, Main Street, looking east | 72.1 | 22.3 | not written down | not written down | good, no errors |
| Dec 31, 2026 | 4f87251 | Strong chip, Medium graphics, one start after the other within minutes, to see what eighteen years cost. Clean town (`?age=0`) | WebGPU | Concrete, the street of the first houses (-61, 318), looking south | 66.0 | 25.6 | not written down | not written down | good, no errors |
| Dec 31, 2026 | 4f87251 | Strong chip, Medium graphics, one start after the other within minutes, to see what eighteen years cost. Clean town (`?age=0`) | WebGPU | Concrete, the east street (53, 420), looking south | 76.0 | 24.2 | not written down | not written down | good, no errors |
| Dec 31, 2026 | 4f87251 | Strong chip, Medium graphics, one start after the other within minutes, to see what eighteen years cost. Clean town (`?age=0`) | WebGPU | Concrete, the line of cars (-332, 239), looking west | 78.1 | 45.0 | not written down | not written down | good, no errors |
| Dec 31, 2026 | 4f87251 | Strong chip, Medium graphics, one start after the other within minutes, to see what eighteen years cost. Clean town (`?age=0`) | WebGPU | Concrete, Main Street at the pharmacy, looking west | 71.3 | 22.8 | not written down | not written down | good, no errors |
| Dec 31, 2026 | 4f87251 | Strong chip, Medium graphics, one start after the other within minutes, to see what eighteen years cost. Clean town (`?age=0`) | WebGPU | Concrete, the hill | 80.1 | 38.2 | not written down | not written down | good, no errors |
| Dec 31, 2026 | 4f87251 | Strong chip, Medium graphics, one start after the other within minutes, to see what eighteen years cost. As it is, after eighteen years | WebGPU | Concrete, Main Street, looking east | 74.1 | 21.9 | not written down | not written down | good, no errors |
| Dec 31, 2026 | 4f87251 | Strong chip, Medium graphics, one start after the other within minutes, to see what eighteen years cost. As it is, after eighteen years | WebGPU | Concrete, the street of the first houses (-61, 318), looking south | 62.4 | 25.8 | not written down | not written down | good, no errors |
| Dec 31, 2026 | 4f87251 | Strong chip, Medium graphics, one start after the other within minutes, to see what eighteen years cost. As it is, after eighteen years | WebGPU | Concrete, the east street (53, 420), looking south | 68.1 | 22.7 | not written down | not written down | good, no errors |
| Dec 31, 2026 | 4f87251 | Strong chip, Medium graphics, one start after the other within minutes, to see what eighteen years cost. As it is, after eighteen years | WebGPU | Concrete, the line of cars (-332, 239), looking west | 76.6 | 30.4 | not written down | not written down | good, no errors |
| Dec 31, 2026 | 4f87251 | Strong chip, Medium graphics, one start after the other within minutes, to see what eighteen years cost. As it is, after eighteen years | WebGPU | Concrete, Main Street at the pharmacy, looking west | 62.7 | 36.5 | not written down | not written down | good, no errors |
| Dec 31, 2026 | 4f87251 | Strong chip, Medium graphics, one start after the other within minutes, to see what eighteen years cost. As it is, after eighteen years | WebGPU | Concrete, the hill | 75.4 | 23.0 | not written down | not written down | good, no errors |
| Dec 31, 2026 | 3e8e2d2 | Strong chip, Medium graphics: with everything live since 2:32 PM (fire hall, ambulance, bare shelves) and each place with its own size. As many drawings and triangles as before. Two other test runs beside it, slower almost everywhere, to be measured again when it is quiet | WebGPU | Concrete, Main Street, looking east | 64.1 | 30.7 | 70% | 460 | good, no errors |
| Dec 31, 2026 | 3e8e2d2 | Strong chip, Medium graphics: with everything live since 2:32 PM (fire hall, ambulance, bare shelves) and each place with its own size. As many drawings and triangles as before. Two other test runs beside it, slower almost everywhere, to be measured again when it is quiet | WebGPU | Concrete, the street of the first houses (-61, 318), looking south | 57.9 | 27.7 | 70% | 516 | good, no errors |
| Dec 31, 2026 | 3e8e2d2 | Strong chip, Medium graphics: with everything live since 2:32 PM (fire hall, ambulance, bare shelves) and each place with its own size. As many drawings and triangles as before. Two other test runs beside it, slower almost everywhere, to be measured again when it is quiet | WebGPU | Concrete, the east street (53, 420), looking south | 55.8 | 26.0 | 70% | 382 | good, no errors |
| Dec 31, 2026 | 3e8e2d2 | Strong chip, Medium graphics: with everything live since 2:32 PM (fire hall, ambulance, bare shelves) and each place with its own size. As many drawings and triangles as before. Two other test runs beside it, slower almost everywhere, to be measured again when it is quiet | WebGPU | Concrete, the west street (-560, 43), looking east | 56.6 | 41.0 | 70% | 550 | good, no errors |
| Dec 31, 2026 | 3e8e2d2 | Strong chip, Medium graphics: with everything live since 2:32 PM (fire hall, ambulance, bare shelves) and each place with its own size. As many drawings and triangles as before. Two other test runs beside it, slower almost everywhere, to be measured again when it is quiet | WebGPU | Concrete, Deep Woods | 60.5 | 46.8 | 70% | 378 | good, no errors |
| Dec 31, 2026 | 3e8e2d2 | Strong chip, Medium graphics: with everything live since 2:32 PM (fire hall, ambulance, bare shelves) and each place with its own size. As many drawings and triangles as before. Two other test runs beside it, slower almost everywhere, to be measured again when it is quiet | WebGPU | Concrete, the line of cars (-332, 239), looking west | 66.9 | 27.7 | 79% | 362 | good, no errors |
| Dec 31, 2026 | 3e8e2d2 | Strong chip, Medium graphics: with everything live since 2:32 PM (fire hall, ambulance, bare shelves) and each place with its own size. As many drawings and triangles as before. Two other test runs beside it, slower almost everywhere, to be measured again when it is quiet | WebGPU | Concrete, Main Street at the pharmacy, looking west | 67.3 | 19.5 | 85% | 422 | good, no errors |
| Dec 31, 2026 | 3e8e2d2 | Strong chip, Medium graphics: with everything live since 2:32 PM (fire hall, ambulance, bare shelves) and each place with its own size. As many drawings and triangles as before. Two other test runs beside it, slower almost everywhere, to be measured again when it is quiet | WebGPU | Concrete, the hill | 59.6 | 31.2 | 70% | 445 | good, no errors |
| Dec 31, 2026 | 628049c | Strong chip, Medium graphics, sharpness held at 100%, one version after the other on a warm laptop, average of four starts. Compare only with rows that say the same. What is live | WebGPU | Concrete, Main Street, looking east | 56.5 | 27.8 | 100% | 461 | good, no errors |
| Dec 31, 2026 | 628049c | Strong chip, Medium graphics, sharpness held at 100%, one version after the other on a warm laptop, average of four starts. Compare only with rows that say the same. What is live | WebGPU | Concrete, Main Street at the pharmacy, looking west | 50.2 | 19.9 | 100% | 408 | good, no errors |
| Dec 31, 2026 | 628049c | Strong chip, Medium graphics, sharpness held at 100%, one version after the other on a warm laptop, average of four starts. Compare only with rows that say the same. What is live | WebGPU | Concrete, the street of the first houses (-61, 318), looking south | 35.0 | 10.8 | 100% | 504 | good, no errors |
| Dec 31, 2026 | 628049c | Strong chip, Medium graphics, sharpness held at 100%, one version after the other on a warm laptop, average of four starts. Compare only with rows that say the same. What is live | WebGPU | Concrete, the east street (53, 420), looking south | 57.7 | 26.7 | 100% | 363 | good, no errors |
| Dec 31, 2026 | 628049c | Strong chip, Medium graphics, sharpness held at 100%, one version after the other on a warm laptop, average of four starts. Compare only with rows that say the same. What is live | WebGPU | Concrete, the west street (-560, 43), looking east | 58.9 | 28.2 | 100% | 538 | good, no errors |
| Dec 31, 2026 | 628049c | Strong chip, Medium graphics, sharpness held at 100%, one version after the other on a warm laptop, average of four starts. Compare only with rows that say the same. What is live | WebGPU | Concrete, the line of cars (-332, 239), looking west | 64.8 | 28.7 | 100% | 341 | good, no errors |
| Dec 31, 2026 | 628049c | Strong chip, Medium graphics, sharpness held at 100%, one version after the other on a warm laptop, average of four starts. Compare only with rows that say the same. What is live | WebGPU | Concrete, the hill | 62.1 | 28.4 | 100% | 435 | good, no errors |
| Dec 31, 2026 | c518518 | Strong chip, Medium graphics, sharpness held at 100%, one version after the other on a warm laptop, average of four starts. Compare only with rows that say the same. Today's branch | WebGPU | Concrete, Main Street, looking east | 55.4 | 27.9 | 100% | 471 | good, no errors |
| Dec 31, 2026 | c518518 | Strong chip, Medium graphics, sharpness held at 100%, one version after the other on a warm laptop, average of four starts. Compare only with rows that say the same. Today's branch | WebGPU | Concrete, Main Street at the pharmacy, looking west | 47.0 | 19.2 | 100% | 411 | good, no errors |
| Dec 31, 2026 | c518518 | Strong chip, Medium graphics, sharpness held at 100%, one version after the other on a warm laptop, average of four starts. Compare only with rows that say the same. Today's branch | WebGPU | Concrete, the street of the first houses (-61, 318), looking south | 34.0 | 11.4 | 100% | 518 | good, no errors |
| Dec 31, 2026 | c518518 | Strong chip, Medium graphics, sharpness held at 100%, one version after the other on a warm laptop, average of four starts. Compare only with rows that say the same. Today's branch | WebGPU | Concrete, the east street (53, 420), looking south | 55.6 | 25.6 | 100% | 372 | good, no errors |
| Dec 31, 2026 | c518518 | Strong chip, Medium graphics, sharpness held at 100%, one version after the other on a warm laptop, average of four starts. Compare only with rows that say the same. Today's branch | WebGPU | Concrete, the west street (-560, 43), looking east | 56.0 | 27.8 | 100% | 551 | good, no errors |
| Dec 31, 2026 | c518518 | Strong chip, Medium graphics, sharpness held at 100%, one version after the other on a warm laptop, average of four starts. Compare only with rows that say the same. Today's branch | WebGPU | Concrete, the line of cars (-332, 239), looking west | 62.4 | 28.8 | 100% | 362 | good, no errors |
| Dec 31, 2026 | c518518 | Strong chip, Medium graphics, sharpness held at 100%, one version after the other on a warm laptop, average of four starts. Compare only with rows that say the same. Today's branch | WebGPU | Concrete, the hill | 59.7 | 28.3 | 100% | 447 | good, no errors |
| Dec 31, 2026 | c518518 | Strong chip, Medium graphics, sharpness held at 100%, average of three starts in turns. Today's branch, with the first step of the bigger map | WebGPU | Concrete, average of the seven spots above | 53.3 | 24.4 | 100% | 450 | good, no errors |
| Dec 31, 2026 | c518518 | Strong chip, Medium graphics, sharpness held at 100%, average of three starts in turns. Today's branch with only that step taken out: the step costs nothing | WebGPU | Concrete, average of the seven spots above | 51.4 | 23.8 | 100% | 452 | good, no errors |
| Dec 31, 2026 | 25b9b7f | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. Before the helper for the daylight in the houses | WebGPU | Concrete, the street of the first houses (-61, 318), looking south | 34.1 | 10.4 | 100% | 520 | good, no errors |
| Dec 31, 2026 | the commit of this row | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. With the helper. The third start was oddly fast at both spots (60 and 64), so count this as about 43 and 50 | WebGPU | Concrete, the street of the first houses (-61, 318), looking south | 48.8 | 16.7 | 100% | 521 | good, no errors |
| Dec 31, 2026 | 25b9b7f | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. Before the helper for the daylight in the houses | WebGPU | Concrete, Main Street at the pharmacy, looking west | 48.7 | 16.8 | 100% | 418 | good, no errors |
| Dec 31, 2026 | the commit of this row | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. With the helper. The third start was oddly fast at both spots (60 and 64), so count this as about 43 and 50 | WebGPU | Concrete, Main Street at the pharmacy, looking west | 54.4 | 25.0 | 100% | 418 | good, no errors |
| Dec 31, 2026 | d998f14 | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. Without the real places | WebGPU | Concrete, the church on the hill from the street (-491, 46), looking north | 76.2 | 32.6 | 100% | 337 | good, no errors |
| Dec 31, 2026 | wip/real-1 | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. With the church on the hill | WebGPU | Concrete, the church on the hill from the street (-491, 46), looking north | 72.3 | 31.7 | 100% | 342 | good, no errors |
| Dec 31, 2026 | d998f14 | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. Without the real places | WebGPU | Concrete, the hill | 64.9 | 29.4 | 100% | 447 | good, no errors |
| Dec 31, 2026 | wip/real-1 | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. With the church on the hill | WebGPU | Concrete, the hill | 64.5 | 28.8 | 100% | 446 | good, no errors |
| Dec 31, 2026 | c3e7546 | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. Bigger map, the silos as they were | WebGPU | Concrete, the silos from the highway (-857, 456), looking north | 80.2 | 56.0 | 100% | 239 | good, no errors |
| Dec 31, 2026 | 313b77f | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. Bigger map, the silos finished | WebGPU | Concrete, the silos from the highway (-857, 456), looking north | 77.3 | 58.5 | 100% | 240 | good, no errors |
| Dec 31, 2026 | c3e7546 | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. Bigger map, the silos as they were | WebGPU | Concrete, the silos from the town's side (-868, 384), looking south | 77.2 | 57.9 | 100% | 247 | good, no errors |
| Dec 31, 2026 | 313b77f | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. Bigger map, the silos finished | WebGPU | Concrete, the silos from the town's side (-868, 384), looking south | 74.7 | 56.5 | 100% | 248 | good, no errors |
| Dec 31, 2026 | c3e7546 | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. Bigger map, the silos as they were | WebGPU | Concrete, Main Street (-130, 148), looking east | 59.8 | 28.6 | 100% | 460 | good, no errors |
| Dec 31, 2026 | 313b77f | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. Bigger map, the silos finished | WebGPU | Concrete, Main Street (-130, 148), looking east | 57.7 | 28.0 | 100% | 459 | good, no errors |
| Jan 1, 2027 | 313b77f | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. Bigger map, the fire hall as it was | WebGPU | Concrete, the fire hall from the street (-830, 200), looking south | 61.8 | 28.6 | 100% | 425 | good, no errors |
| Jan 1, 2027 | d9d7b52 | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. Bigger map, the fire hall like the real one | WebGPU | Concrete, the fire hall from the street (-830, 200), looking south | 62.3 | 28.9 | 100% | 415 | good, no errors |
| Jan 1, 2027 | 313b77f | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. Bigger map, the fire hall as it was | WebGPU | Concrete, the fire hall from the east (-806, 204) | 64.9 | 31.2 | 100% | 362 | good, no errors |
| Jan 1, 2027 | d9d7b52 | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. Bigger map, the fire hall like the real one | WebGPU | Concrete, the fire hall from the east (-806, 204) | 64.1 | 29.1 | 100% | 357 | good, no errors |
| Jan 1, 2027 | 313b77f | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. Bigger map, the fire hall as it was | WebGPU | Concrete, Main Street (-130, 148), looking east | 60.3 | 28.7 | 100% | 459 | good, no errors |
| Jan 1, 2027 | d9d7b52 | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts. Bigger map, the fire hall like the real one | WebGPU | Concrete, Main Street (-130, 148), looking east | 59.5 | 28.6 | 100% | 461 | good, no errors |
| Jan 1, 2027 | 628049c | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts, nobody at the computer. What is live | WebGPU | Concrete, Main Street (-130, 148), looking east | 74.1 | 31.0 | 100% | 459 | good, no errors |
| Jan 1, 2027 | 3cc18e0 | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts, nobody at the computer. The day branch: the bigger map and the real places | WebGPU | Concrete, Main Street (-130, 148), looking east | 70.2 | 28.1 | 100% | 460 | good, no errors |
| Jan 1, 2027 | 628049c | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts, nobody at the computer. What is live | WebGPU | Concrete, Main Street at the pharmacy, looking west | 71.6 | 26.8 | 100% | 405 | good, no errors |
| Jan 1, 2027 | 3cc18e0 | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts, nobody at the computer. The day branch: the bigger map and the real places | WebGPU | Concrete, Main Street at the pharmacy, looking west | 61.5 | 26.8 | 100% | 460 | good, no errors |
| Jan 1, 2027 | 628049c | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts, nobody at the computer. What is live | WebGPU | Concrete, the street of the first houses (-61, 318), looking south | 56.3 | 15.9 | 100% | 502 | good, no errors |
| Jan 1, 2027 | 3cc18e0 | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts, nobody at the computer. The day branch: the bigger map and the real places | WebGPU | Concrete, the street of the first houses (-61, 318), looking south | 62.8 | 22.5 | 100% | 537 | good, no errors |
| Jan 1, 2027 | 628049c | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts, nobody at the computer. What is live | WebGPU | Concrete, the east street (53, 420), looking south | 75.0 | 31.1 | 100% | 363 | good, no errors |
| Jan 1, 2027 | 3cc18e0 | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts, nobody at the computer. The day branch: the bigger map and the real places | WebGPU | Concrete, the east street (53, 420), looking south | 74.4 | 35.2 | 100% | 382 | good, no errors |
| Jan 1, 2027 | 628049c | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts, nobody at the computer. What is live | WebGPU | Concrete, the west street (-560, 43), looking east | 73.0 | 31.9 | 100% | 543 | good, no errors |
| Jan 1, 2027 | 3cc18e0 | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts, nobody at the computer. The day branch: the bigger map and the real places | WebGPU | Concrete, the west street (-560, 43), looking east | 70.3 | 30.6 | 100% | 546 | good, no errors |
| Jan 1, 2027 | 628049c | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts, nobody at the computer. What is live | WebGPU | Concrete, the line of cars (-332, 239), looking west | 83.7 | 53.0 | 100% | 339 | good, no errors |
| Jan 1, 2027 | 3cc18e0 | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts, nobody at the computer. The day branch: the bigger map and the real places | WebGPU | Concrete, the line of cars (-332, 239), looking west | 72.4 | 30.2 | 100% | 412 | good, no errors |
| Jan 1, 2027 | 628049c | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts, nobody at the computer. What is live | WebGPU | Concrete, the hill | 79.2 | 45.3 | 100% | 434 | good, no errors |
| Jan 1, 2027 | 3cc18e0 | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts, nobody at the computer. The day branch: the bigger map and the real places | WebGPU | Concrete, the hill | 72.1 | 33.1 | 100% | 485 | good, no errors |
| Jan 1, 2027 | 628049c | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts, nobody at the computer. What is live | WebGPU | Concrete, average of the seven spots above | 73.3 | 33.6 | 100% | 435 | good, no errors |
| Jan 1, 2027 | 3cc18e0 | Strong chip, Medium graphics, sharpness held at 100%, old and new in turns, average of three starts, nobody at the computer. The day branch: the bigger map and the real places | WebGPU | Concrete, average of the seven spots above | 69.1 | 29.5 | 100% | 469 | good, no errors |
