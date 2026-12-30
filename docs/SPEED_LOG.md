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

| Date | Commit | What changed | Drawn with | Stop | Average fps | Slowest 1% | Sharpness | Drawings a frame | Picture and console |
|---|---|---|---|---|---|---|---|---|---|
