# Found on Dec 31, 2026

The first day played from the start as a new player: once alone (until the second morning), once with two windows on one computer. Nothing here was fixed while playing. Worst first, and the numbers stay as they were. A line goes to "Fixed" when it is fixed **and** looked at in the game.

## For everybody

| # | What | Picture |
|---|---|---|
| 2 | **A deer you carry floats through you.** Your friend sees it lying sideways in the air, through your chest, and no hand holds it. | [deer-floats](pictures/2026-12-31/found/deer-floats.jpg) |

## Found while fixing

- The first time the glass of the fire axe breaks, the game stands still for almost a second. The splinters are drawn there for the first time; they belong with what is drawn once while loading (`world/memorialView.ts`, like `grillsDrawn.warm` in `main.ts`).
- While you hit with the gun, G does nothing. Press it after the hit. It was like that before.
- While you nail a board, your left hand holds nothing: the board is only there once it is up.
- Your friend sees you **sit** on the bed while you wait for the night, not lie in it.
- Right next to a tree the line says "G to gather branches", even while you look at your fire.

## What works well

- The tasks move on by themselves: supplies, fire, water, hammer, bed.
- "Campfire: 2 of 6 branches", then "Enough for a campfire: K". You always know how far you are.
- Wes warns you ("One on your right"), finds things and kills what comes into the house.
- "Something is outside" wakes you in a house that is not shut. You die, wake up, and your bag lies right there.
- Two players: walking, crouching, crawling, chopping a tree and sitting on a bed all look right to your friend.

## Fixed

- **3.** A kitchen knife skins a rabbit at a fire and butchers a deer. It takes a little longer than a real one.
- **4.** "Done: …" is at the top left now, under the task.
- **8.** One thing on the first line, a second, smaller one under it, and never a third. It stops before the round map.
- **9.** The bed says what to do: shut the door, or how many windows to board up.
- **16.** In a narrow window the slots go to the left corner, the bars above them, and the ammo stays free.
- **17.** It says "DARK IN".
- **12.** You start with your face to the town, and the task says how far the first house is and which way.
- **1.** Two players go to bed together: the first one lies down and waits, and when both lie, the night passes for both.
- **10.** What grows where the fire goes, goes.
- **18.** While you cook at a fire, your friend sees you crouched over it. At a table it should be the same, that was not looked at.
- **5.** The words have a soft dark edge, and the flashlight is turned down for a wall in your face, so the paint keeps its color.
- **6.** The campfire finds the nearest level ground around you by itself, and only says no when there is none.
- **11.** "The dead got you. You wake up …": it says what it was.
- The tripod stands around the fire, and the pot hangs on its hook. A short red mark shows where a hit came from.
- **13.** The curtains hang a little further into the room, behind the boards, and the hammer is held further from your eye.

## Fixed in the code, not looked at in the game yet

- **7.** Only boxes that look empty are left on those shelves.
- **14.** The line for the fire is only there while you look at it and do not aim.
- **15.** It is called "Broken target pistol" now, and finding one is no longer celebrated as a new gun.
- From the small table: how wide you see, "I am stuck" in the pause menu, sorting your own pack, the glovebox only from the seat, and taking everything out of it.
