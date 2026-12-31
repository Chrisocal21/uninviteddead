# Try Things Out, Inside The Game

*Belongs to Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

**What Chris wants (Dec 31, 2026, 7:49 AM):** a place in the mod menu where he hears and sees the choices himself, in the game. "So that way it's not like a guessing game. You're not throwing one thing in the game and then I'm saying no." And: "You're just unloading all of one thing and I'm picking and choosing within the game." Sounds first, with an area of their own. Later rain, reflections and everything else that makes it feel real.

**Status: the first part is built, on the branch `wip/try-out`, not live.** The page, the outside sounds, rain, rain sounds and wet streets. What is not marked as his is a suggestion by Claude.

## How it works

The mod menu gets two parts: **Cheats**, which is all that is there today, and **Try things out**.

1. You open a group, for example "Outside sounds". It has a few rows: wind, birds, river, crickets.
2. Each row has **Now**, which is what the game does today, then up to four choices, A to D, and **Off**. Each has a name and a few plain words. A press plays it.
3. **Pin a row and close the menu.** Then two keys go to the next and the last choice while you walk around, and its name shows small at the edge. A sound in a menu and a sound in the woods at dusk are two different things.
4. How loud, with a slider. All choices start equally loud, because the louder one always seems better.
5. **Use this one**, or **None of these** with a line why.
6. **Copy my picks.** One short text for the chat. The picks go into the game, the others are deleted from the repo.

## The rules

- One group at a time, complete, so nobody goes back and forth. Not more than four choices in a row: Claude throws out the bad ones first.
- Only what we may really use. License checked before it is in the list ([RULES.md](RULES.md)).
- **Players never see it and never load it.** Only while working on the game, or with `?test` in the address. A file is loaded when you press it. The rest of the mod menu is open to everybody today, this part is not.
- What you try is remembered in your browser. It is not in your save, and with two players only you hear or see it.
- A new thing in the game that is a matter of taste comes in through here from now on. A bug does not: that is just fixed.

## The groups, in this order

| | Group | What there is today |
|---|---|---|
| 1 | **Outside:** birds, crickets, owl, wind, woods, river, lake | Birds, crickets and the owl play. Real recordings of the woods, the wind, the river and the lake are in the game's folder already, and **nobody hears them**: on Dec 28 it was kept to a few on purpose |
| 2 | **Rain you hear:** outside, under a roof, on a window, thunder far off | Nothing |
| 3 | **Rain you see:** how thick, how long the drops are, splashes, wet and shiny streets | Nothing. The free parts are in [WEATHER.md](WEATHER.md) |
| 4 | **Steps:** grass, gravel, road, wood, wet ground | Made in code |
| 5 | **Doors, drawers, wood and metal** | Made in code, except for planting, picking and watering |
| 6 | **Light and reflections:** glass, puddles, the lake, how strong the colors are | Only the lake mirrors. The glass takes its look from the sky |
| 7 | **Guns, then the dead** | Made in code |

No car and no truck sounds. Chris said so on Dec 30, and it stays.

## What it takes

- [ ] A list of the rows and their choices, as pure data with tests: no row without **Now** and **Off**, no choice without its license
- [ ] The page, by mouse and by controller, and the two keys
- [ ] Each sound in the game asks this list which one to play
- [ ] Group 1 filled. Four of its recordings are there already
