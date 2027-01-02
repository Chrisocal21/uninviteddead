# Late Evening of Jan 1, 2027

*Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md). What Chris said on the phone between 9:15 and 9:30 PM. It comes after [JAN_1_EVENING.md](JAN_1_EVENING.md), and where the two disagree, this one counts.*

**Chris** means he said it. **Idea** means Claude suggested it and he has not said yes.

## 1. Go easy on usage

- **Chris:** usage is at 82 percent, so dial it back. Nothing that strains it, no overdoing it, no pictures
- Until he says otherwise: no new agents besides the farm, short tests only, the game stays closed. Commit after every step, so nothing is half done if it runs out
- **The start corner below is not for tonight.** Chris: the next couple of days. It waits for his word

## 2. The start corner

**Chris** picked it on the town map: x -1376 to -1065, z 440 to 800. The grocery store (30), the dirt road, the strip mall, the self storage, the farmers market, all the houses around them, and the house at the end of the short dirt road.

**The house:** Chris circled the end of that road on the map. It is number 296, at (-1307.5, 744.5). It is in the right place already and stays there.

### Where it stands

| Part | State |
|---|---|
| West half, x -1376 to -1215 | Rebuilt Jan 1 at 4:30 PM from the laser survey and the aerial photo. Built in code, not seen in the game. **Finish it, don't start over** |
| The market in the field | Built at 4:39 PM as a swap meet. **It becomes a farmers market,** see 3 |
| East half, 24 houses | Still the old copies. They get redone |
| Insides | None near the start. The nearest rooms are 500 m away |

### The job, in this order

One side agent at most, in its own worktree on `wip/start-corner`, made from `wip/pack`. One step, short tests, commit, push, then the next. No pictures. The game stays closed until he writes GO, and nothing goes live without his yes.

- [ ] **Step 1: the 24 houses.** East of the street at x -1226. Their numbers in `ring.json`: 11, 25, 48, 54, 60, 69, 78, 84, 110, 146, 147, 150, 166, 174, 188, 204, 220, 224, 242, 245, 251, 266, 279, 291
  - The same way as the west half: `tools/map/homes.py`, laser survey and aerial photo for place, turn, size, roof and height, then the new kinds of houses. Only these 24, all the others still wait for his yes
  - Two of the same kind never stand side by side, unless the real ones do. Nothing overlaps, no house is drawn twice
  - Each yard differs: driveway, path to the door, fence, shed, junk
  - Every house keeps its number and its front door, so old saves still load
- [ ] **Step 2: down every street,** in the order a player walks it: store, dirt road, strip mall, self storage, the street south, the short dirt road, the house at its end
  - The five passes from [THE_LIST.md](THE_LIST.md) for every building. The store and the house at the end get the most care
  - No floating corner, no buried door, no wall you can see through from behind, no empty yard
  - 18 years of wear that differs from house to house, more bushes, tall grass. A car can drive the dirt road from end to end
  - Our own names and signs on the store and the three shops
- [ ] **Step 3: the farmers market,** see 3
- [ ] **Step 4, Idea: two doors that open.** The store: small, food picked bare, the shelves nobody needed still full and dusty, a back room. And the house at the end: its rooms, with the big workbench and a hammer in the garage. Plain furniture only
- [ ] **After his GO:** walk every street from both ends, by day and at night, fix what looks copied, crooked or empty, and measure the speed. The whole corner may cost 3 frames a second at most

Not part of it: the gas station, the trader, the other houses below the highway.

## 3. It is a farmers market, not a swap meet

- **Chris:** "Swap meet isn't a thing, actually. Farmers market is what we're talking about." It is on the green field below the dirt road, to the right of the store, where the swap meet was built. This replaces every older note about the swap meet in Concrete
- [ ] Change the name everywhere a player can see it, letter T in "Go to" too
- [ ] The stalls, torn roofs, tipped tables and parked cars stay. What lies on them changes. Today it is tools, dishes, clothes, records and food (`WARES` in `market.ts`)
- [ ] **Idea, what lies there instead:** empty produce crates and baskets, a hanging scale, honey and jam jars, egg cartons, flower buckets, bread racks, price boards painted by hand. 18 years later the food itself is gone
- [ ] **Idea, why you go there:** jars for putting food up, seed packets for the planter boxes, baskets, and the empty barrels that are there already
- **Chris, maybe, for much later:** a swap meet somewhere outside Concrete

