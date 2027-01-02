# Camp and First Crafts

*Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md). Chris's own words of Jan 1, 2027, afternoon. Where this disagrees with an older note, this one wins. It is lane 2 of [TWO_LANES.md](TWO_LANES.md), lane 1 is the map in [THE_LIST.md](THE_LIST.md).*

**It is one test:** go out, gather, come back, build a camp, craft, store, sleep. All numbers go in one file, so that Chris can tune them: `game/src/camp/numbers.ts`.

**Rules:** short tests while working, one look per step, everything on the test version, nothing live until Chris says yes. Questions for him go in [CHRIS_TESTS.md](CHRIS_TESTS.md), and the work goes on.

**Where it stands (Jan 1, 3:25 PM):** the first three pieces are on `wip/pack`, tested, and looked at in the game at 3:45 PM. The fire's circle: 8 metres while it burns, 4.5 for 12 hours on the coals, room for 4 pieces of wood, logs burn too, and three pieces or more draw the dead at night. And everything under "Your body". And by hand: rope, rags, the rough bandage and the new bedroll. Still missing there: the clean bandage waits for the drying rack.

## The camp circle

- [ ] A burning campfire makes a small circle. That is your first camp, and nothing decays. It has fuel slots, and the circle is there only while it burns. Circles that overlap are one camp
- [ ] Wood burns down to coals. Take the logs out and the coals keep the circle going: smaller, longer, barely visible, no cooking and no warmth. A big fire at night slowly draws the dead that are near
- [x] Placing a campfire shows four seat spots around it. Fill none, some or all, and nudge each one. Nothing else is laid out for you. You can have several fires

### A camp and a home (Chris, Jan 1, 4:20 PM. Replaces every older note about the rings and the job box)

- [x] A camp is a campfire, a home is a house. What keeps a home up is a **workbench,** not the job box
- [x] A campfire at a house, in its yard and a few metres off at most: the ring centers on the house and only just fits it, about 25 m for the biggest one. The coals still cover the house. In the open it stays 16 m, and 9 m on the coals
- [x] The workbench makes the ring 40 m across, and decay starts. Ring sizes and days per load are sliders in the Mods menu
- [ ] Upkeep counts only while the host is playing
- [x] **The job box is now a big, gnarly storage crate:** only found, metal, no mice, the biggest box there is

### The workbench

- [x] Three tabs, each with its own storage. **Upkeep:** only building material, shows the days left, crafting never takes from it. **Crafting:** the basic things, with the Pull or Don't pull switch. **Tools:** hammers, knives, axes and so on, to grab quickly
- [x] The pegboard has a painted outline for every tool that can hang there. Put the tool into the bench and it hangs on its outline, take it out and the outline is empty again
- [x] How it looks: a wooden bench with a full-size tool chest underneath, pre-cut 2x4s beside it, the pegboard, a little plastic cabinet with tiny drawers hanging on it (a small storage of its own, 10 small items), a box of nails, a box of screws, a drill, an impact driver, a vise, a tape measure. Only to look at, nothing loose. The stack of 2x4s gets smaller as the upkeep runs down. On the socket rail the 10 mm is missing
- [ ] Where it is: one house has the full one, 2.6 m long. Some other garages and sheds have one already. Anywhere else you build a plain one out of planks and nails, with the same three tabs but less room. Start with 12 planks and 20 nails, Chris says if that is right. **Built Jan 1:** the plain one, and one each in the workshop, the car shop and the fire station. Big crates in the hardware store, the feed store and the fire station. Open: the full one comes with the inside of its house; until then the Mods menu puts one in front of you
- [x] Use what we own (hammer, wrench, tape measure, lamp, tool drawers), then free, then made in code. No real brands
- [x] Several players can use the same bench or box at once, and everybody sees changes right away. If two grab the same thing, the first one gets it, and nothing is doubled or lost
- [x] Every box can be named, like the storage box now: baskets, crates, the big crate, the tool chest too

