# Is there enough stuff in Concrete?

Written Dec 29, 2026, by Claude Duet, on the branch `claude/supply-balance`. No game numbers were changed.

The numbers come from `game/tests/balance.test.ts`. It builds the town the way `main.ts` does and searches every place once, 300 times over, with the real loot rules. Run it again after any loot change:

```
cd game
BALANCE=1 npx vitest run tests/balance.test.ts --disableConsoleIntercept
```

## The answer

- **Building parts: more than plenty.** Since Dec 30, 2026 nearly everything comes apart. All of Concrete gives about 2,480 planks, 2,750 nails, 2,140 scrap metal, 740 cloth and 690 spare parts. The goals and one small house need 52 planks, 93 nails and 8 scrap metal.
- **Food: about 10 days of it on Normal.** After that it has to come from the dead, the garden, berries, fishing and hunting.
- **Water: about 5 days of it on Normal.** After that it is the river and a fire.
- **Medicine: about 27 things, almost 1,000 health, on Normal.**
- **Ammunition: not enough for every horde.** At about 2 rounds a kill, it covers somewhere between two fifths and four fifths of the dead in the first 10 hordes. The rest is melee and the house.

## What there is to search

386 places, each searched once:

| Place | How many |
|---|---|
| Glovebox | 102 |
| Trunk | 75 |
| Dresser | 51 |
| Medicine cabinet or shelf | 30 |
| Truck bed | 27 |
| Kitchen cupboard | 25 |
| Desk or bookshelf drawers | 23 |
| Fridge | 23 |
| Shop or diner shelf | 12 |
| Tools | 10 |
| Camp chest | 6 |
| Counter | 2 |

These are in the 7 buildings you can go into, the 21 houses made of building pieces (27 storeys), every car, and the 6 camps.

Two things are always there: the hammer and 12 nails in the house by the old bridge, and the hatchet and stone knife in the first camp chest.

## What comes apart

Counted again Dec 30, 2026, after nearly everything in the rooms and streets started to come apart (`game/src/build/strip.ts`). About 2,010 goes, once each. A car counts as three.

| With | How many | Planks | Nails | Scrap metal | Cloth | Spare parts |
|---|---|---|---|---|---|---|
| A hammer | 978 | 2,327 | 2,627 | 126 | 155 | 26 |
| A wrench | 666 | 10 | 0 | 1,869 | 283 | 571 |
| A screwdriver | 30 | 27 | 0 | 34 | 0 | 58 |
| A knife | 62 | 99 | 118 | 0 | 154 | 0 |
| Bare hands | 274 | 21 | 0 | 113 | 145 | 36 |
| **All** | **2,010** | **2,484** | **2,745** | **2,142** | **737** | **691** |

The 470 stretches of fence are 940 of the planks. A log also cuts into 2 planks, and trees do not run out. The other tables on this page are from Dec 29, before the 16 shops of Main Street opened: there are 474 places to search now.

## What the searched places give

Each cell is the average, then a bad run (one run in ten is worse), with nothing yet found.

| | Easy | Normal | Hard |
|---|---|---|---|
| Planks | 5 / 3 | 4 / 2 | 3 / 1 |
| Nails (the 12 by the old bridge included) | 60 / 36 | 48 / 27 | 37 / 18 |
| Food points | 874 / 717 | 642 / 501 | 453 / 336 |
| Water points | 695 / 520 | 493 / 340 | 367 / 220 |
| Medicine (things) | 37 / 30 | 27 / 22 | 19 / 14 |
| Health they give back | 1,322 / 1,040 | 971 / 745 | 674 / 450 |
| Pistol rounds | 86 / 61 | 63 / 43 | 44 / 27 |
| Shotgun shells | 48 / 35 | 34 / 24 | 24 / 15 |
| Hammers | 3 / 1 | 2.5 / 1 | 2 / 1 |
| Hatchets | 3 / 2 | 2.7 / 1 | 2 / 1 |

Food and water points are out of 100: a can of beans is 35 food, a bottle of water 50 water.

**When you are out of rounds,** the game makes rounds and shells up to 3.5 times as likely. If you were out the whole time, the same places would give:

| | Easy | Normal | Hard |
|---|---|---|---|
| Pistol rounds | 183 / 154 | 134 / 102 | 96 / 73 |
| Shotgun shells | 100 / 82 | 75 / 57 | 52 / 38 |

## What the dead have on them

Per 100 of the dead, on average. They keep coming, so this has no end.

