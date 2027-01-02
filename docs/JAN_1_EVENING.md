# The Evening of Jan 1, 2027

*Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md). What Chris decided on the phone from about 5:40 PM on, while his internet was out. Written down by the chat as he talked. Where this disagrees with an older note, this one wins.*

**For the Claude on the laptop:** these are notes, not a job list. Finish what you are doing and go on in your own order ([CAMP_AND_CRAFTING.md](CAMP_AND_CRAFTING.md), "Next, from the top"). Nothing in here gets started until Chris says so. When he does, begin with part 1, it is short.

**Chris** means he said it. **Yes** means Claude suggested it and he said yes. **Idea** means Claude suggested it and he has not said yes.

What is hidden where stands in his private notes. This repo is public. The story is in [STORY_SO_FAR.md](STORY_SO_FAR.md) and [STORY_SIDE_STORIES.md](STORY_SIDE_STORIES.md) until the laptop has moved it to the private folder.

---

## The two big ones

1. **No horde nights.** (Chris: "I don't want to do horde nights. I want to do tower defense. So those are rare in these games.") This replaces "Hordes come every fifth night, and you can call one early" in [DECISIONS.md](DECISIONS.md) and [GAME_DESIGN.md](GAME_DESIGN.md). What comes instead: **the lure tower** (part 4) and **events on the map** (part 5).
2. **The truck becomes "the pickup",** with a new body, and it runs on fuel you make out of corn (parts 2 and 3).

---

## 1. Small changes to what is built

- [ ] **Chris:** the tent is too cheap. 10 sticks and 4 rope, in place of 6 and 2 (`TENT` in `game/src/camp/numbers.ts`)
- [ ] **Chris:** a lot more bushes, everywhere. Nobody has cut anything back for 18 years. Thickest by the woods and the river, overgrown in town. It belongs to the aging, so it comes once the buildings stay put
- [ ] **Chris:** rain gets switched on now, coming and going, so the barrels fill. This replaces "off until September" in [SEASONS.md](SEASONS.md) and [ROADMAP.md](ROADMAP.md)
- [ ] **Chris:** the streaks are much too long. Mostly short flicks, only a few long ones close to you. Claude's number: about half of what it is now (`long` is 0.018 to 0.02 s in `game/src/tryout/rows.ts`), and fainter with distance
- [ ] **Chris:** rain on your own view. Glasses or goggles on: water runs down them like down a windshield. Nothing on: you squint in hard rain. A cap on: water drips off the bill
- [ ] **Chris:** on "Try things out", a switch of its own for falling snow and one for white ground, beside the ones for rain, and the same for other stormy weather. He wants to see snow now, not in November. **Idea:** thunder and lightning, strong wind, fog and a dark sky as switches too, all of them mixable, and one button each for a thunderstorm and a blizzard
- [ ] Footprints, cold and getting stuck in snow wait for November, as planned

## 2. The pickup, and the cars after it

**First only the two trucks.** The El Cajon is the only one that drives, so its insides become the base of every car you will ever drive.

| What | Body | Name in the game |
|---|---|---|
| The one you drive | The small pickup that is under the camper today, without the shell, open bed | **Pickup** |
| The second one | The same small pickup with the camper on it | **EC pickup** |
| After those two | The square wagon, then the square 4x4. The base gets longer for one and higher for the other | as they are |

- [ ] **Chris:** the name El Cajon goes. The old square pickup that stands about in town is a different car and stays as it is
- [ ] **Chris:** other wheels, and less shiny. The worn paint of the parked cars, only milder
- [ ] **Chris:** cars are built out of real pieces, inside and out, that you take off, swap and make better. First on the pickup: both doors, the tires, the battery, the engine, and a fuel tank in the bed right behind the cab, which costs some room for loot
- [ ] **Chris:** the engine is a four-cylinder to start with, made from the parts we have (`engine_*` in `game/public/assets/items`). Bigger ones come later. Mock-up with 26 separate pieces: [motor-parts.js](mockups/motor-parts.js), [picture](pictures/2027-01-01/evening-motor.jpg)
- [ ] **Chris:** you can sleep in the back of either truck. **Idea:** it counts as a bed you wake up in, a little worse than a bed in a house
- [ ] **Chris:** the camper is "a little bare and terrible looking". Mock-up of a better one: [camper.js](mockups/camper.js), and the truck under it, built new panel by panel: [pickup](mockups/pickup) (`body.py` is the shape, `mats.py` the paint, for Blender). Most of the gear in it is ours already. No chrome wheels, plain steel ones