*Order in the survival lane: stone axe and pickaxe, baskets and boxes, then all of this, then the seat spots, then the list below from the top.*

## Next, from the top (Chris, Jan 1, 2027, up to 5:15 PM)

**Where this disagrees with an older note, this wins.** "Idea" means Claude suggested it and Chris has not said yes to it.

### 1. Tent and sleep

- [x] The bed of a camp is a **tent** now, not a bedroll. The companion's own bedroll is not needed any more
- [ ] The two don't start with nothing. Each has a pistol, a hunting knife, the clothes they wear, an empty water bottle, a tarp and a sleeping bag. Built, except the companion's pistol: a companion played by the game cannot shoot yet
- [x] The tent is for two: one tarp on the ground, one as the roof, sticks and rope to hold it, both sleeping bags under it. You only have to find the sticks and the rope. It costs 10 sticks and 4 rope (Chris, evening of Jan 1: 6 and 2 was too cheap). Built: the tarps and sleeping bags come out of both packs while your companion is within 30 m
- [x] The look: a classic survivor tent, old and patched. Look at our tent and tarp models first
- [x] More people need more room: build a second tent for two. No bigger one
- [ ] The sleeping bag is their own. It can't be crafted, and you can pick it up whenever you want. You only lose it if you leave it at a place that falls apart. Then you make a makeshift one, or trade for a new one, which is expensive. Built, except losing it and trading for one: nothing falls apart completely yet, and the trader is step 8
- [x] How much rest you get: a real bed all of it and a rested buff, your own sleeping bag about 75 percent, a makeshift one about 50, the bare ground about 25. You can lie down on the ground anywhere. The bedroll we have (6 fiber, 4 rope) becomes the makeshift one. The numbers go into `numbers.ts`
- [x] Every bed you slept in is a place to come back to, and so is your tent. When you die, you pick which one
- [x] No fixed order: somewhere to sleep first or a box first, whatever you need. Both are open from the first minute
- [ ] You can board up and sleep in any house. True for every house you can go into

### 2. Cooking on the fire

- [x] A new campfire has no grate. A cast iron pan sits right in the fire and cooks one thing at a time. The pan is your own: you carry it, and it comes off the fire with the food
- [x] Put a grate on it and it has the four places it has today. A pot takes one of them. The grate comes off an old barbecue in a back yard, you find it and don't craft it. Built: look at a barbecue in a back yard, and then at your fire. A pot needs the grate
- [x] Pots and pans are in kitchens, fishing gear is in garages

### 3. Rain barrel

- [x] You need an empty barrel. They are at the swap meet, in the self storage and behind the gas station. Built: with a spare part for the tap and a cloth it becomes a rain barrel
- [x] It only fills when it rains. **Changed:** rainwater is safe to drink right out of the barrel. River water still has to be boiled, in a pot over a grate, at a camp's fire or on a stove (built). Built: 20 bottles, full after 5 hours of hard rain at the edge of a roof, and a quarter as fast under the open sky. It already fills from the rain in the mod menu
- [ ] It rains on and off, so the barrels fill. Chris said yes in the evening of Jan 1. How it looks: [WEATHER.md](WEATHER.md)

### 4. Drying rack

- [x] Sticks and rope, as in the table below. Raw meat goes bad in about a day, cooked meat in a day or two, dried meat keeps about a week. Cooked meat can go on it too
- [x] It dries more than meat: wet wood into good firewood, hides into rawhide, herbs for medicine. Sap and dry wood make pitch, for torches and to seal the rain barrel. Built: 8 hooks. Meat and fish 8 hours, cooked meat 5, hides a day, boiled rags 3, twice as fast beside a fire, not at all in the rain. Dry firewood burns twice as long. One rawhide makes three ropes. An unsealed barrel holds 12 bottles, a sealed one 20. Torches come later
- [x] One of the two can stay at camp and look after it. Built: "Drying rack" in the companion's menu, under "Where". They hang up meat, fish, hides and boiled rags out of the boxes beside it, and put what is dry back in