## 4. Small jobs around hunting, cutting up, cooking and fishing

**Chris** asked what is still missing between them. Already on the lists: snares, dragging an animal, the travois, meat with hide and bones, the drying rack, the prep table, broth, jars, the smoker, and old meat as bait.

**All of these are Ideas. Nothing gets built before his yes.** Best first:

| | Small job | What it does |
|---|---|---|
| 1 | **Clean the fish** | Knife and any flat surface, a few seconds. Two fillets, and the head and guts are bait or go in the broth. Today there is no step for it |
| 2 | **Bait** | Dig worms in damp ground, or use scraps. With bait they bite sooner, without it fishing works as it does today |
| 3 | **Fat** | Comes off deer and bear. Melt it in the pan: for frying, for a lamp, and to keep a blade from rusting |
| 4 | **Sharpen the knife** | On a flat stone from the river. A dull knife takes longer and gets you less meat and a torn hide |
| 5 | **Scrape the hide** | Before it goes on the drying rack. Not scraped, it gives less rawhide |
| 6 | **Pluck the bird** | A grouse gives meat and feathers. Feathers are for arrows, once there is a bow |
| 7 | **Follow a wounded animal** | Drops of blood and tracks, until you find it. A bad shot costs you a walk, not the deer |
| 8 | **Something out of bones** | Fish hooks and a needle for mending clothes, so bones are good for more than broth |

Each one is a few seconds with a key, like the prep table. Nobody has to act it out.

**Chris, 9:31 PM: "I think we need to focus more on hunting."** So hunting comes before fishing. 1 and 2 above wait until hunting is good.

## 5. Hunting first

Cutting up an animal is job 3 on tonight's list and stays there. Snares, dragging and the travois already have his yes. What is missing is everything before the knife. In the order you live it, Ideas unless it says **Yes:**

- [ ] **Find it.** Tracks in mud and soft ground, droppings, flattened grass where deer slept, worn paths down to the water. Fresh tracks look sharper than old ones
- [ ] **Get close.** Deer smell you when the wind blows from you to them, and they hear you run. Crouch, go slowly, come from the other side
- [ ] **Yes (9:33 PM): the shot.** Where you hit counts. Heart or lungs, and it drops within a few steps. Anywhere else, and it runs
- [ ] **Yes (9:33 PM): follow it.** A badly hit deer runs off and you have to track it. Blood on leaves and grass, more or less of it, until you find the animal
  - **Chris, settled (9:34 PM):** you go from spot to spot. Walk up to one and crouch, and you can see the next one. Go there, crouch, see the next. At the end is the hurt deer, still alive, and you kill it
  - So nothing glows by itself, and no haze hangs in the air. The next spot catches the light only while you crouch at the one before. **Idea:** a switch in Settings turns that off
  - **Yes (9:35 PM):** the deer has lain down and can hardly get up. You finish it with the knife, which makes no noise. Come running, and it gets up once more and the trail goes on a little
- [ ] **Be quick.** The dead already kneel down to a dead animal. So a loud shot means you have to get your meat before they do
- [ ] **A quiet weapon you make yourself.** A simple bow: a good branch and a rawhide string, arrows out of sticks, stone and grouse feathers. You can pick arrows up again

**First:** the shot and following it, after cutting up an animal. They change every hunt, and they work with the pistol you start with. Then tracks, then the bow.

## 6. What to make with Meshy

**Chris, 9:31 PM:** he wants a list of what to make with Meshy. This is the order Claude suggests, hunting first. It was checked against the models in `game/public/assets`, not yet against free ones. The rules for size, moving parts and handing over are in [MESHY_LIST.md](MESHY_LIST.md). Nothing is spent before his yes, and he approves each picture first.

**First: the parts of the animals (Chris, 9:33 PM).** "I really meant deer parts, and bear parts, and coyote parts." What you get when you cut one up. What each is good for is an Idea. They look clean, like at a butcher's, no gore.