![The pickup](pictures/2027-01-01/evening-pickup.jpg)

![The camper from outside](pictures/2027-01-01/evening-camper-outside.jpg)
![The camper inside](pictures/2027-01-01/evening-camper-inside.jpg)

- [ ] **Chris:** the back of both trucks gets a foot longer (0.305 m), so that Nora (1.72 m) and Wes (1.82 m, `friend/duo.ts`) fit in the bed. In the first mock-up it was 1.54 m, now it is 1.85 m. The rear axle moves back by about half of that
- [ ] **Chris:** the truck looks too much like a drawing. It needs the small real things: gaps between the panels, rubber round the windows, chrome trim, real mirrors and handles, tires with tread, and wear where it really happens
- [ ] **Chris:** PICKUP stands across the tailgate, giant, **stamped into the metal** and not painted on, and nothing else is written there. On both trucks
- [ ] **Chris:** everything on the camper works, it is not decoration:
  - **The roof:** you put things on the rack and take them off again
  - **The traction boards** on the left side: you take them off and use them when the truck is stuck
  - **The tube** on the right side is an awning: it rolls out
  - **The drawers and the shelf** inside: you open them and keep things in them
- Found while drawing it: the drawers have to sit higher than the bedding, or they run into the sleeping bags. In the second mock-up the counter is 36 cm over the bed and the drawers start at 20 cm
- The mock-ups are far too heavy for the game as they are. Take the shape and the layout, not the triangles
- [ ] **Chris:** a few models we own and don't use should stand in the world: the lifted blue pickup, the rusty blue pickup, the burned-out pickup. Not the farm things and not the boxy ones. They are one solid body with loose wheels, 42,000 to 60,000 triangles, so: slim them first, take badges off, and then they are parked cars you can take tires from
- The tow trucks are off the list for now
- All the cars, ours and free ones, in one place: [VEHICLES.md](VEHICLES.md)

## 3. Corn, the still and the farm

- **Settled by Chris, again:** the pickup runs on corn fuel only, because it forces you to farm. Propane is for the generator. As in [NIGHT_IDEAS.md](NIGHT_IDEAS.md): you find a little fuel, never enough
- [ ] **Chris:** the farm is behind the home house, where the trees begin. **Yes:** you clear a patch there, the logs go into building, and the still stands at the edge, between the corn and the garage
- [ ] **Chris:** more than one still, so you can fuel up in more than one place. **Yes:** the big one at home, and cans for the road
- [ ] **Chris:** fuel cans are rare. They lie in many places, but far apart, and you start with very little. **No trader sells one.** They are empty: old gas is dead
- [ ] **Chris:** the first can stands in the garage at home, next to a lawn mower
- [ ] **Chris:** you take the mower apart, and its small motor is good for more than one thing. First of all for the lure tower (part 4). **Idea:** also a pump from the pond to the garden, and a mill for the corn. There is one mower, so you choose what it does right now

### Water for it

- [ ] **Chris:** the small pond south of the highway fills up from rain and melting snow, and goes down over the summer and when you water from it. Not safe to drink, good for the garden. It needs a water level of its own: today all water is one fixed sheet (`land/world/water-sheet.ts`). **Idea:** grates in the streets, only to look at, and a slider for the pond on "Try things out"
- [ ] **Chris:** you haul water, more each time: 5-gallon jugs, barrels in the truck, and late in the game a tank truck
- [ ] **Chris:** watering stops being a chore once you find the right tool: pipes from the barrels or the pond to the garden, later sprinklers. No running water in town

## 4. The lure tower: our tower defense

**Chris's idea, and it takes the place of the horde night.**

1. You build a **tripod** (3 sticks and 1 rope, in the first crafts already) and put the **mower motor** on top
2. You fill it up and start it. It is loud, and **the dead go for the noise,** not for you
3. **One tank is the whole fight.** You don't refill it. When it runs dry and the motor is still standing, you have made it
4. **They can break it.** If nobody pays attention, they stand there until it is broken, and then you build a new one
5. What you build around it is the tower defense: the place, the walls, the traps