### 5. Building together

- [x] Pick it in the crafting menu, place the hologram, and that is the go. You and your companion both throw parts in until it stands. **Built Jan 1, 2027** for everything that stands at a camp, also with a friend. Walls and houses had it already
- [ ] No foundations for now. A camp goes straight on the ground, wherever you want
- [x] **Built Jan 1, 2027.** Your companion puts in what they carry, then gets what is missing: cuts trees, brings logs, stocks up. But they never play the game for you. They start once you have shown what you are doing, for example by placing something

### 6. Playing Wes or Nora

- [ ] Alone, you pick who you play each time, and you can switch to the other one while you play. The one you don't play is the companion
- [ ] They can be in different places: one at camp, one out looting, and you switch between them
- [ ] A friend who joins takes the one you don't play
- [ ] Both stay equally good at everything, as decided

### 7. Learning by looking

- [ ] Some blueprints you learn by going up to something somebody else built, like a rain barrel, a gate or sandbags

### 8. The trader

- [ ] You talk to him by picking a line with a key, as in Doom: Trade, Missions or Talk
- [ ] No cutscene. What he says stands at the top of a small trade window, and you still see the world around it. Your things on the left, his on the right, the trade in the middle
- [ ] What he takes changes with the season. He never sells meat
- [ ] **Yes:** he wants what you make, not what you loot: meat, hides, fish, jars of stew. **Chris:** and what you grow or pick, like berries. So the farm and the hunt are your income
- [ ] **Yes:** what you have put up yourself is worth more than the raw thing: jam, pickles, vegetables in jars
- [ ] **Chris asked how the jars last if you sell them full. Yes, to both:**
  - **He gives you an empty jar back** for every full one, like a deposit
  - **Clay crocks** that you make yourself: clay from the river, burned in a fire pit. Heavy and lumpy, as many as you like, for the stores at home. Glass jars are only found
- [ ] **Yes:** simple missions: clear a house for him, bring him ten hides, go and look at a place. You get what you can't make, like ammunition or seeds
- [ ] His small stash of ammunition, and the trip for his new supply: [WEAPONS.md](WEAPONS.md), "Ammo"
- [ ] He sells the snacks every trader has, and rations
- [ ] Two radios cost one pack of batteries. They run on batteries, and with them Wes and Nora can talk when they are apart
- [ ] Sugar packets can be found. **Idea:** one gives a little energy, like a small soda, and a bag of them trades well

### 9. Food, thirst and the dead

- [ ] Salty snacks like chips and jerky are the food you find most, and they make you thirstier. For real meat you hunt
- [ ] Thirst is slow: about three quarters of a day before it is a problem. Hunger is faster
- [ ] **More from the evening of Jan 1, "The dead" below**
- [ ] The dead stand in clumps in certain places, like Main Street and up north, so you can avoid them. The south-west is off the beaten path and quieter

#### The dead (Chris, evening of Jan 1, 2027)

- [ ] **Yes:** by day they are slow and scattered, at night more of them move. It fits the dark nights
- [ ] **Chris:** many more of them, later. The plan for it is his: 20 at a time until the limit is found
- [ ] **Chris: if you get bitten, you turn into one of them.** **Yes:** you wake up at your bed, and your old body walks around out there as one of the dead, with your things on it. You go and get them back. Today every hit only costs health, and the bag lies where you fell
- [ ] **Idea:** not every hit is a bite, or the first fight would be the end. A bite gives you a fever, and you have about a day to finish what you are doing. With a friend in the game, you can turn while he stands next to you
- [ ] **Chris:** no marker on the map for your things, and none in the world. **A mark on the compass,** and you follow it

### 10. The map

