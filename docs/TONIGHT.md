# Tonight: Everything Chris Said, and Who Does What

*Belongs to Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

**Written:** Dec 30, 2026, 11:45 PM, by the chat, from what Chris said out loud between 10 PM and 11:30 PM. It is for whoever goes on with the work. Where an older file says something else, this one is newer.

## What the game is about now

**The survivor's day, again and again.** Chris: "the player surviving day after day within the walls of confinement of what he can find." Hunt and gather, find water, boil it, eat, sleep, and go out again. Everything has to serve that loop.

- **You take over what you find.** Camps outside, houses, warehouses: "I want the player to be able to take over anything."
- **Then comes the crafting table.** Not from the start: you get there once you have gone out and collected the parts it takes.
- **The build menu gets locked for now.** "I don't even really want that in the gameplay loop." Nothing of it is deleted, old saves keep what was built, and it comes back later.
- **No depth in hunting or fishing yet.** Deer, boar, rabbits and bears are there to live off, and that is enough for now.

## His names for the big pieces

Cooking DLC, Hunting DLC, Fishing DLC, and so on. Only names for a big piece of work. Nothing is sold, everything is part of the free game. The first part of the Cooking DLC is meant to get it from about 5% to about 25%.

## Who does what

**One piece belongs to one of us. Leave the files of the other alone until it is on `main`.**

| Piece | Who | Branch | Files it is in |
|---|---|---|---|
| The page at `/roadmap` | chat, done | `main` | `game/roadmap/`, `game/src/roadmap/` |
| Cooking DLC, first part | chat | `wip/patties` | `game/src/camp/`, `menu/cooking.ts`, `hud/things.ts`, `loot/loot.ts` (new things only), `player/deeds.ts`, `use.ts`, `anchors.ts`, `meal.ts`, `build/furnish*.ts`, parts of `main.ts` |
| The two tables, making things at them, and the lock on the build menu | chat, after cooking | `wip/patties` | `camp/craft.ts`, `menu/pages.ts`, parts of `main.ts` |
| The gun points where you look, grips and moves for knives and the hatchet | chat | `wip/hip-aim` | `game/src/gun/`, parts of `main.ts` and `style.css` |
| The dead fall like people | chat | `wip/human-falls` | `game/src/body/ragdoll.ts` |
| Everything in `game/src/net/` and `relay/` | laptop | `main` | |

**For the laptop, in this order:**

1. **Whoever sits in a parked car is drawn standing next to it** on the other player's screen. Chris saw it at 10:29 PM.
2. **Playing together with the new cooking,** once it is on `main`: what lies on a fire, what is in a pot and what is on a table has to be the same for both.
3. **The numbers for helping each other up** (45 seconds on the ground, 4 to lift, 1.8 m) came from Zombie Siege. Chris dropped that game in the middle: "I don't even know if those numbers are true or not." So they are only a start. Play with them and ask him how it feels.
4. After that ask Chris. He has a lot of notes.

## The page at /roadmap

Open to everybody, no password. It shows every phase with its percentage, what is being worked on right now, what comes next, and the day each part was last worked on.

- The list is one file: [roadmap.json](../game/src/roadmap/roadmap.json). A test checks it.
- **Whoever finishes or starts a piece changes that file in the same push:** the state (`done`, `now`, `next`, `later`, `parked`), the day, the percentage, and `updated` at the top.
- No story in it. The page and this repo are public.

## Cooking: what he decided tonight

The whole plan is in [COOKING.md](COOKING.md). New since then:

- **Almost hands-on.** You lay a patty on the grate yourself and take it off yourself. The work comes before that: cut, grind, crush, mix. All you carry goes through in one go, so it never gets tedious.
- **Not in the middle of the fire.** Four places round the sides, "like a stove almost". Four patties fit, or pans and pots next to each other. On a stove one or two in a pan.
- **Soups did not look like soup:** "like there's a bowl inside of a pot". The soup now goes up to the wall of the pot.
- **More soups and stews,** and more small things. He wants to keep adding.
- **A pot that is always there.** A pot of chili can stand at your camp the whole time, and you take a bowl when you are hungry. The same pot as now. It never burns.
- **The smell of cooking draws nobody:** no animals and none of the dead.
- **Cutting an animal up should be a thing of its own.** Different pieces from each animal. Next after this part.
- **Any flat surface will do** to cut something up on, with a knife.

## Tables

- **The plain wood table** is the one to cut up an animal on. It is in the game's files: `props/table_rustic.glb`. Clean it up so it fits the rest.
- **The one with the drawers on its side** becomes the crafting table: one of the workbenches in `game/public/assets/props/`. Both came over from Least Concern.
- **Part of what you make in your hands moves to that table.** What you need to stay alive stays in your hands: the campfire, the bedroll, bandages.
- **A weapons bench** in a gun store, later: you put a weapon together there, the way you would at a crafting table.

## Hands and guns

- The gun is always where the dot is. "The user is in control of where the hands are at." A click fires at once.
- Nothing in sight: one hand, held loosely. Something in sight within 30 m: the second hand comes to it.
- While you run, the hands do not have to be in view, and the other hand does not have to be there all the time.
- Holding the knife and the hatchet looks awkward. Better grips, and different moves with the knife.

## Half done and waiting for a word from Chris

Built earlier tonight, then stopped by other things. They are not on `main`.

- Menu keys: Escape as a back button, Tab for the pack, M for the map, and full screen that comes back
- Fewer empty drawers on Hard
- The truck on the lift, and the square pickup
- The glove box can only be searched once you sit in the car
