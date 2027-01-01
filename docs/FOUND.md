# Found on Dec 31, 2026

The first day played from the start as a new player: once alone (until the second morning), once with two windows on one computer. Nothing here was fixed while playing. Worst first, and the numbers stay as they were. A line goes to "Fixed" when it is fixed **and** looked at in the game.

## For everybody

| # | What | Picture |
|---|---|---|
| 2 | **A deer you carry floats through you.** Your friend sees it lying sideways in the air, through your chest, and no hand holds it. | [deer-floats](pictures/2026-12-31/found/deer-floats.jpg) |

## Chris's own round in the sound copy (Dec 31, 2026, evening)

His words, shortened. **Find the cause of each one first, then fix it.** They come after the fire hall, the slow street, the church and the silos. Nothing goes on `main`.

| # | What |
|---|---|
| 19 | ~~Searching the pet food in the store emptied the whole aisle. One search only empties the spot you look at~~ **Done Jan 1, 2027, looked at in the game.** One search empties only the stretch in front of you. **Was:** a whole row of shelves counted as one thing |
| 20 | ~~You can see through cars. Every car gets a floor, door panels and dirty glass. Only one with a broken window or an open door gets a real interior~~ **Done Jan 1, 2027, looked at in the game.** Dirty glass, a closed inside, and about one car in four outside has a broken window you can look through. **Was:** the glass let nearly all the light through, and in two models the back seats poked out |
| 21 | ~~The camper shell is a flat box with a window painted on in black~~ **Done Jan 1, 2027, looked at in the game.** A rounded shell with a frame, a lip and real windows. **Was:** a plain box with a black patch |
| 22 | ~~You walk through the stairs of the front stoops~~ **Done Jan 1, 2027, looked at in the game.** You walk up them, and the rails hold you. **Was:** the steps were only drawn. One old house at 421, -564 had its door 10 m up in the air: the door is out and the wall is closed |
| 23 | ~~The white car stands in a trench cut into the hill~~ **Done Jan 1, 2027, looked at in the game.** No car stands on a steep bank any more, and a test watches every one. **Was:** parking places were laid beside the road without asking how steep it is |
| 24 | ~~Nora hits right through you~~ **Done Jan 1, 2027, looked at in the game.** She comes round you first, and holds a blow back when you step into it. **Was:** she only looked at how far off the dead one was, never at who stood between |
| 25 | ~~In God mode the dead ignore you and only go for Nora.~~ Not a mistake: "The dead leave you alone" was switched on (Chris, 9:30 PM) |
| 26 | ~~A hum every few minutes, like a lightsaber,~~ heard outside, away from any generator. **Cut out on Jan 1, 2027, on `wip/sound`. Chris has not said yet whether this was it.** In `birds.ogg`, seconds 21.9 to 23.5, something hums at 148 Hz, 13 dB louder than everything else that low in the recording, and it came round every 45 seconds. The game no longer plays those seconds |
| 27 | ~~The sounds of nature feel like a dome around you. The pistol is too loud and sounds like an indoor range.~~ **Changed on Jan 1, 2027, on `wip/sound`, measured and tested. Only Chris's ears can say it is right.** **Was:** the birds were exactly the same in both ears however you turned, and every shot had the echo of a big room on it, outdoors too. Now birds and crickets sit in five places round you, a wall dulls them, a shot outdoors is over at once with a soft answer from the hills, and the pistol is less than half as loud |
| 28 | ~~The move for picking things up is wrong. It is replaced first, before the other animations~~ **Done Jan 1, 2027, looked at in the game.** The hand goes to the thing itself, takes it, and brings it in. **Was:** it always went to one point in front of your face, and the thing vanished at the press of the key |

~~The fire hall, as its own step after the silos: tan metal walls, a red roof and three big doors, like the real one. With it: its front windows look like shop glass and become real windows, a power line runs through the building, the generator has no propane tank, and the leg of the work light looks like a cable going into the floor.~~ **Done Jan 1, 2027.** No wire came near the hall on the map, old or new, so it is not clear what Chris saw. A test watches over it now.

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