- [ ] With a charged phone you have the whole map. Without it you only see the area around you and where you are. So the trader sells no map
- [ ] Later: redo the phone's GPS locator

### 11. The opening

- [ ] The guided part is short, and then the game is open. It stands in `docs/private/START.md`. Build it when Chris has picked the house it needs

### 12. Hunting, and cutting it up (Chris, evening of Jan 1, 2027)

What becomes of the meat, and the jars: [WILD_FOOD.md](WILD_FOOD.md).

- [ ] **Yes:** what lives here: deer, rabbits, grouse, now and then an elk, and a black bear as the rare dangerous one. Today the game has deer, rabbit, boar and bear, so grouse and elk are new. The boar is not on the list. **Open:** does it go?
- [ ] **Yes:** before you have a bow, you set snares, out of rope and sticks, on a rabbit trail, and look again later. The pistol gets you a deer too, but it is loud and brings the dead
- [x] **Built Jan 1, 2027** (the bellows come with the forge; until then bones make bone meal for the garden, and a kitchen knife is the better blade). **Yes:** you cut an animal up with the hunting knife from the first day. You walk up and hold a key. It gives meat, a hide and bones. A better blade is faster and gets you more. The hide is for the bellows of the forge. **Idea:** a short fade, no close look at it
- [ ] **Yes:** or you bring the whole animal to camp first and waste nothing. Three ways: you drag it, slowly and without running. You make a **travois,** two long poles with a net between them, and pull it behind you, faster. Later it goes in the bed of the pickup

### 13. Night, the phone, and what you may not break (Chris, evening of Jan 1, 2027)

- [ ] **Chris:** nights are really, really dark. No street lights. The moon, a torch, a lantern or a flashlight, or you stay in by the fire
- [ ] **Chris, decided before:** early on a radio with a crank charges the phone (10 in [TWO_LANES.md](TWO_LANES.md)). **Idea:** it lies in an emergency kit at home
- [ ] **Chris:** you can't take apart or use up something the story still needs

### 14. Talked through next, nothing to build yet

- The three ways to live: a camp outdoors, taking over a house, building your own. The camp comes first. More ways to make a camp your own come later

## By hand

| | What | Made of | What it does |
|---|---|---|---|
| [ ] | Rope | 3 fiber | |
| [x] | Basket | 8 sticks, 2 rope | 6 slots (not 8) |
| [ ] | Rough crafting table | 20 sticks, 4 rope | 6 slots of its own. The table we have now becomes the better one for later |
| [ ] | Makeshift sleeping bag (the bedroll we have) | 6 fiber, 4 rope | About half the rest. For when you lost your own sleeping bag, see "Tent and sleep" above |
| [ ] | Tripod | 3 sticks, 1 rope | |
| [x] | Stick crate | 12 sticks, 3 rope | 12 slots |
| [x] | Drying rack | 4 sticks, 2 rope | Near the fire. What it dries stands above, "Drying rack" |
| [ ] | Stone axe, stone pickaxe | 1 stick, 1 stone, 2 rope each | Slow, and they wear out |
| [ ] | Torch | 1 stick, 1 rag | Lit at the fire. Burns a few minutes, and the dead can see it. Pitch for it comes from sap and dry wood |
| [ ] | 2 rags | 1 piece of clothing | |
| [x] | Rough bandage | 2 rags | Boiled and dried rags make a clean one that heals more |
| [x] | Storage rack | 4 logs, 4 rope | Holds 3 full boxes or 6 half boxes, and fits under a normal ceiling |

## At the benches

- [ ] **Woodworking bench,** made at the rough table: 6 logs, 4 rope
- [ ] There: 1 log and a saw make 4 planks. The saw is found in the hardware store, garages and sheds
- [x] **Wood box:** 8 planks and nails, 18 slots. Nails are found

## Found only