| Animal | Parts | Good for |
|---|---|---|
| Deer | Leg, ribs, steaks, hide, antlers, bones, a little fat | Food, rawhide and rope, knife handles, broth |
| Elk | The same, bigger, with antlers of its own | The same, and more of it |
| Bear | Big roast, ribs, thick fur, claws, teeth, a lot of fat | Food, the warmest bed, trading, frying and lamp fat |
| Coyote | Pelt with its tail, teeth, a little tough meat | Trading, warm lining, bait |
| Rabbit | Whole and skinned, small pelt | Stew, trading, gloves |
| Grouse | Whole and plucked, feathers | Roast, arrows |

- **Chris, 9:37 PM: start small, with rabbit and deer.** Both animals are in the game already. Five models: deer leg, deer ribs, deer antler, skinned rabbit, rabbit pelt. About 30 credits each with texture, by Meshy's own page, so about 150, or 120 without the antler. The mock-ups and the prompt for ChatGPT are in [mockups/animal-parts](mockups/animal-parts/PROMPT.md). First the leg alone, to see if the style fits
- [ ] **Before the antler costs credits:** try to cut it off our own deer in Blender. Its antlers are real shapes, with their own texture
- All other animals and parts below wait until rabbit and deer work
- [ ] **Later, the whole list, ten models:** leg, rack of ribs, big roast, bear fur, coyote pelt, rabbit pelt, deer antlers, elk antlers, skinned rabbit, plucked grouse
- [ ] **One more with small things in it,** cut apart in Blender: a claw, a tooth, a lump of fat
- **Shared, so nothing is made twice:** leg and ribs for deer and elk, ribs for the bear too, only bigger. One tooth in two sizes
- **We have:** steak, meat, hide, bones. Feathers in code
- **The coyote is new.** Try our wolf first, which nobody uses yet: smaller, thinner, gray-brown. That costs no credits

**Second: animals**

- [ ] Ruffed grouse, standing, wings folded. A second one with its wings open, for when it flies up
- [ ] Elk, a bull. Try the bones and the walk of our deer on it
- [ ] Duck, a mallard. It sits on the water, so it needs little movement
- [ ] Gray squirrel
- Antlers to find in the woods: the ones from the parts above

**Third: home and camp**

- [ ] Wooden footlocker with a lid that opens and room inside, for the companion
- [ ] Radio with a crank and a small solar panel. The crank turns. It charges the phone
- [ ] Handheld radio. One model, used twice
- [ ] Hanging produce scale, for the farmers market. The pan is its own part

**Fourth: what you find once.** That list is private, because it would spoil the finds.

**Have it already, don't make it again:** deer, rabbit, bear, boar, wolf, a wooden bow and a recurve bow, arrows, hide, bones, fish trap, fishing rod, three fish, hunting knife, stone tools, drying rack, tripod, cooking pot, pan, all the bags, rain barrel, the trader.

**Made in code, no credits:** snare, travois, blood and tracks, feathers, jars and jar crate, egg cartons, flower buckets, price boards, worms, whetstone.

## 7. Discord

- **Chris, 9:47 PM:** every push to this repo is posted in the game's Discord channel, through a webhook in the GitHub settings, like in his other games
- So people read the first line of every commit there. Plain words, nothing of the story, no hidden finds
- The Discord link works like a password. It never goes into the repo

## 8. What the old kitchen stoves burn

- **Yes from Chris, 9:59 PM: propane.** A gas stove in a house works again once you bring it a small tank, the kind under a backyard grill
- Propane does not go bad in 18 years, but seals leak. So some of the tanks you find are empty
- Electric stoves stay dead
- The wood stove you build burns branches, as it does now
- This closes the open question at job 4 in [TODAY.md](TODAY.md). Build it only when he says go

## 9. Where the Meshy models stand

- The deer leg has its two final pictures, and its style is the one for the other parts. The model itself is not done yet
- **Learned:** ChatGPT copied the cartoon bones of the mock-up. The mock-ups are for size and pose only, the prompt says what the real thing looks like. [PROMPT.md](mockups/animal-parts/PROMPT.md) is corrected

