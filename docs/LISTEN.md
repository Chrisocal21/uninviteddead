# Listen: where a sound comes from

*For the Claude on the laptop, Dec 31, 2026, 3:15 PM. Chris is at his computer with headphones and wants to hear this now, so it goes before the next building. It takes only a start and a link, then go on with what you were doing.*

**Jan 1, 2027: there is a newer one** (`118fcf6` on `wip/sound`), after what Chris said about the first: nature no longer a dome, the pistol quieter and without an echo outdoors, the hum cut out. He listens for:

1. **By day at the edge of the trees.** Stand still and turn. Do the birds stay where they are?
2. **The pistol outdoors, then inside a house.** Outdoors short, with something soft from the hills a moment later. Is it still too loud?
3. **Ten minutes outside.** Is the hum gone?

## What you do

1. Fetch `wip/sound` (`996bb94`) into its own folder beside the others (`git worktree add`). Your lanes stay as they are, nothing gets merged, nothing goes live.
2. Start the dev copy from there on a port nobody uses, 5190 if it is free. Another port means another save, so his real game is not touched.
3. Open it once yourself: the title comes up, no error in the console. If a test game of yours is running, stop that one first, so that the sound does not stutter.
4. Give Chris **the link as a line of its own**, and the four things below, one at a time. Wait after each one until he has said something.
5. If it helps, put him there with `window.ud` from the console: by day, on Main Street, one of the dead about 15 m behind him.

## What Chris listens for

1. **Main Street, near one of the dead.** Stand still, close your eyes, turn slowly. Can you point at it?
2. **A house, with one of them outside.** Shut the door, then open it again. Shut, it should sound duller and a little quieter.
3. **The fire station.** Shoot once in the small office and once where the engine stands. The big room should answer longer.
4. **Behind you.** This is the weak one: a groan straight in front and one straight behind sound nearly the same, because groans are low. Does it bother you?

## What you write down

His words, into the day log, and what you changed because of them. Only he decides how it sounds. The rules with all the numbers are in `game/src/sound/rules.ts`.

Not tried by anybody so far: two real players, the river, a tree that falls, other browsers.
