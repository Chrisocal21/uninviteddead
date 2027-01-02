# The companion's work, and food

Chris, Dec 28, 2026. **The companion's part is built** (Dec 30, 2026, H.27), the food part is not, unless it says so. The tasks are H.14 and H.18 to H.21 in [PHASE_TRACKER.md](PHASE_TRACKER.md).

## What Chris wants

- The companion is whichever of the two heroes you did not pick (H.23). They never die: they come back hurt, but gather, loot, eat, drink and heal like you do.
- A companion who is "smart as hell": watches over you, helps when you need it, and does anything you ask: farming, hunting, looting, fishing.
- Hold a button on them and a menu comes up, instead of pressing through choices one at a time.
- The keys you can press then are listed on the left, like the driving controls.
- From there: see what they carry, swap their weapon, and give them tools for the work.
- They stay safe while they gather. Animals can attack them, and they may come home with the animal.
- Meat by the part of the animal, like Open Most Days, with recipes for each part.
- Maybe a full list of food and recipes from Cookbookverse: benefits, buffs, meals, snacks, teas, coffee.

## What they do by themselves (Chris, evening of Jan 1, 2027)

The same for Nora and Wes. **Chris:** they only start once you have shown what you are doing, for example by placing something.

- [ ] **Yes:** they do small, obvious things by themselves: feed the fire, pick up what you walked past, watch your back while you search. Never the big ones: crafting, leaving camp. Those are your call
- [x] **Chris:** when you place something to build, they put in what they carry, then they get what is missing: sticks, fiber, logs. **Built Jan 1, 2027.** Rope and planks stay yours to make: they bring you the fiber and the logs. They don't go and gather while you told them to wait or to stay close
- [x] **Chris:** they cut up an animal you shot and bring the meat to the rack. **Built Jan 1, 2027.** They start once you have a drying rack, and leave the animal to you for the first seconds, longer while you stand beside it

## What the companion can do today (built)

Follow, wait, come back from anywhere, ride in the truck, crouch when you do, fight the dead in three ways, help themselves up, and use doors. They shut the door behind you both. They have a pack of their own. They search for loot near you, and go out for supplies alone. Since Dec 30, 2026 they also keep a distance as a lookout or cover your back, call out what comes from behind, gather wood, logs, fiber and stones for you, mend what you built, take things apart for parts, and tell you what they would do next (H.27 and H.36 in the tracker). **They do not farm, hunt or fish yet.**

## Steps, in order

1. **H.18 Hold for a menu. Built Dec 28, 2026,** with orders and how they fight. Hold G on them, or hold J from anywhere, also in the truck; a tap of either still means follow or wait. On a controller hold X on them, or hold D-pad up from anywhere. The keys are listed on the left over the health bar, and the game does not stop while it is open. Their pack, weapon, tools and jobs join it as they are built (`game/src/friend/talk.ts`).
2. **H.19 Their own pack. Built Dec 28, 2026:** eight places, starting with their hatchet. Pick "Show me your pack" in their menu, or the Companion tab. You have to be within 4 m, or in the truck together. They always keep one blade, and see to a bad wound with their own medicine once it is quiet. You both see it side by side and move things across. They use the weapon and tools in it. They take nothing from nowhere: every item was found, made or given.
3. **H.14 Loot trips. Built Dec 28, 2026.** In their menu: "Search what is near here", "Go out and look for supplies", and "Give me what you can spare". A trip takes 1.5 to 5 game hours, and you can call them back early for less. They need half their health and room in their pack to go. Near you they do not open shut doors to search yet. Loot for you both: they keep what they need (weapon, food, medicine) and bring you the rest. First near you, then away for some game hours.
4. **H.14 Jobs,** each with the tool it needs: water and pick the garden (watering can), gather wood and fiber (hatchet), hunt (a knife and a gun). Fishing comes with fishing.
5. **Watching over you.** Calls out the dead behind you, comes to you when you are low, hands you a bandage or food from their own pack, will not start a job while the dead are near.
6. **Danger from animals.** Bears and boar go for them too, and they fight back or run. Today animals leave them alone.

## Food

**H.20 Meat by the part.** Open Most Days has this written and tested, and it is Chris's own code. What each animal gives there:

| Animal | Parts |
|---|---|
| Deer | hide, 2 backstrap, 2 roast, 2 meat, 2 ground, fat, bones |
| Boar | hide, 2 chops, 2 ribs, belly, 3 ground, fat, bones |
| Rabbit | hide, meat, bones |
| Bear | hide, 6 roast, 4 ribs, 6 ground, 5 fat, 2 bones |

How good the animal is counts too. Claude's suggestion, for Chris to confirm: a clean kill gives every part; one that was shot to pieces or hit by the truck gives less; raw meat goes bad after about a day, and smoked meat keeps.

The pack has twelve places, so parts must stack or it fills up after one deer.

**H.21 Recipes.** Built Dec 30, 2026: 12 recipes on the Crafting tab, for any fire. The list is in `camp/recipes.ts`. What follows is the plan it came from. One list of recipes, used by the campfire, a kitchen stove and later the tailgate. Each has what goes in, where it is cooked, how long, and what it does.

- **Start with about 12, not hundreds:** steak, ribs, burger, stew, roast corn, roast potato, salad, jerky, bacon, grilled fish (with fishing), coffee, and one tea from plants in the woods. Open Most Days has the first ten in some form.
- **Buffs, few and easy to feel:** a hot meal fills you for longer, coffee means less tired for a while, tea warms and heals a little, a big stew helps a whole group. No long list of small percentages.
- **Cookbookverse:** a good source of ideas and names. Its recipes are written for a real kitchen (miso salmon, lamb with tahini, sourdough), and most of what goes in them cannot be found in a dead town. Use it to pick from, not to copy whole. Its bigger list sits in an online database; nobody has looked in there yet.
- More recipes come from notes and cookbooks you find in houses, which gives a reason to search kitchens.

## For Chris

Asked one at a time, when the step needs it:

1. Can the companion be hurt so badly on a trip that they come back with nothing, or do they always make it home?
2. Does raw meat go bad?