## 10. Animals you can live on: rabbit and deer now

- **Chris, 10:01 PM:** "Right now you can't really survive without animals, and there wasn't animals on there, so we might as well fix this." Rabbit and deer, with all the deer meat
- **Why he saw none:** the herds in `animals/herds.ts` still stand where the old, small map was. 13 deer and 9 rabbits for the whole town, and none on the land that came later. From the new start the nearest deer is about 800 m away, the nearest rabbit about 1,100 m
- **First job:** herds on all of the new land, close to the start as well
- **Second job:** a deer gives legs, ribs, steaks, a hide, bones and sometimes antlers, a rabbit gives a whole rabbit and its pelt. Plain shapes until the Meshy models are there
- **After that, not tonight:** where the shot hits, and following the blood (part 5)

### Grip points on every piece of meat (Chris, 10:06 PM)

"We would have to set it on the barbecue, so everything needs a grip." Belongs to job 2. Named as in [ASSET_ANCHORS.md](ASSET_ANCHORS.md), set in Blender or in code, never by making a model again. The simple shapes get them too, in the same spots, so the real model only has to be put in their place.

| Piece | `anchor_grip_main` | `anchor_grip_offhand` | `anchor_place`: this side lies on the grate | `anchor_hang`: on the drying rack |
|---|---|---|---|---|
| Leg | The thin part of the shin | Under the thigh | The flat side of the thigh | The tendon at the shin |
| Ribs | The middle of the thick upper edge | The other end of that edge | The inside, bones down | Between two ribs at the upper edge |
| Steak | The short edge | None | The flat side | One corner |
| Whole rabbit | Both hind legs | None | The back | The hind legs |
| Rabbit pelt, hide | The neck end | The tail end | The skin side | The neck end |

- The piece lies on the grate the way `anchor_place` says: flat, touching, not floating and not sunk in
- Long pieces lie so that they fit their place on the grate. A leg takes two places
- The same points work for the table, the ground, the truck bed and the hands of a second player

## 11. Food for roughing it

**Chris, 10:36 PM:** crossovers of garden, woods and hunt. More spices, vegetables and meat mixes, and food that keeps. "Don't do anything that's like gourmet cooking." "Make these like roughing it." Every finished food gets a look of its own. Pemmican: "Definitely." What is in the lists is Claude's pick for that.

**Rules:** four things at most in a dish, all from Concrete's woods, river, gardens or old kitchens. Everything here is known from the start, no book needed. No cows and no chickens, so no beef and no chicken broth: it is deer, rabbit, later grouse. What we have stays, nothing twice. All numbers are first guesses and go in `camp/numbers.ts`. Days are game days.

### New things to cook with

| What | Where from | Keeps |
|---|---|---|
| Fat | Cut up a deer: 1. Boar: 2. Bear: 5. Rabbits have none | 2 days |
| Tallow | 1 fat in a pan or pot, slowly | 30 days |
| Salt | Kitchens, the diner, the grocery store. A salt block in the feed store is good for 20 | Forever |
| Old pepper | Kitchens, the diner | Forever |
| Dried vegetables | Carrot, onion, potato, tomato or mushroom on the drying rack | 14 days |
| Dried berries | Any berries on the drying rack | 14 days |
| Cornmeal | Corn on the drying rack, then the mortar | 30 days |
| Fir tips | The soft ends of young firs, by hand | 3 days |

### Mixes, by hand or at the prep table

| Mix | What goes in | What for |
|---|---|---|
| **Camp salt** | 1 salt, 1 dried herbs, 1 onion, in the mortar: 4 portions | On any meat or fish before it goes on the fire. Adds Warm for 3 hours. You are asked once, season it or not |
| **Stew mix** | 2 dried vegetables, 1 camp salt: 2 bags | With water and any meat it is a stew, anywhere. Keeps 21 days |
| **Sausage** | 1 ground meat, 1 fat, 1 camp salt: 2 sausages | Fry it, put it in beans, or hang it on the rack |

### Food that keeps, for long trips