- [ ] **Chris:** in every town the trader asks for it. It is how they get rid of the dead in their town, and there is something in it for you
- [ ] **Chris: afterwards the town is quiet.** The day after there is nobody. The next day one or two. Then clearly more every day. **Idea:** full again after about a week
- [ ] **Chris: and the animals come back.** You see the difference: three deer where there was one. **Yes:** they get fewer again as the dead return, so the animals tell you how long you still have
- [ ] **Idea:** the birds go quiet before a lot of the dead gather. No message and no meter

**To settle before anybody builds it:**

- What becomes of the house they walk through, with the open door and the generator as its heart? Claude's suggestion: it stays, and the motor is what stands in the middle of it
- The fifth-night horde is in the game today. Claude's suggestion: it stays until the tower works, then it goes
- [DEMO.md](DEMO.md) ends after the first horde on night 5. It needs another ending, for example the first lure tower

## 5. Events on the map

- [ ] **Chris:** about every 21 days something goes off somewhere on the map, all by itself. The noise pulls a horde there, and you go in and turn it off. It has nothing to do with a person, it just happens
- [ ] **Chris:** emergency alarms, at the airfield, at the dam, and in other places. **The airfield comes first, only that one.** More kinds of events follow. **Idea:** each alarm is turned off in its own way, and some need a tool you have to find first
- It fits what is planned: the dam warning siren (49 in [THE_LIST.md](THE_LIST.md)) and [WORLD_EVENTS.md](WORLD_EVENTS.md)

### Where the power comes from after 18 years (Chris asked, looked up)

