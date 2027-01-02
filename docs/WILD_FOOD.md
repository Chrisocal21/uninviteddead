# Wild Food

*Belongs to Part 4 of the plan, started from the line "Wild food, and recipes you find" in [PHASE_TRACKER.md](PHASE_TRACKER.md). The map of all parts is in [MASTER.md](../MASTER.md).*

**What Chris wants (Dec 30, 2026):** open world food that grows in the woods and does not keep. Real plants from this area. Dishes made of them, with recipe books in the restaurants that you have to go and find. A berry that makes you sick, and that can be turned against the dead. Being sick means throwing up, losing energy, food and water, and medicine helps. And how fit you are decides how long you can run.

**A game, not a field guide.** Nobody should pick anything outside because it looks like something in here.

## What grows where

The game plays in early summer, so only things that are there at that time.

| Plant | Where in the game | You get | Back after |
|---|---|---|---|
| Red huckleberries | On top of old stumps and mossy logs | 3 | 2 days |
| Oyster mushrooms | In shelves on dead trees that still stand | 2 | 3 days |
| Stinging nettles | In damp ground beside alder and willow | 3 | 2 days |
| Cattail roots | In still, shallow water | 2 | 3 days |
| **Baneberries** | In the shade beside spruces. Rare | 2 | 3 days |

Days are days in the game, 24 minutes each. The same plant always grows in the same place, so a good spot is worth remembering.

**Telling the red ones apart:** huckleberries grow up on dead wood and have small smooth leaves. Baneberries stand on the ground, have leaves with teeth, and a black dot on every berry. The game says so once you have picked them, before you eat any.

## What goes bad

- Raw meat and fish keep a day, dried a week. Berries, mushrooms and nettles keep 2 days, cooked dishes 3, cattail roots and corn 5. Cans never go bad.
- In a fridge with power, or in the fridge of a house within reach of a running generator, they keep four times as long.
- The pack says how long something is still good for. You get a word when it is about to go, and when it is gone.
- Food in an old save starts counting when the save is loaded.

## Too much meat, and jars (Chris, evening of Jan 1, 2027)

Hunting itself and cutting an animal up: [CAMP_AND_CRAFTING.md](CAMP_AND_CRAFTING.md), number 12.

- [ ] **Chris: what becomes of cooked meat you have too much of.** Cooked meat and water make **broth.** With vegetables it is **vegetable broth.** With potatoes and carrots it is **stew.** **Yes:** broth is boiled, so it is safe, and it helps against thirst as well. **Idea:** meat that is past saving is bait for snares and fishing
- [ ] **Chris asked if cooked meat can go on the drying rack.** Yes, it can: the USDA even tells you [to heat the meat first and dry it after](https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/meat-fish/jerky). So leftovers have two ways: the pot or the rack
- [ ] How long it keeps: raw about a day, cooked a day or two, dried about a week

### Jars

- [ ] **Chris:** you put food up in jars. A jar is a jar with its lid on it, for good: fill it, eat it, wash it, fill it again. **No separate lids,** nothing to trade for and nothing to make. How many jars you have found is the limit
- [ ] **Chris:** a **jar crate,** like a milk crate. It fits on shelves like the boxes do, at home and in the camper, and in the bed of the truck. **Idea:** it holds twelve

## Being sick

- From baneberries, and from the things that made you sick before.
- After about 20 minutes on the game's clock you throw up: you bend over, and it costs 16 food, 14 water, 35 energy and a little fitness. It comes again every 1 to 2.6 hours on the game's clock until it is over.
- Painkillers or a first aid kit end it at once.

## Poisoned bait

One raw meat and two baneberries, made by hand. Lay it down outside. The dead kneel down to it as they do to a dead animal, and whoever has eaten for seven seconds stays down. One lump is enough for three of them. Eight can lie about at once.

## How fit you are

- One number from 0 to 100. Everybody starts at 50, and at 50 nothing is different from before.
- **Up:** eat and drink well, and run. **Down:** go hungry or thirsty, or be sick. It moves over days.
- Fit as ever, you run on about half the energy it costs somebody who is worn out, and your breath comes back about twice as fast.
- It is about breath and legs. Never about weight, and nobody's body changes shape.

## Recipe books

| Where | Book | Teaches |
|---|---|---|
| The diner | The diner's recipe binder | Meat and potato hash, bean chili, huckleberry venison |
| The tavern | The tavern's kitchen notebook | Fish chowder, fish cakes, cedar plank trout |
| The bakery | The bakery's recipe book | Berry cobbler, bean soup |
| The bookstore | Wild Food of the Upper Skagit | Nettle soup, mushrooms and onions, cattail cakes |

**A book stays on its counter, and what you learn from it is yours alone (Chris, Dec 30, 2026).** Nobody can carry it off, and nobody can hand a recipe to somebody else. Playing together, everybody has to go there and read it. This is the rule for everything in the world that teaches or unlocks something: see [PLAYING_TOGETHER.md](PLAYING_TOGETHER.md).

The recipe cards in kitchens are still there and work as before.

## Where the rules are

`game/src/camp/wild.ts` (what grows where), `bait.ts`, `recipes.ts` (dishes and books), `counters.ts` (where the books lie), `game/src/loot/spoil.ts`, `game/src/life/fit.ts` and `needs.ts`. Tests: `game/tests/wild.test.ts`.

## Not done yet

- Seeds and materials in the food stores for what you grow yourself
- More books in Concrete. The ones for Rockport are on hold
- Smoking meat. Drying it: [CAMP_AND_CRAFTING.md](CAMP_AND_CRAFTING.md), "Drying rack"

## Read for this (Dec 30, 2026)

- Red huckleberry grows out of stumps and logs, and red baneberry gets confused with it: [The Whole U, University of Washington](https://thewholeu.uw.edu/2025/07/22/edible-berries-of-the-pacific-northwest/)
- The black dot on baneberries: [University of Wisconsin](https://hort.extension.wisc.edu/articles/baneberry-actaea-spp/). In real life the berries ripen a little later than early summer. The game is early with them, because they are needed next to the huckleberries
- Oyster mushrooms in shelves on dead alder and cottonwood, in the wet weather of spring and fall: [Mount Rainier National Park](https://www.nps.gov/mora/learn/nature/decomposing-fungi.htm), [Beaty Museum](https://explore.beatymuseum.ubc.ca/mushroomsup/P_pulmonarius.html). Early summer is the end of it
- Nettle and cattail as food of the first people here: [Washington's schools](https://ospi.k12.wa.us/sites/default/files/2023-10/introcedarbox.pdf)