| Food | What goes in | Does | Keeps |
|---|---|---|---|
| **Pemmican** | 1 dried meat, 1 tallow, 1 dried berries, pressed by hand: 2 bars | Full for 8 hours, and strong for 4 | 45 days |
| **Salted jerky** | 1 cut meat and 1 salt, then the rack | As dried meat | 14 days, dried meat without salt 7 |
| **Dry sausage** | Sausage on the rack | Strong for 5 hours | 14 days |
| **Hardtack** | 1 flour or cornmeal, 1 salt, water, on the grate | Fills a little. Hard to bite: good in soup | 60 days |
| **Parched corn** | Dried corn in a dry pan | Fills a little, and you tire slower for 2 hours | 21 days |
| **Trail mix** | 1 parched corn, 1 dried berries | You tire slower for 5 hours | 14 days |

### Hot, out of a pot or a pan

| Food | What goes in | Does |
|---|---|---|
| **Bone broth** | 3 bones, water, and an onion if you have one. 4 bowls | Warm for 6 hours, safe to drink |
| **Camp stew, made new** | 1 meat, 2 vegetables, 1 broth of any kind. With plain water it still works, for less | Full for 8 hours with broth, 6 with water |
| **Rabbit stew** | 1 whole rabbit, 1 carrot, 1 potato, 1 broth | Full for 8 hours, warm for 4 |
| **Jerky soup** | 1 dried meat, 1 dried vegetables, water. Hardtack in it makes it thicker | Warm for 5 hours. Nothing fresh needed |
| **Camp beans** | 1 can of beans, 1 sausage or dried meat, 1 onion | Strong for 8 hours |
| **Corn mush** | 1 cornmeal, water. With berries it is sweet | Full for 4 hours |
| **Corn cakes** | 1 cornmeal, water, 1 tallow, in the pan | Full for 5 hours |
| **Fried trout** | 1 trout, 1 cornmeal, 1 tallow, in the pan | Rested for 8 hours |
| **Pan bread** | 1 dough, 1 tallow, in the pan | Full for 4 hours |
| **Sausage and potatoes** | 1 sausage, 1 potato, 1 onion, in the pan | Strong for 8 hours |
| **Fir tip tea** | 2 fir tips, water | Warm for 3 hours, and you get well sooner when you are sick |

- **Meat broth** is called after what went in: venison broth or rabbit broth. One recipe, no second one
- **Tallow in a pan** works for what we have as well: pan potatoes, mushrooms and onions, fish cakes and hash last an hour longer with it

### Tallow for more than food

- **Candle:** 1 tallow, 1 plant fiber. A small light for one night. It draws nobody from far away
- **Greased blade:** 1 tallow on a knife or an axe, and it wears half as fast for a while
- **Later, not now:** soap out of tallow and ash, boots that keep the wet out

### What they look like

- Every finished food has a look of its own, in the hand, in the bowl, on the grate and in the crafting picture. No two dishes look the same
- A bowl shows what went in: orange carrots, white potato, dark meat, red berries. Broth is clear and gold, stew is thick and brown
- Made in code and out of what we have: bowl, steak, stew, jerky. Nothing from Meshy

**Later, when it is there:** jars for putting food up (he said yes to those), a smoker, more crops.

## 12. The wiki

**Chris, 10:37 and 10:46 PM:** a catalog of everything we have and everything that is planned, "like it's our Wikipedia". `/wiki` is the front page: how to play, guides, and buttons that lead to everything else. `/roadmap` is only the calendar: the months, this year, next year and the year after.

- Built, on the branch `wip/wiki`. It was looked at in a browser at phone and desktop size. It goes live with the rest, when Chris says yes
- It reads the game's own lists, the keys and the first steps too. New things are on it by themselves. The food from part 11 is on it as "Planned" until the game has it. What only the locked build menu can make says "Not yet"
- No pictures of the things yet, only words. **Idea:** the little pictures from the pack, later

## 13. The drop folder

**Chris, 10:48 PM:** he just drops models into `assets-inbox`, zip files too. Every time: unzip, take the models out of the zips and the ones beside them, put them where they belong, and wipe the folder. The steps are in `assets-inbox/README.md` on `wip/wiki`.

- Made in Meshy tonight for camp: the companion's footlocker (done), the crank radio, a handheld radio