- [ ] Metal boxes, all pots and pans, the grate for the campfire, the fire barrel (an old drum, you knock the holes in with a tool)
- [ ] Kitchens have different ones, and not every house has any. The big soup pot is in a restaurant and cooks more at once
- [ ] Mice get into food in stick and wood boxes, not in metal

## Storage

- [x] Every box has a switch: Pull or Don't pull. The crafting table takes what it needs from its own slots and from every Pull box inside the circle
- [ ] The companion has a box of their own, an old wooden footlocker. The table can pull from it. When a friend takes over the companion, the companion's things go in there, and the friend gets back what they had last time
- [ ] Anything you placed: scroll to Pocket or Dismantle. It has to be empty. Pocketed, it goes on the hotbar, and you place it from there. No loading single boxes onto the truck bed

## Wood and stone

- [ ] There is one kind of log: a short, stubby round. It replaces the long log seats. It is a stool, a chopping block or firewood. Put one on another and chop: 4 pieces of firewood, one swing each
- [ ] Skinny trees give only branches. Real trees give rounds by size, a big fir 20 or more. A big boulder gives about 50 stones
- [ ] The size sets how much there is. The tool sets your share and the speed: stone axe, homemade axe, fire axe. The same for stone
- [ ] Rocks, sticks, fiber, bushes and trees come back. So do the dead. What you loot in town does not

## Your body

- [ ] Running drains energy, walking brings it back. The longer you are up, the more of the bar turns red, and energy cannot go above that until you rest. Sitting wins a little back: by the fire the most, then a chair, then the car
- [ ] Soda: about half the thirst of water and a little energy, then a crash that costs more than it gave
- [ ] Thirst and energy drop too fast right at the start. Slow them down on the first day

### Hurt, cold and hot (Chris, evening of Jan 1, 2027)

- [ ] Already a yes from before ([NIGHT_IDEAS.md](NIGHT_IDEAS.md)), now with the rest: a cut bleeds until you put a bandage on it. A sprained ankle from a fall makes you slow until you put a splint on it
- [ ] **Chris: a body temperature.** **Yes:** one bar for warmth. Rain, wind and night pull it down, wet clothes faster. A fire, a roof, dry clothes and hot broth bring it back. Cold costs you energy, very cold costs you health
- [ ] **Yes:** summer is the other way round. Heat makes you thirsty faster, and running in it costs more. **Chris:** so you go down to the river and fish, where it is cooler. Shade and water cool you down
- [ ] **Clothes do a job** (the six that are coming): the rain jacket keeps you dry, boots save your ankle, the cap keeps the rain out of your eyes. **Chris:** gloves are against **blisters.** **Yes:** chop for too long with bare hands and you swing slower until they heal

## Models

- Use the ones we own first: axe_stone, pickaxe_stone, torch, rope, drying-rack, and the camp models in the `ready` folder
- For the big crate (the old job box), the workbench and the footlocker: check what we have and what is free for commercial use. If nothing fits, tell Chris, and he makes them in Meshy
- **When the files are there: Chris's six Meshy clothes** (shirt, rain jacket, jeans, boots, cap, gloves). Once they are in `assets-inbox`, one background agent gets them ready like the bags: about 1,500 triangles, one 512 texture set, real size. The cap gets darker and dirtier, the gloves have to be two, and the white specks on the boots go. No Meshy credits. They are for the slots and the ground

## Written down for later, not built now

- **A forge:** 20 stone, 40 clay, a bellows from planks and a hide or an old tarp, and an anvil you find. It makes the head for the homemade axe (plank handle, head, 2 rope), which you learn by finding the fire axe. Clay comes only from the riverbank and the islands, by hand or faster with a shovel
- A third rope on the stone axe as a grip, for a tiny boost
- A plane drops a trail of flares that leads to a supply box
- More clothes, several for each of the two
- Carrying furniture out of houses to your own place
- The swap meet and the walk through town street by street are in [THE_LIST.md](THE_LIST.md)