- **The panels still work.** They lose [about half a percent a year](https://www.nrel.gov/state-local-tribal/blog/posts/stat-faqs-part2-lifetime-of-pv-panels.html), so about nine tenths are left
- **The batteries do not.** Lead ones last [3 to 5 years, the best lithium ones 10 to 15](https://www.jackery.com/blogs/knowledge/how-long-do-solar-batteries-last-lifespan-replacement). So the alarm at the airfield goes off **by day, when the sun is on the panels,** and dies down in the evening. If you want power there at night, you bring a battery. That is Chris's own thought: "Maybe they need a battery to start charging"
- **The dam does not run by itself.** The manager of the Hoover Dam says [the filters clog and the unit shuts down](https://www.power-technology.com/features/hoover-dam-maintenance-covid-19-hydro-generation-lake-mead-climate-change-post-apocalypse/) when nobody is there. So it stands still until you start it, and an alarm there needs a reason of its own

### Places with power

- [ ] **Chris:** the tower at the airfield. You go up, flip a switch, and there is a place to charge your phone. You hang out up there and listen to the radio
- [ ] **Chris:** the radio only listens. There is no microphone. Voices and bits of talk, nobody you can answer. **Yes:** a handset much later
- [ ] **Chris:** the dam. You flip a switch, the gates open and a generator starts, and you can charge your phone there as well

## 6. The companion

- [ ] **Yes:** they do small, obvious things by themselves: feed the fire, pick up what you walked past, watch your back while you search. Never the big ones: crafting, leaving camp. Those are your call
- [ ] **Chris:** when you place something to build, they put in what they carry

## 7. Places to add, and things to find

- [ ] **Chris:** a sheriff station. It is a building of its own and it is missing on the map (number 12 has the sheriff inside the town hall)
- [ ] **Chris:** a pawn shop, as a new building. The video store, the laundromat and the pizza place in the strip mall stay
- [ ] **Chris:** a hunting cabin at the end of the dirt road that leads away from number 31
- [ ] **Chris:** every bigger place has one special thing of its own. Everybody who plays can find it once, and there is no second one. You can craft something like it, one step worse. The list is private
- [ ] **Chris:** some places are locked, and you work your way up to them: bolt cutters, then a lockpick, then a grinder, which is loud
- [ ] **Chris:** balls lie about, and you can pick them up and throw them
- **Chris:** forget everything outside of this town for now. It is the only map there is

## 8. Hunting and cooking

- [ ] **Yes:** what lives here: deer, rabbits, grouse, now and then an elk, and a black bear as the rare dangerous one. Today the game has deer, rabbit, boar and bear, so grouse and elk are new. The boar is not on the list. **Open:** does it go?
- [ ] **Yes:** before you have a bow, you set snares, out of rope and sticks, on a rabbit trail, and look again later. The pistol gets you a deer too, but it is loud and brings the dead
- [ ] **Yes:** you cut an animal up with the hunting knife from the first day. You walk up and hold a key. It gives meat, a hide and bones. A better blade is faster and gets you more. The hide is for the bellows of the forge. **Idea:** a short fade, no close look at it
- [ ] **Yes:** or you bring the whole animal to camp first and waste nothing. Three ways: you drag it, slowly and without running. You make a **travois,** two long poles with a net between them, and pull it behind you, faster. Later it goes in the bed of the pickup
- [ ] **Chris: what becomes of cooked meat you have too much of.** Cooked meat and water make **broth.** With vegetables it is **vegetable broth.** With potatoes and carrots it is **stew.** **Yes:** broth is boiled, so it is safe, and it helps against thirst as well. **Idea:** meat that is past saving is bait for snares and fishing
- [ ] **Chris asked if cooked meat can go on the drying rack.** On the phone the chat said no. **That was wrong, it can:** the USDA even tells you [to heat the meat first and dry it after](https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/meat-fish/jerky). So leftovers have two ways: the pot or the rack
- [ ] How long it keeps: raw about a day, cooked a day or two, dried about a week

### Jars

- [ ] **Chris:** you put food up in jars. A jar is a jar with its lid on it, for good: fill it, eat it, wash it, fill it again. **No separate lids,** nothing to trade for and nothing to make. How many jars you have found is the limit
- [ ] **Chris:** a **jar crate,** like a milk crate. It fits on shelves like the boxes do, at home and in the camper, and in the bed of the truck. **Idea:** it holds twelve

## 9. The garden and the greenhouse

- [ ] **Yes:** the first four crops are corn, potatoes, carrots and beans. Seeds lie in sheds and in the hardware store, **Chris:** and everywhere else you can salvage them
- [ ] **Yes:** you keep seed from your own harvest: a few potatoes, some dried cobs. So a garden that runs feeds itself
- [ ] **Chris:** more than one harvest in a season, or it is not worth it. **Yes:** beans and carrots two or three, potatoes two, corn one big one. **Idea:** three to five days to grow, water every day, a day without it slows it down. Today dry soil only makes it wait and nothing dies (`farm/garden.ts`)
- [ ] **Chris:** you farm right in the ground too, not only in the boxes, as in Open Most Days: **hoe, plant, water,** row by row, and you can dig in certain spots. **Take that code as it is,** with its watering. It becomes our own copy, so a change here breaks nothing there. Our `farm/garden.ts` came from there already, made much smaller
- [ ] **Yes:** boxes by the house for the small things, rows in the field behind it. A watering can first, then hoses and pipes
- [ ] **Chris: hydroponics, in a building of its own.** It has places to put things in, like the page where you put on clothes: a barrel you found goes in, then the next one. Every barrel makes it run longer without you, and every barrel in there is one you don't have for cooking water. **Yes:** a pump and a solar panel go in the same way
- [ ] **Yes:** what grows in it: lettuce, herbs, tomatoes, peppers, strawberries. What grows underground stays in the ground. It fits step 8 and 9 in [POWER_AND_WATER.md](POWER_AND_WATER.md)

## 10. A second place: the river camp

- [ ] **Chris:** you can build and hold more than one place. Down at the lower river by the kayak launch (40): a little house, a dock to fish from, and your things down there. It is far from home, all the way across the map by the highway, so it is worth staying a few days
- **Chris:** it is the test for having several bases, before other towns open
- [ ] **Idea:** trout all year, salmon only in the fall

## 11. Night, the phone, and what you may not break

- [ ] **Chris:** nights are really, really dark. No street lights. The moon, a torch, a lantern or a flashlight, or you stay in by the fire
- [ ] **Chris, decided before:** early on a radio with a crank charges the phone (10 in [TWO_LANES.md](TWO_LANES.md)). **Idea:** it lies in an emergency kit at home
- [ ] **Chris:** you can't take apart or use up something the story still needs

## 12. The open world: the dead, the trader, your body

### The dead

- [ ] **Yes:** by day they are slow and scattered, at night more of them move. It fits the dark nights
- [ ] **Chris:** many more of them, later. The plan for it is his: 20 at a time until the limit is found
- [ ] **Chris: if you get bitten, you turn into one of them.** **Yes:** you wake up at your bed, and your old body walks around out there as one of the dead, with your things on it. You go and get them back. Today every hit only costs health, and the bag lies where you fell
- [ ] **Idea:** not every hit is a bite, or the first fight would be the end. A bite gives you a fever, and you have about a day to finish what you are doing. With a friend in the game, you can turn while he stands next to you
- [ ] **Chris:** no marker on the map for your things, and none in the world. **A mark on the compass,** and you follow it

### What the trader takes

- [ ] **Yes:** he wants what you make, not what you loot: meat, hides, fish, jars of stew. **Chris:** and what you grow or pick, like berries. So the farm and the hunt are your income
- [ ] **Yes:** what you have put up yourself is worth more than the raw thing: jam, pickles, vegetables in jars
- [ ] **Chris asked how the jars last if you sell them full. Yes, to both:**
  - **He gives you an empty jar back** for every full one, like a deposit
  - **Clay crocks** that you make yourself: clay from the river, burned in a fire pit. Heavy and lumpy, as many as you like, for the stores at home. Glass jars are only found
- [ ] **Yes:** simple missions: clear a house for him, bring him ten hides, go and look at a place. You get what you can't make, like ammunition or seeds

### Ammunition, and what Concrete is for

- [ ] **Chris:** you find some around town, and that is basically it. The trader has a very small stash, one or two magazines. Buy him out, and he tells you: he won't have any for a while, but they have some in Rockport
- [ ] **Chris:** that is a mission too: you bring back his new supply. **Yes:** a crate you pick up in Rockport, and then he has stock again. So it is your first trip out and a reason to come home
- [ ] **Chris:** somebody in Rockport sells ammunition. It is the first place you go to after Concrete
- **Chris, what Concrete is:** home base. You set up here, and you learn to fight with what you hold in your hand. All the melee weapons are here. When you have done all you can, you are ready for the next place
- It goes with "Concrete first" in [DECISIONS.md](DECISIONS.md): Rockport stays on hold, so the trip comes later. Until then the trader only says the line
- **Open:** the pump shotgun, the sawed-off and the hunting rifle lie in Concrete today. Do they stay?

### Hurt, cold and hot

- [ ] Already a yes from before ([NIGHT_IDEAS.md](NIGHT_IDEAS.md)), now with the rest: a cut bleeds until you put a bandage on it. A sprained ankle from a fall makes you slow until you put a splint on it
- [ ] **Chris: a body temperature.** **Yes:** one bar for warmth. Rain, wind and night pull it down, wet clothes faster. A fire, a roof, dry clothes and hot broth bring it back. Cold costs you energy, very cold costs you health
- [ ] **Yes:** summer is the other way round. Heat makes you thirsty faster, and running in it costs more. **Chris:** so you go down to the river and fish, where it is cooler. Shade and water cool you down
- [ ] **Clothes do a job** (the six that are coming): the rain jacket keeps you dry, boots save your ankle, the cap keeps the rain out of your eyes. **Chris:** gloves are against **blisters.** **Yes:** chop for too long with bare hands and you swing slower until they heal
- [ ] **Chris, for the river camp (part 10):** the dock has a roof, so you can sit there. **Yes:** a bench under it, and sitting on it is a short rest

## Still open

- The boar: does it stay, now that Chris has said what lives here?
- The bite: does every hit turn you, or only some? And how long do you have?
- The guns that lie in Concrete today: do they stay?
- **Parked by Chris:** the trader with the barge. She is out for now and kept for later
- The questions under the lure tower

## Where it goes in the year

Claude's sorting, as agreed in [ROADMAP.md](ROADMAP.md). It is not on the page at `/roadmap` yet. Whoever takes this file puts it there.

| When | What |
|---|---|
| January | Tent, rain, the weather switches, the pickup body, dark nights, snares, the travois, broth and stew |
| February | Sheriff station, pawn shop, cabin, the pond |
| May, roads and wheels | Pieces you swap, the camper, the wagon and the 4x4, fuel cans |
| June, grow it | The clearing, rows in the ground, corn, the still, pipes to the garden, the river camp |
| August, something is out there | The lure tower, the quiet town and the animals, the airfield alarm |
| With the trader, step 8 in [CAMP_AND_CRAFTING.md](CAMP_AND_CRAFTING.md) | What he takes, jars back, his small stash, simple missions |
| With the dead, 20 at a time | Day and night, the bite, the mark on the compass |
| With cold and wet clothes, where they stand on the roadmap | Warmth, heat, cuts and sprains, clothes that do a job |
| October, getting ready | Jars and the jar crate, clay crocks, the greenhouse |
| 2028 | The dam, the handset for the radio |
