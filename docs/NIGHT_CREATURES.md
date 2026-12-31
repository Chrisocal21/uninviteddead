# Night Creatures

*Belongs to Part 4 of the plan, task 6.9. The map of all parts is in [MASTER.md](../MASTER.md).*

**What Chris wants (Dec 30, 2026, 2:29 to 2:31 PM):** something like the creature in Least Concern that comes out at night and stares at you, but not the same thing. Maybe a special kind of the dead. It does not always bother you. It comes when you are out in the wild at night, hunting for example, and never around the towns. Also dead wolves, and different ones in different parts of the map.

**Status: a note for later, nothing built.** Lines marked *(Chris)* are his. Everything else is a suggestion by Claude, for him to change.

## What the one in Least Concern did

It came with the free game that Least Concern is built on, and it is switched off there. We take the feeling, not its name, look, story or code.

- It came at night only, and stalked before it did anything: a ring around you, 15 to 24 m out, at the edge of what you see.
- **Looked at, it froze.** Stared at for about two seconds, it dissolved and turned up somewhere you were not looking.
- It never came near a fire. After a while in the dark it did come at you.

**What made it good is the looking.** You are not afraid of what it does, but of taking your eyes off it.

## Ours: the one that stands still

One of the dead who has been out in the woods for all 18 years. Tall and thin, gray like old wood, moss and lichen on its shoulders. **From far off it is one more dead tree.** Our woods are full of those, so you will look twice at every one of them. That is the whole idea.

| | The one in Least Concern | Ours |
|---|---|---|
| Looks like | A pale figure | A dead tree, until it is nearer than the last time you looked |
| Looked at | Freezes, then dissolves | Stands still, and stays. It never vanishes before your eyes |
| Looked away | Circles | Comes a few steps closer, without a sound |
| What it is | A thing from a story | One of the dead. A bullet works |

**When it comes**
- *(Chris)* Only at night and only in the wild, far from any town. Never at your home, never on a road through town.
- *(Chris)* Not always. About one night in three that you are out there, never two in a row, and never in the first four days.
- *(Chris)* It is drawn by what you do out there: a shot, skinning a deer, carrying the meat, chopping wood.

**How it goes**
1. **The woods go quiet.** The crickets stop. Your companion stops talking in the middle of a sentence. No music, no message.
2. **It stands there,** 40 m off, between the trees. The flashlight finds it, or it does not.
3. **Every time you look away it is nearer.** With two of you, one can watch while the other works. That is what a companion is for.
4. **You can always end it:** walk out to the road, light a fire, sit in the truck with the lights on, or shoot it. It takes a lot of rounds, and every shot brings others.
5. **If it gets to you,** it takes the meat first. Drop the deer and it lets you go. Keep it, and it hits hard.

**In daylight** you now and then find where it stood: two footprints, deep, facing your camp.

## Dead wolves

*(Chris)* In other parts of the map. This fits the real place: in 2016 and 2017 a wolf was photographed between Marblemount and Rockport, and the state named a pack after a creek there. So **the wolves belong to the woods around Rockport,** our second town.

- Two to four of them, at night. You hear them before you see them.
- **They are faster than you,** the first thing in the game that is. Running does not help. A wall at your back, a fire, a roof or the truck does.
- One goes for you while the others go round. If one falls, the rest pull back for a while.
- They come for a dead animal too. Hang the deer on the truck instead of leaving it.

## Who lives where

| Part of the map | At night |
|---|---|
| Towns and roads | The dead we have, more of them and more awake |
| Woods and hills around Concrete | The one that stands still |
| Woods and river around Rockport (on hold, Chris, Dec 30, 2026) | Dead wolves |
| Farms and fields | Open. *(Chris)* wants different kinds of the dead |

Never two kinds in one place, so each part of the map has its own fear. The bear stays a living bear.

## What it takes

- [ ] The rules as pure functions with tests: how far from any building counts as wild, when it comes, how it moves only while nobody looks. Your companion's eyes count as well
- [ ] **The one that stands still:** one body. Bark, moss and lichen over one of our four, stretched taller, is enough to try the idea. A model of its own only if the idea works
- [ ] **The wolf:** `animals/wolf.glb` walks and runs already. It needs a bite and a fall, and a dead coat. A bite worked out in code first, as with the bear
- [ ] Crickets that stop, a howl from where they are, made in code like the other sounds
- [ ] They count towards the 24 bodies close by, so the speed stays as it is
- [ ] A switch in the settings to leave them out, for whoever wants the woods in peace

**First to build:** the one that stands still, with one of the bodies we have, in one evening. If you catch yourself looking back at a tree, it works.

**When:** after day to day life on the map is as good as Chris wants it. Not tonight.

**Sources:** Washington Department of Fish and Wildlife, [Diobsud Creek pack](https://wdfw.wa.gov/species-habitats/at-risk/species-recovery/gray-wolf/packs/diobsud-creek). KING 5, [gray wolf in Skagit County](https://www.king5.com/article/tech/science/environment/officials-confirm-gray-wolf-in-skagit-county/281-479674534). Least Concern, `game/src/enemies/hollows.ts` in Chris's own repo.
