# Cooking, in Depth

*Belongs to Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

**Status: the first part is built (Dec 31, 2026).** Chris calls all of this the **Cooking DLC**: only a name, it is part of the free game. This first part is meant to get it from about 5% to about 25%.

## What is built `[claude]`

- **The prep table.** The plain wood table, with a board, a hand grinder, a mortar and a bowl. You make it on the Crafting tab. Look at it and press the use key: it offers the next job, and all you carry goes through in one go, in 2 to 6 seconds. The mouse wheel shows the other jobs.
- **The way of a patty:** cut up meat and onions, grind the meat, crush nettle and onion, mix it and shape patties. Four times the use key, for a whole deer.
- **Also at the table:** skewers (cut meat, onion, a branch), cattail flour, flatbread dough, and a burger out of a patty, a flatbread and onion.
- **Anything flat will do to cut on,** with a knife: a camp table, a counter, a desk. Grinding, crushing and mixing need the prep table.
- **Four places round every fire,** none in the middle. A patty, a pan or a pot on each, in any mix. A wood stove has two, and patties go in a pan there, two at a time. A tripod keeps its pot on the hook.
- **You lay a piece down and take it off yourself.** The one you look at. Each has its own time.
- **You see how far it is:** raw and red, pale from the rim in, brown with the marks of the grate, black with cracks. Too early is red in the middle and makes you sick, but it can go back on. Smoke only comes from what burns. Nothing catches fire.
- **No bar and no message.** Whoever wants them back: Settings, Cooking bar.
- **Soup up to the wall of the pot,** with cut pieces in it, fat on it, and small bubbles where it boils.
- **The pot at your camp.** It holds 8 bowls and never burns. Eat from it, take a bowl with you, or put more of the same in. The level goes down as you eat.
- **New to eat:** venison patties, skewers, flatbread, venison burger, hunter's stew, mushroom soup, tomato soup. 23 recipes now, and some meals do two things for you.
- **The smell draws nobody,** neither animals nor the dead (Chris).
- **To try it at once:** Mods, "A place to cook in front of me".

The rules are in `camp/prep.ts`, `recipes.ts` and `hobs.ts`, the looks in `patty.ts`, `broth.ts`, `cookingView.ts` and `prepView.ts`.

## What comes next

1. **Butchering is a job of its own** (Chris, 11:07 PM: "that whole thing should be something"). A knife at the animal or on a table, and different pieces come off it: good cuts for the grate, the lesser ones for the grinder, bones for broth, fat.
2. More that goes through the table: sausage, broth, more seasonings that change what a meal does.
3. A drying rack and a smoker, so meat keeps.
4. The kitchens in the houses, once there is power or gas.
5. The older dishes in a pan (steak, potatoes, fish, corn, hash) get the same looks as the patties.

## What Chris wants

- **One thing at a time, all the way.** Extra time on each part of surviving, until it is "like 100%": cooking first, then hunting, fishing and the others.
- **The depth is before the fire.** "Intricate up until the point of it being made." You get certain things, grind or mix some of them, and add others. He does **not** want to stand there and act out the cooking.
- **Variations, not hundreds of meals.** From survival food up to real meals in a real kitchen, with several pans on one stove. No holiday feasts.
- **Deep perks and buffs.** That goes further than H.21, which said few and simple.
- It should look good too.
- Icarus is the example for how deep it goes. The Front is the second one. His own site, CookbookVerse, is a source of ideas for dishes. The game does not need its AI key: recipes in a game are fixed.

## What the two games do

Only how it works, in our words. No names, texts or pictures of theirs go into ours.

| | Icarus | The Front |
|---|---|---|
| How much | 187 foods with a recipe | A few dozen dishes |
| The way up | Ten places to cook, from a campfire to an electric stove that needs power | A campfire, then a kitchen counter with more dishes as your level goes up |
| In between | Grain is ground to flour, flour becomes dough or pastry, and only then is it baked | Flour, cornflour, sugar and spices are ingredients |
| Effects | Three foods count at the same time, so you combine them | Each dish helps with one or two things for 5 to 30 minutes, and eating more of it makes that last longer |

Sources: [pindrop.gg](https://pindrop.gg/icarus/guides/best-food), [eip.gg](https://dev.eip.gg/icarus/guides/food), [Icarus wiki](https://icarus.fandom.com/wiki/Cooking), [The Front wiki](https://thefront.fandom.com/wiki/Kitchen_Counter), read Dec 30, 2026.

## A proposal (Claude's, for Chris to change)

**Gather, prepare, cook, eat.** The second step is new, and it is where the depth goes.

| Prepare with | Makes | Out of |
|---|---|---|
| Knife and board | Cuts of meat, chopped vegetables, fillets | What you hunt, grow and catch |
| Mortar and pestle | Spice mixes, flour | Dried herbs, corn, cattail roots |
| Bowl | Dough, batter, patties, marinade | Flour, water, fat, ground meat |
| Hand grinder | Ground meat, sausage | The lesser cuts |
| Drying rack and smoker | Dried herbs, jerky, smoked fish that keeps | Herbs, meat, fish |

**Three steps up in where you cook**

1. **Fire.** What there is today: one pan or one pot.
2. **Wood stove.** Two at once, and it holds the heat.
3. **A real kitchen.** Four burners and an oven, once the house has power or gas again ([POWER_AND_WATER.md](POWER_AND_WATER.md)). That gives the kitchens in the houses a purpose.

**Variations without hundreds of recipes.** About 30 dishes, and each lets you choose: which meat or fish, which vegetable, which spice. The dish decides the main effect, the spice adds a second one. A stew with deer and nettle is another stew than one with trout and onion.

**What you eat counts in three places:** a main dish, something on the side, a drink. One of each at a time, so putting a meal together is a decision.

**What is better cooked is better for you:** cut, seasoned and off the fire in time gives the full effect, and any shortcut a little less. Nobody has to: meat on a stick still fills you.

## Decided

- **You watch the food itself, and it looks real (Chris, Dec 30, 2026, 10:46 to 10:48 PM).** From Sea of Thieves he takes one thing only: you can see what is in the pan as it goes from raw to cooking to cooked to burnt. "I don't want it to be cartoonish. I want it to be realistic." So no colors that jump from one step to the next, and no smoke that works like a traffic light.
  - **Raw:** wet and red, or whatever it is by nature.
  - **Cooking:** it pales from the edges in, shrinks a little, fat starts to bubble, a bit of steam.
  - **Cooked:** brown with darker marks from the grate, glossy with fat.
  - **Burnt:** black from the edges in, dry, cracked. Then it smokes, thick and dark.
  - All of it slowly, one into the next. Each food has its own time, and a big piece takes longer.
  - **Nothing ever catches fire.**
- **On an open fire or a barbecue it burns if you leave it.**
- **A pot on a stove just goes on.** It simmers, and nothing happens to it, however long you are away (Chris).
- **Four places round the sides, "like a stove almost"** (11:16 PM). Nobody puts an iron pan in the middle of the flames.
- **"Almost that hands on"** (10:55 PM): you put things on and take them off yourself. But no standing there and acting it out.
- **A pot of chili at your camp at all times** (11:19 PM), the same pot as now.
- **No depth in hunting and fishing for now** (11:07 PM). The animals on the map are enough to live off.