| | Easy | Normal | Hard |
|---|---|---|---|
| Food points | 909 | 850 | 592 |
| Water points | 1,265 | 1,183 | 824 |
| Medicine (things) | 19 | 18 | 13 |
| Pistol rounds | 18 (38 when out) | 13 (28 when out) | 9 (19 when out) |
| Shotgun shells | 10 (20 when out) | 7 (15 when out) | 5 (10 when out) |
| Nails | 84 | 82 | 57 |

Since Dec 30, 2026 (Chris) every one of them has cloth and one useful thing that fits who they were (`ON_THEM` in `loot.ts`), with the old gamble on top. On Hard about 3 in 10 have only the cloth. On Normal, eight or nine of them feed you and give you enough to drink for a day.

## What it takes

**The goals that use planks and nails:**

| Goal | Planks | Nails |
|---|---|---|
| Shut up a house (4 boards) | 4 | 8 |
| Make a storage box | 4 | 8 |
| Make a fishing rod | 0 | 1 |
| Build something (one wall, the cheapest) | 2 | 3 |
| **All** | **10** | **20** |

"Make a house yours" costs nothing if its doors still shut. A new door is 2 planks and 4 nails. Boards get weak outside: from day 7 on, 1 plank and 3 nails make all the boards of one door or window good again. A whole house after two weeks is about 8 planks and 24 nails, a third of what it took.

**One small house:** the 2 by 2 cabin in `build/house.ts`, one storey. 4 foundations, 4 floors over it, 1 wall, 5 windows, 2 doors and 4 roof pieces: **46 planks and 73 nails.**

**Goals and one small house together: 56 planks and 93 nails.**

**Food and water:** a day is 16 hours awake and 8 asleep, and sleep needs less. That is 64 food points and 96 water points a day. Getting through 10 hordes takes 50 days: 3,200 food points and 4,800 water points.

**Ammunition:** the first 10 hordes bring 320 of the dead (14, then 4 more each time). A pistol round does 25 against 100 health, four times that to the head: 1 round for a head shot, 4 for body shots. One shell usually does it close up.

## Compared

On Normal:

| | Found | Needed | Enough? |
|---|---|---|---|
| Planks | 1,147 (1,143 from wood, 4 from searching) | 56 | Yes, 20 times over |
| Nails | 1,218 (1,170 from wood, 48 from searching) | 93 | Yes, 13 times over |
| Nails without a hammer | 48 (27 on a bad run) | 93 | No, but the hammer is always there |
| Food | 642 points from searching | 64 a day | About 10 days, 8 on a bad run |
| Water | 493 points from searching | 96 a day | About 5 days, 3.5 on a bad run |
| Medicine | 27 things, 971 health | No goal needs it | Fine for now |
| Rounds | 63 to 134, plus 56 to 119 from the 320 horde dead | 320 to 1,280 for the horde dead alone | No |
| Shells | 34 to 75, plus 30 to 66 from the horde dead | Mixed in with the rounds | No |

On Hard, food is about 7 days and water about 4. On Easy, food is about 14 days and water about 7.

## Things Chris might want to look at

These are notes, not changes. Nothing was changed.

1. **Wood is far too easy,** and since Dec 30 so are scrap metal, cloth and spare parts. One stretch of fence pays for a small house. If building should feel earned, fences could give less, or only some of them could come apart.
2. **Nails are not the limit either,** for the same reason. Without the wood, searching alone would not even pay for one small house (48 nails against 73).
3. **Water runs out first,** after about 5 days. That fits "Make water safe" being one of the first goals, if that is the plan.
4. **Ammunition runs short,** even with the help when you are out. **Settled by Chris on Jan 1, 2027: that is how it should be.** You find some around town and that is basically it, the trader has one or two magazines, and here you fight with what you hold in your hand ([WEAPONS.md](WEAPONS.md), "Ammo").
5. **Planks from searching are almost nothing** (about 4 in the whole town). Only toolboxes, trunks and truck beds have them.

## What this does not count

- Rockport. Only Concrete.
- What grows, what you hunt, fish or pick, and river water. All of it is endless.
- The dead who are about every night outside the hordes. How many you kill depends on how you play.
- Things your companion brings back.
- Boards you pull off windows and doors you boarded yourself.

## The first two days (Dec 31, 2026)

Since the shelves are as bare as they look, somebody new still finds enough. The test `panic.test.ts` lets 400 of them open three places an hour, the nearest first, and eat only what lies in those: no river, no berries, no deer, nothing from the dead. In the middle game food never drops under 54 of 100, in one of ten it drops to 24, and in 4 of 100 it runs out once. Before today that was 54, 26 and 2 of 100. There are 585 places to search now.
