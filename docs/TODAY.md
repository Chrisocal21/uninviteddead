# Today

## Tonight, Jan 1

In this order. Nothing goes live without Chris's yes.

- [x] 1. The drying rack: meat, fish, cooked meat, hides, boiled rags (medium)
- [x] 2. Your companion gathers, helps you build, and brings the meat to the rack (large)
- [x] 3. Cutting up an animal: meat, a hide and bones, faster with a better blade (medium)
- [x] 4. Boil river water in a pot you can see, on a grate and on a stove (large). The wood stove you build takes it and burns branches. The old gas stoves in the houses get propane, once Chris says go (his yes, 9:59 PM)
- [x] 5. In between: the tent costs 10 sticks and 4 rope (small)
- [x] On the side (one helper, branch `wip/farm`): the farm (large)
  - [x] Seeds from every harvest
  - [x] Build your own planter box
  - [x] Seeds from wild plants, and four new wild plants
  - [x] Every plant has a use: broth, salad, yarrow bandage

**Then, from 10:08 PM: the animals.** Parts 5 to 10 of [JAN_1_LATE.md](JAN_1_LATE.md). One after the other, pushed after each.

- [x] 1. Deer and rabbits on all of the land, near the start too (medium). A rabbit within 300 m and a deer within 450 m of wherever you can walk
- [x] 2. Real parts instead of "raw meat": legs, ribs, steaks, whole rabbit, pelt, antlers, each with its grip points (large). The real models are in, see 5.
- [x] 3. Where you hit counts, and following a hurt deer from spot to spot (large)
- [x] 4. Snares for rabbits (medium)
- [x] 5. Chris's real models in the place of the simple shapes: leg, ribs, skinned rabbit, pelt (medium). True size, no holes, 1,500 triangles at most. Ribs and a whole rabbit now take two places on the grate, as the leg does; in a pan a rabbit takes one

**Then, from 10:40 PM: food for roughing it.** Part 11 of JAN_1_LATE.md on the branch `notes`. One after the other, pushed after each.

- [x] F1. Fat, tallow, salt, pepper, cornmeal, fir tips, and vegetables, berries and corn on the drying rack (medium)
- [x] F2. Camp salt, stew mix and sausage (medium)
- [x] F3. Food that keeps: pemmican, salted jerky, dry sausage, hardtack, parched corn, trail mix (medium)
- [x] F4. Hot food: bone broth and the new camp stew, then nine more (large)
- [ ] F5. A look of its own for every finished food, and a bowl that shows what went in (large)
- [ ] F6. Candle and greased blade (small)

## Tomorrow, Jan 2

Suggested by Claude. **Chris:** nothing here starts before your yes.

1. Look at everything of today in the game and measure the speed (medium). **Chris:** needs your GO, about 15 minutes
2. Rain on, coming and going, with much shorter streaks (small)
3. Switches to try snow, white ground and storms (medium)
4. Rain on your own view: goggles, a cap, squinting (medium)
5. Torch, tripod and rough crafting table, the first crafts that are still missing (medium)
6. The log: one short round for a stool, a chopping block and firewood (medium)
7. Snares, and dragging an animal home (medium)
8. Play Wes or Nora, and switch between them (large)
9. Learn a blueprint by looking at something somebody built (small)
10. The trader (large). **Chris:** the neighbor's house for the opening is still yours to pick

### Waits for Chris's word, don't start

From [JAN_1_LATE.md](JAN_1_LATE.md), where every step is written out.

- [ ] **The start corner** (large): finish the west half, redo the 24 houses in the east, go down every street. Chris: the next couple of days
- [ ] **The farmers market** (medium): that is what it is, not a swap meet. New name everywhere, letter T in "Go to" too, and other things on the stalls. Part of the start corner
- [ ] **Two doors that open** (large, an idea): the store, and the house at the end of the short dirt road
- [ ] **Small jobs for hunting and fishing** (small each, ideas): clean the fish and bait first, then fat, a sharp knife, scraping the hide, plucking a bird, following a wounded animal, hooks and needles out of bones
- [ ] **Propane for the old gas stoves** (medium): a small tank off a grill, and some of them are empty. Electric stoves stay dead
- [ ] **From Chris, as a joke:** hit the dead with a deer leg. Weak, breaks fast, and the meat is gone
- [ ] **Ideas without his yes:** deer smell you when the wind is at your back, tracks in the mud, a bow you make yourself

# What was written for Dec 31, 2026

*Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md). Written by the chat at 7:30 AM from what Chris said on the phone this morning.*

**From 11:45 AM on: Chris is home and the laptop runs again.** Everything from this morning is merged, tested (1,670 tests, build) and looked at in the game once: it is on `day/dec-31`, together with the chat's rain (switched off), the deer you carry and the crafting table. **Start with the next section.** What stands under "The rules for today" still counts, except the clock times: those were for this morning.

**When Chris says go again: first "Make the usage last" in [RULES.md](RULES.md).** Setting: **High**, ask him if he changed it before you start. Two lanes: one on the bigger ground and the school, one on the buildings (church, then silos).

## STOP CLEANLY (Chris, 3:13 PM)

"Get everything to complete what it's on right now, that way it doesn't break anything, and we can push everything." So: each lane finishes only the step it is in, type check and tests, commit, push. Half a step that would break something goes on its own branch with "unfinished" in the first line. Write into the day log where each lane stops and what comes next. Then stop, and start no new building until Chris says go. **Pushed means saved on GitHub, on the branches. Nothing goes on `main`, nothing goes live.**

Where the chat stopped at 3:15 PM:

- `wip/together` (`6ac4de6`): the live state, dropping things and the new sound in one. 1,793 tests, types and build are good. Played once: a new game starts, you walk, no errors. **Still to look at in there:** dropping and picking up, a full pack, falling car parts, doors, an old save. Each of the two was looked at alone before
- `wip/sound` (`996bb94`): waits for Chris's ears ([LISTEN.md](LISTEN.md))
- Everything else of the chat is pushed. Its unfinished branches: `wip/truck-find`, `wip/arch-bridge`, `wip/human-falls`

Where the laptop stopped at 3:22 PM. Everything is on GitHub, nothing on `main`:

- `day/dec-31`: the live state, the aged town, and every place with a size of its own (first step of the bigger map). 1,889 tests, types and build are good, looked at in the game. **Measured at 6:30 PM, cleared up:** the first step of the map costs nothing. All of today's branch is about 2 frames slower than what is live ([SPEED_LOG.md](SPEED_LOG.md))
- `wip/map` (`5291094`, unfinished, **do not merge yet**): the bare land out to 2,752 m is baked, 1.26 MB of download. Two tests are red (the gate to Rockport still stands at the old edge; the test of the old land does not know the bigger one). Making the land takes twice as long. The ring has no streets and houses yet, and nobody has seen it in the game
- `wip/real-1` (`491a647`, unfinished): church on the hill has shape and edges, only seen in a quick drawing. Town hall, church on Main Street, ball field (off) and silos have a first version each. First thing: merge `day/dec-31` into it
- `wip/real-2` (`eebf094`, unfinished): high school, shape only. The floor over the road is two feet taller, the rock and the stairs from below stand. Needs its look in the game, then passes 2 to 5. The doors at the top of the stairs are shut, there are no rooms behind them yet. **Careful:** `facade.ts`, `station.ts` and `fronts.ts` load each other in a ring; if `facade.ts` comes first, it crashes ("shaded is not a function"). The school loads `fronts.ts` first, but the game was not started since that merge
- `wip/bell` (unfinished): only the sound of the bell, nothing rings it. `wip/alders`: as it was

**When it goes on, two lanes:** one on `wip/map` and the school, one on the church on the hill, then the silos. Where each place really stands: [REAL_PLACES.md](REAL_PLACES.md), "The real spots, measured".

## START HERE, laptop: what came in since your last look

**Chris only ever pastes one sentence: "Fetch notes and read the top of docs/TODAY.md."** Everything new stands here, newest first. Read it, take what is not ticked yet, write in your day log which lines you have. Reading it twice does no harm.

- [x] **Jan 1, 2027, 7:45 PM. Chris's evening on the phone: [JAN_1_EVENING.md](JAN_1_EVENING.md).** Sorted into its files on Jan 1 in the evening. What gets built of it stands at the top of this file
- [ ] **3:15 PM. First of all: Chris wants to hear the new sound now.** Start it for him: [LISTEN.md](LISTEN.md) *(started at 3:20 PM on port 5190 from `wip/sound`, comes up without errors, waits for his ears)*
- [x] **After every building: fetch `notes` again by yourself and look here.** Then Chris does not have to paste anything *(the laptop now looks every 20 seconds by itself while it runs, since 3:10 PM)*
- [ ] **3:07 PM. Ducts, vents and the boxes on the roof,** part of pass 4 in every bigger building: "Five passes" in [THE_LIST.md](THE_LIST.md)
- [ ] **3:05 PM. The river opens and closes ways:** [THE_LIST.md](THE_LIST.md), end of "River, dam and hills". Not now. Only keep the banks of the Baker River free when the ground gets bigger
- [ ] **3:03 PM. The bell** in the church on the hill, and the things your friend should not touch: number 17, and [SMALL_THINGS.md](SMALL_THINGS.md). For now only hang a bell and a rope in the tower
- [ ] **3:02 PM. The church on the hill,** what it still needs: number 17 *(taken 3:06 PM, lane 2, first of all)*
- [ ] **3:00 PM. Five passes for every building,** one picture at the end: "Five passes" in [THE_LIST.md](THE_LIST.md) *(taken 3:06 PM, lanes 2 and 3)*
- [ ] **3:00 PM. The silos,** what they still need: number 9 *(taken 3:06 PM, lane 2, after the church)*
- [ ] **2:52 PM. The high school:** the part above the road goes up a little, the road and the opening under it stay: number 1 *(taken 2:56 PM, lane 3)*
- [ ] **2:50 PM. The trail:** what belongs in Concrete already, posters, papers on the poles, locked doors: [THE_TRAIL.md](THE_TRAIL.md), part 5. After the buildings stand
- [x] **2:32 PM. The state of today is live.** Merge `main` (`628049c`) into `day/dec-31` and into the lanes *(in `day/dec-31` since 3:00 PM, 1,889 tests, looked at in the game; each lane takes it at its next stop)*

## NOW (Chris, 1:49 PM): stop the green and the wear, put in the real places first

**Chris:** pause the moss, the ground and all of that, "because we're gonna end up having to do it all over again if there's certain buildings that change." First what is missing in town, then the eighteen years run over all of it.

**2:32 PM: the state of today is live** (`main` = `628049c`: empty shelves, sleeping, fire hall, crafting, deer). **First thing now: merge `main` into `day/dec-31`,** and from there into the lanes, so that nobody builds on the old one. `day/dec-31` itself does not go live without a new yes from Chris.

**All 47 places as a list to tick off: [THE_LIST.md](THE_LIST.md).**

**For the Claude on the laptop, in this order:**

1. **Stop cleanly.** Each lane finishes only the step it is in (at most 15 minutes), so that nothing is half done. Type check, tests, commit, push, merge into `day/dec-31`. What is built stays in, nothing gets thrown away or undone. Tick what is done in the list of quick wins, and write one line for each open one: where it stops.
2. **Then all three lanes on the real places,** each on a new branch from `day/dec-31`:

| Lane | Branch | What |
|---|---|---|
| 1 | `wip/map` | **The map gets bigger.** The high school, the football field, the airfield and the dam are not on our map today, they lie just past its edge (table below). Same middle, so every place, house and old save stays exactly where it is, only the edge moves out: from 1,600 m to **2,700 m** across. Same way as before (`tools/map/fetch.py`, `bake.py`). While it is downloading anyway, fetch the rest once: tree tops, what grows where, river, weather ([REAL_VALLEY.md](REAL_VALLEY.md), "For whoever fetches it"). Move the road out to Rockport and the edge of the world with it. **Measure first:** memory, download size and frames before and after. More than 3 frames or 5 MB: use a coarser grid for the new outer ring, and tell Chris |
| 2 | `wip/real-1` | **What belongs on the map we have,** one at a time, each with real pictures first: the **cement silos** and the old office building of the plant, *(found at 2:08 PM: both stand 50 to 100 m past the west edge, so they are built as a thing of their own and go in with the bigger map)* the **town hall** (the wooden schoolhouse of 1908, with the sheriff's office), the **two churches**, the **ball field on Main Street** (backstop, dugouts, shed, small stand), the front of the **theater** |
| 3 | `wip/real-2` | **The school,** built as a thing of its own, so that it does not have to wait for lane 1: the high school **with the road running under it**, the gym, the **football field with track, stands, scoreboard and floodlights**. Then the **airfield** with its hangars. They go in their real places as soon as `wip/map` is merged. **A way in from below (Chris, 1:53 PM, looking at the real one):** "You could potentially walk up into them and maybe even get into the school that way." As Claude understands it, the way up from the road underneath: you stand in the dark under the building, and stairs lead up into it. Look at the real pictures for where they are. "That way you can just park under there, go in, loot the school, and leave." So **the truck has to fit under it and stand there** with room to walk around it and load, and the stairs are a few steps away. A few cars may stand there already, never so that they block it. What it costs: an engine is loud in there, so the dead hear you come, and there are two open ends. Leave the truck pointing out |

   **And whoever has to wait for a download builds the time lapse** ([TIME_LAPSE.md](TIME_LAPSE.md), Chris, 2:13 PM): one camera that never moves, one picture for each year from 2019 to 2037. It is only a tool and changes nothing in the game. The same file says what every material looks like after eighteen years (torn cotton on the washing line is wrong), and has a walk past 15 real things in town. **"In my game, the little things are everything."**

3. **Then the eighteen years go on,** where they stopped, and over the new places as well: alders, the flood, layers ([CALENDAR_OF_18_YEARS.md](CALENDAR_OF_18_YEARS.md)).

**Every new building:** clean version first (`age` 0), wear only through `age.ts`, so the moss and the cracks come by themselves. Real picture next to ours before it counts as done (Wikimedia Commons has a category "Concrete, Washington" with the school, the silos, the town hall and more; license on each file's own page). No real names on signs. Good for something in the game, not only scenery. Pictures on the page while it is being built (`tools/show.mjs`).

### What Chris found on the map himself (1:55 to 2:02 PM)

- **The high school AND the elementary school.** Both go in (yes). The middle school stands right beside the high school. Lane 3: high school first, the elementary one after it, simpler.
- **The school has several ways in.** In the little passage under it you get up to the classrooms. At the top, on the side of the street to the airfield, there are entrances as well. So one way in, another way out.
- **The airfield is right there,** at the end of the same street. "We're gonna have to add that."
- **An RV park** (Chris saw it on the map). Look for it in the aerial photo inside the bigger square. If it lies outside, it goes to the nearest flat place by the river.
- **The old bridge is where you start,** and it stays that way.

### What else is really there. **Chris, 2:11 PM: "Literally, I want everything. I want so much more."** So: all of it

| What is real | What it is good for |
|---|---|
| **The airfield had a museum of old airplanes** in [six hangars, with 35 of them](https://www.inkl.com/news/where-a-golden-age-of-wings-lives-on), wood, cloth and steel tubes. Each summer a fly-in, [people camped in tents along the runway](https://www.parentmap.com/calendar/51515) | Hangars are the biggest dry rooms in the valley: a home for the truck, a workshop, a place to hold. Airplane cloth, wire, tools, a windsock. A few planes left, and one that somebody tried to get ready. **None of them flies** |
| **RV park** | Every RV is a tiny house: a bed, a kitchen, a water tank and **a propane tank, which is what our generator runs on.** The tidiest loot in the game, and the tightest rooms to fight in |
| **The power plant below the dam,** and the visitor house with a [fish trap in the river](https://www.aaa.com/travelinfo/wa/concrete/attractions/puget-sound-energy-plant-and-visitors-center-501493.html) | The turbine Chris wants to turn again. The fish trap still works and fills up by itself when the salmon run |
| **A cable way for limestone** from the quarry over the valley to the plant. [You could see the cables from the old bridge](https://revisitwa.org/waypoint/concrete/) | Rusted buckets hanging over the river. A landmark at the very first step into the game |
| **The house of the newspaper on Main Street was a garage for Model Ts,** [with a gas pump in front](https://www.Wikipedia.org/wiki/Concrete,_Washington) | The last front page, still in the press. The old pump out front |
| **A bear carved out of a huge old log,** [on Main Street](https://www.hmdb.org/m.asp?m=116620), and a carved welcome sign | You know at once which town it is. Our own bear, not a copy of that one |
| **Library** | Books that teach, the quietest room in town |
| **The school garden** (Chris found it on the map, "100%"). The real one has [gardens and a greenhouse](https://carrot-bronze-bld8.squarespace.com/blog/5-friday-apr-25-concrete-farm-to-school), and students sold what they grew at the market on Saturdays | Everything went wild for eighteen years and planted itself: potatoes, beans, berries, apple trees. A greenhouse with half its panes, seeds in tins, tools in a shed. **The best place in the valley to start growing food** |
| **The ruins of the first cement plant** on the east side of the river, [closed in 1919](https://www.historylink.org/file/22802), full of graffiti. It was a ruin a hundred years before anything happened | The biggest dark place in town. Halls without a roof, trees in them, tunnels for the belts, a tower with a view. Here the strongest of the dead, and the best thing to find. **Chris found it on the map (2:26 PM): it is so deep in the trees that you barely see it from the road, and he likes exactly that.** So no path and no sign: you push through the trees and suddenly stand in front of it. From far away only the top of the tower |
| **The old hospital** on the east side, [two floors, from about 1909](https://www.historylink.org/file/22802), the doctor lived upstairs. **It still stands: [since a rebuild in 1929 it looks like a mansion, and today it is a church](https://www.concreteheritagemuseum.org/uploads/2/2/3/4/22348866/tour__walking__brochure_text_2022_edition_12-2-22.pdf)** | Medicine for whoever dares. Invented inside, and with respect |
| **Eleven saloons,** and in 1916 alcohol was forbidden here, [so they became pool halls and cigar rooms](https://www.historylink.org/file/22802) | **A hidden cellar below the tavern,** with a door behind a shelf. Moonshine, and a tunnel to the next house (invented) |
| **An old hotel and the hall of a lodge** on Main Street | A corridor with twelve doors. Behind one of them somebody lived for years |
| **The railroad ran down Main Street.** The rails are gone, and it is a [trail of 22 miles down the valley](https://issuu.com/guycorp/docs/sg_final23web/s/29302322) today | The quiet way out of town: no cars, few of the dead, not wide enough for the truck. The way the people went on foot, so their traces are there |
| **The churches** (Chris, 2:21 PM: "obviously the churches"). The tour names six of them in this small town: built of logs, on a hill, in an old lodge hall, in the old hospital | Each one good for something else. The bell on the hill calls every one of the dead in town, wherever you want them to be. The one with a banquet room downstairs: long tables, a big kitchen, and people lived there for years |
| **The laundromat** (Chris: "bring their generator to and use it, would that be possible?") | **Yes.** The shop is open in the game already. Real [washers with a coin slot run on a normal 120 volt plug, and so do the dryers that burn gas](https://argo.webstaurantstore.com/crossover-3-5-cu-ft-washer-and-7-cu-ft-gascoin/865GASCOINCOMBO.html), some can be changed over to propane. So one generator and one bottle of propane run both. **What is missing is water:** the pipes are dry. Generator, pump, hose to the river or to rain barrels, then one machine runs ([POWER_AND_WATER.md](POWER_AND_WATER.md), yes from Chris). What for: dry clothes in winter in minutes instead of a night, clean ones so that animals smell you later. And the generator is loud, with a glass front to the street |
| **The museum of the loggers** (39, 207), with [a bunkhouse, a cook shack, a blacksmith's shop and old logging tools](https://www.concreteheritagemuseum.org/exhibits.html) | Tools that need no power: two-man saw, axes, an anvil with bellows. The only place where you learn to forge |
| **Lake Shannon above the dam,** with a boat ramp and a lookout. Once somebody [rented out about fifty boats there](https://www.historylink.org/file/22802) | With the bigger map: a boat, fishing, and the view down on the whole town |
| **The park at the silos:** [skate park, playground, basketball court, water playground](https://concrete-wa.com/our-area/top-sites/), bus stop | The dead walk down into the skate bowl and do not get out again |
| **The market on Saturdays,** the only grocery store for miles, the post office | Stalls folded up in a shed. Mail nobody delivered: every letter leads to a house in town |
| **The forest that belongs to the school** | Signs with the names of plants, for the first lesson in wild food |

**The small things** you walk past, from the pot with the tree to the wind chime, and **what we may show of a real town and what not:** [SMALL_THINGS.md](SMALL_THINGS.md). In `game/public/assets/props/` there are an RV, a camper, a van, a tent and a fish trap already.

**New from Chris at 2:31 PM:** the substation in the hills, the kayak launch, the overlook, the little library box on Dallas Road, the school district's office, the playground, the grocery store, and where the weather station stands. All in [THE_LIST.md](THE_LIST.md).

Not in the game: the real cemetery (real people lie there; the game gets a small one of its own, 48 in the list), and nothing of the tribe whose land this is.

**"Legitimize the look of everything" (Chris, shortly after 2:30 PM).** Roads and outlines are the real ones already. What is not real yet is how the ordinary buildings look. So after the 47 places, and **still before the eighteen years go on**, Main Street house by house against real pictures: how many floors, the shape of the roof, wood or poured concrete, the color, where doors and windows sit. Then the streets behind it, by groups: which kinds of houses stand there, which porches, which roofs. Not every house one by one.

### Pictures for Chris, all the way through (2:00 PM: "make sure it's giving me visuals")

**Changed at 3:18 PM: one picture for each finished building, no more every half hour.** What stands below is older.

Not only at the end. **Every lane posts a picture at least every 30 minutes** with `tools/show.mjs`, also when it is only half done and gray: the first block of the school, the bigger map from above, a church without its door. For each landmark the picture from the spot of a real photo, and say in one line what to look at.

**The school, as Chris sees it in Street View (1:53 PM):**

- **The stairs** next to the road, up into the building. They are the first thing that struck him. They lie in the passage under the school.
- **The building is made of several materials,** not of one. Each part keeps its own: look at the pictures for which is where. One gray box would be wrong.
- **The rocks outside,** where the kids used to sit. Around them the ground was worn down to dirt, because somebody sat there every day. Nobody has for eighteen years, so the grass has taken the dirt back and grows over the rocks, and there is moss on them. You can still tell that it was a place to sit: worn smooth on top, all of them facing each other. Suggested by Claude: scratched initials under the moss, and one lunch box.
- That is a rule for everywhere: **where people used to walk and sit, the ground was bare, and that is where it is greenest now.** A path across the lawn, the spot under a swing, home plate.

**Where they really are,** worked out from the public list of place names of the USGS (GNIS) and the FAA, in the metres of our map. The points are good to about 30 m, the aerial photo decides:

| Place | x | z | On the map today? |
|---|---|---|---|
| Old bridge (as a check: ours is there) | 140 | -47 | Yes |
| Fire department | 120 | 131 | Yes, but **ours stands at -11, 71.** Leave it for today, it goes live as it is. Look at the photo for which building it really is, and tell Chris. **Corrected (7:55 PM):** the real one is the red roof at the western end of Main Street, x -841 to -818, z 223 to 242; what follows is the old hall. **Found (2:52 PM):** the small light roof at the very end of Main Street, on the corner by the old bridge, roof about x 108 to 118, z 111 to 122, with a dark roof right behind it to the south. The public building register calls it a government building, 68 square meters, and the one we made into the fire hall a plain family house |
| Museum | 39 | 207 | Yes |
| High school | -982 | 894 | **No, past the edge** |
| Middle school | -863 | 959 | **No** |
| Elementary school | -1247 | 906 | **No** |
| Airfield, runway from | -1271 | 1173 | **No** |
| Airfield, runway to | -471 | 1160 | **No** |
| Lower Baker Dam | 370 | -829 | **No, by about 30 m** |
| Town hall, with the sheriff in it, and the post office right beside | -405 | 177 | **Yes, building 230** in `places.json` (1 m off) |
| Library | -222 | 170 | **Yes, building 11** |
| Church one, of cement blocks, 1950s | -377 | 68 | **Yes, building 170** |
| Church two, of wood | -286 | 173 | **Yes, building 84** |
| Church three | -389 | 121 | **Yes, building 201** |
| Ambulance service | -12 | 71 | **Yes, building 133: exactly where our fire hall stands.** So the ambulance in front of it is right |
| Small park by the bridge | 57 | -53 | Yes, no building |
| Sewage plant | 150 | 288 | Yes, next to the river |
| Silos, ball field | | | Look for them in the aerial photo |

(The numbers in the list of names fall within one to seven metres of an outline of ours. So the map is right, and these buildings only need their looks.)

## This afternoon: the real Concrete, abandoned and not deserted (Chris, 11:12 and 11:27 AM)

**What Chris wants when he is home:** "The next thing that we work on is making the world seem abandoned, adding all those little pieces to the world itself. An enhancement of the world, and polishing everything within that world. And also throw in a few little quick wins that we can check off that are solid for that."

**The one sentence that matters most (11:28 AM):** "The only thing I'm seeing that needs to be changed is it needs to feel abandoned. It needs to feel that there's been 18 years of left stuff, wear and tear on things, rust on cars, big stuff like that." Today it looks like "a perfectly drawn map of a town". **The dirt is painted on, but nothing is bent, broken, fallen or overgrown.** The list is in [NIGHT_IDEAS.md](NIGHT_IDEAS.md), "Eighteen years on it". Read it first.

And why: "I want it to feel like a place that people lived, people fled, and over time, one by one, people just died." Read ["Abandoned, not deserted"](NIGHT_IDEAS.md) first: every place shows one of four times, and every house answers who left last, and how.

**The order for today (Chris, 11:32 AM):**

1. **The solid ones first,** the things that have to be right off the bat: what is built is finished, looked at and holds together. The chat has most of these (table below).
2. **The world: how it looks and feels.** This page, from here down.
3. **Who still lives in Concrete.** Two people at the most, and what they tell. Chris and the chat talk that through, it is story, so nothing about it is built today and nothing is written in this repo.

**For the Claude on the laptop:** pull `day/dec-31`. Three agents at once, each in its own copy and on its own branch, and you merge.

### First: ten quick wins, one after the other

Each one is small, seen from the street, and finished before the next one starts. **Before and after from the same spot** for each, a tick here, and merge after every two or three. About 20 minutes each; what takes longer goes down to the big pieces. The first six are the 18 years, the other four are the people.

**The bar (Chris, 12:13 PM, on the first picture): clean and eighteen years "kind of look the same". You have to see the difference in one second, from across the street.** So the green comes first, and more of it: vines up the walls and over the roof edge, thick moss on roofs, steps and curbs, and green growing in the streets. It rained and snowed on all of it for eighteen winters, and nobody moved a thing. The rest of what he said is in [NIGHT_IDEAS.md](NIGHT_IDEAS.md), "Eighteen years on it".

**For lane 1 (Chris, 12:52 PM):** the green looks good. Now it has to grow **out of the cracks that are really there** (read the crack map of the street, never the middle of a whole slab), and **vines lie flat on the wall**, not built up off it. How: [NIGHT_IDEAS.md](NIGHT_IDEAS.md), "Chris on the green".

| Done | Quick win | Branch |
|---|---|---|
| [x] | **1. Green takes over:** lawns knee high, grass and small bushes in the cracks of the road, on the sidewalks and along every wall | `wip/world-1` |
| [x] | **2. Blackberries** over fences and up one wall of every fourth house | `wip/world-1` |
| [x] | **3. Leaves, branches and mud** in doorways, gutters and corners, and washed across the road in two or three places | `wip/world-1` |
| [x] | **4. Broken windows:** about every third, today it is 6 in 100. Splinters under them. What looks open is open, for you, for the dead and for noise, and can be boarded up | `wip/world-2` |
| [x] | **5. Nothing hangs straight any more:** a few poles lean, wires lie across a street, signs hang by one corner, gutters by one end | `wip/world-2` |
| [ ] | **6. The cars:** flat on their rims, rust through the doors, moss and leaves on top, a few hoods open. **Last in this lane:** the chat is still in `world/cars/` with the fire engine, so take it once `wip/fire-hall` is merged | `wip/world-2` |
| [x] | **7. Painted arrows** on walls and road, faded, all pointing to the school field, and **marks on the doors** of the houses that were searched back then | `wip/world-3` |
| [x] | **8. Notices** on poles and doors, gone gray and half torn off: where to go, what to bring. And handmade ones: "Have you seen him?", with a face too faded to make out. Painted the way the shop signs are (`tools/assets/signs.py`, `world/pictures.ts`) | `wip/world-3` |
| [x] | **9. The line of cars** out of town, bumper to bumper, some doors open, and **suitcases** along that road, first the big ones, further on the small ones. The truck still gets past | `wip/world-3` |
| [x] | **10. In the yards:** a washing line with rags on it, a bicycle in the grass, a garden chair on its side (`chair_garden` is in the repo). The grills are there already | `wip/world-3` |

**Where it stopped (Dec 31, 2:10 PM, when the real places went first).** Nine of the ten quick wins are in `day/dec-31`, tested and seen in the game. Nothing was thrown away. Still open, for when the eighteen years go on:

- **1, 2 (green, blackberries):** vines that lie flat on the wall are not made yet. Grass still comes up in patches along the road's edge, in gravel and behind the sidewalks, not only out of real cracks.
- **3 (leaves, mud):** not looked at with the older way of drawing, on Low, or in Rockport.
- **4, 5 (windows, crooked things):** not looked at with the older way of drawing, on Low, or in Rockport.
- **6 (the cars):** not started. It waits for `wip/fire-hall`.
- **7 (arrows):** they point to the ball field on Main Street. They have to be turned to the real football field once it stands.
- **Roofs:** the smooth dents have to become jagged breaks. One fallen-in house has another color than the house that stood there.
- **Alders:** half built, on `wip/alders`. Too heavy still, and by the calendar they have to be 40 to 70 feet high.
- **The evacuation zone** (tents, fence, tables with lists, school bus, helicopter) is built as one piece and switched off. It goes on the real football field.

### Then the big pieces

| Branch | What |
|---|---|
| `wip/world-1` | **The street looks like asphalt,** rough and stony, not smooth (Chris, 1:02 PM). The photo is there, it is too quiet: [NIGHT_IDEAS.md](NIGHT_IDEAS.md), "The street has to look like asphalt". At most two frames |
| `wip/world-1` | **Alders** where the ground was bare: lots, driveways, garden beds, through a porch, through a car. **Not saplings: 40 to 70 feet, thin and straight, higher than the houses** ([CALENDAR_OF_18_YEARS.md](CALENDAR_OF_18_YEARS.md)). None in thick grass or under blackberries. Chris sees both versions before they go in for good |
| `wip/world-2` | *(In since 1:46 PM: roofs with holes, fallen porches, and nine houses that are gone: four burned, four fallen in, one never finished. Open: the smooth dents have to become jagged breaks, and the piles to take from.)* **Caved in, not bent** (Chris, 1:00 PM, on the first one: "like somebody had sat on it"): a roof breaks, it has no smooth dent. A jagged hole along the beams, snapped rafters, what is missing up there lies in the room, and the rest stays straight ([NIGHT_IDEAS.md](NIGHT_IDEAS.md), "A roof does not bend, it breaks"); shingles gone; a porch that came down. Then **one building in every street that is gone:** burned to its chimney, or caved in. Then **the house that was never finished:** the bare frame, a mixer with hard concrete in it, lunch boxes on a beam, and **piles you can take from** (Chris, 12:54 PM): lumber, nails, scrap. The pile gets smaller as you take. How: [NIGHT_IDEAS.md](NIGHT_IDEAS.md), "Building sites are where the material is" |
| `wip/world-3` | **The school over the road, and the football field with its track and stands.** Real pictures first (Wikimedia Commons, license on the file's own page). Then the evacuation zone on it: tents, a fence, tables with lists, a **school bus** with its door open, and **the helicopter that never left** |
| Whoever is free | **The auto shop on Main Street, abandoned and picked over** (Chris, 11:32 AM: nobody lives there, the truck is yours to get). Shelves swept clean, drawers pulled out, a car somebody gave up on halfway, things that still have to be fixed. The lift itself waits on `wip/truck-find`, leave its spot in the room free |
| Whoever is free | **Five houses, each with its own ending:** two where they died there, two where they ran, one where the last one swept the floor, locked up and left a note. A table for four with one clean plate, beds pushed together by the stove, mail behind the door. What you find fits how they left |

### And polish: the walk through town

One agent, once the quick wins are merged. Walk down Main Street and four side streets, and take a picture every 25 m. For each picture two questions: **what happened here?** and **what looks wrong?** (things that hover, stick in a wall, stand all in the same direction, or look the same three times in a row). Write the ten worst into [FOUND.md](FOUND.md), fix those, and take the same pictures again.

### Still coming from the real Concrete, after this

- **The cement silos** by the highway, **Main Street like the real photo** (lamps with a white globe on dark green posts, small round trees, wide crossings, plastered fronts, glass bricks) and **the road signs**: [REAL_PLACES.md](REAL_PLACES.md). Whoever is done first takes one of them, as `wip/real-1` or `wip/real-2`.
- **The chat has these, leave them alone:** the old bridge as the white arch (`world/bridge.ts`), the fire hall with its engine (`world/station.ts`, `world/cars/`, the style `firehall` in `world/fronts.ts`), crafting (`camp/craft.ts`), sleeping (`life/`), picking up or taking apart what you placed (`camp/`, `build/`), and the fridges with what is left in them (`world/larder*.ts`, the fridge in `loot/loot.ts`).

### The rules for it

- Everything in code, or out of what is in the repo. No paid art, nothing downloaded into the game without its license.
- **With respect:** no dead children, no graves to dig up, no real names, no real firms, no real disaster.
- **Keep the clean version of everything** (Chris, 11:36 AM: he wants to use these things in other games). The 18 years are a layer on top, with one number, `age`, from 0 to 1. Never paint wear into the clean picture, never bend the clean shape, never overwrite a file. How: [MY_GAMES.md](MY_GAMES.md), "Clean and worn, both kept". **Build this number first, in one small file that all three lanes use, before anybody ages anything.**
- **It must still play well.** Knee-high grass hides neither what you can pick up nor a way in. Every street keeps one or two houses that are good enough to live in, with whole windows. What stood in an old save still stands.
- **It has to run as fast as before.** Many small things are what makes a game slow: draw the same thing many times in one go, leave it out from far away, count triangles and draw calls, measure on this laptop before and after, and write both numbers down.
- **Not everywhere.** Thin it out: a street where every yard tells something feels made up. One strong thing for every three or four houses, and quiet in between.
- Nothing may block the truck, the dead, a door or an old save.
- Nothing on `main` (Vercel, and his yes), one game open at a time, `game/src/roadmap/` belongs to the chat, a picture and a line in the log for every piece.

## Open ends (checked at 11:53 AM: every branch that is not in the day branch yet)

First these, in this order, then something new. The chat works on them, two at a time.

| | What | Branch | Where it stands |
|---|---|---|---|
| 1 | What keeps you from sleeping, and what wakes you | `wip/sleep` | **Built.** Seen in the game alone and with two, 1,691 tests. In `wip/together` |
| 2 | The fire station, its engine and the ambulance | `wip/fire-hall` | **Built.** Seen in the game from all sides, the axe, the lockers and the ambulance can be searched. In `wip/together` |
| 3 | **He listens until you close his menu,** you hear that something still drives, and **shelves show what you can take** ([PLAYTEST.md](PLAYTEST.md), numbers 6, 9 and 1) | `wip/shelves` | Being built since 12:45 PM |
| 4 | **Drop anything, anywhere** ([PLAYTEST.md](PLAYTEST.md), number 2), and pick up what you put down, or take it apart | `wip/movable` | Being built since 12:45 PM |
| 5 | **Ten slots you fill yourself, and a pack page with the person in it. Then clothes you can wear** ([PLAYTEST.md](PLAYTEST.md), numbers 3, 4 and 5) | | Not started. The three belong together |
| 6 | The dead fall like people | `wip/human-falls` | Half written. Chris, Dec 31, 11:53 AM: finish it ("Yes, 100%") |
| 7 | **You see yourself climb through a window** ([PLAYTEST.md](PLAYTEST.md), number 7) | | Not started |
| 8 | The old bridge as the white arch | `wip/arch-bridge` | Half written |
| 9 | Fridges after 18 years | | Not started |
| 10 | The truck on the lift: generator, noise, the dead come, out through the big door | `wip/truck-find` | The lift is half built, and older than everything else |
| 11 | **The bear, more real** (Chris, 12:12 PM: "looks okay, it needs to have more realistic vibes") | | Not started. Ideas: fur that stands off the body instead of a smooth skin, the dark coat of the black bears that live there, eyes that shine back in the flashlight, breath in the cold, and weight in every step |

**On hold on purpose:** the rules for the trader with the barge (`wip/lane-2`, March 2027), and the rules for solar panels and water (`wip/power`, 2028).

## The rules for today (written this morning: the clock times are over, the rest still counts)

- **Nothing goes on `main` before he has said yes.** All work goes on one branch, `day/dec-31`. Push it often: a branch does not go live and does not use up his Vercel storage.
- **No story.** "We're building a story, but there's no story." Today is the survival loop: what makes people do it again and again.
- Finish one thing before you start the next. What is not done by 11:15 AM stays on its branch, with a line about what is missing.
- Old saves always load. Playing alone stays as it is.
- Take a picture of every piece in the game, and keep [DAY_LOG.md](DAY_LOG.md) current **on the branch**.
- From [NIGHT_IDEAS.md](NIGHT_IDEAS.md) only what is named here is approved. The rest still waits.

## Faster (Chris, 9:18 AM: "speed line everything", with several agents at once)

**For the Claude on the laptop. This changes how you work from here on, not what gets done.** Finish the step you are in. Then split what is left into lanes, one agent for each, **three at most**.

**New for the fire station (Chris, 9:59 AM, he saw the axe on the wall):** the fire axe is not just hung up. It hangs in a **glass case, as a memorial for a firefighter who died**. It was his axe, and they put it up like something over a mantel. "You have to basically break that glass in order to get it."
- A shallow wooden case on the wall with a glass front, the axe on two hooks, a small brass plate under it, perhaps a helmet on a shelf
- You break it with a hit, and it is loud, like any glass: whoever is near hears it. Afterwards the case stays open and empty, with splinters on the floor.
- No name on the plate until Chris gives one, and never one of a real person. Until then only "In memory" and a year before 2019.
- Taking it feels like something. No joke from your companion right there.

| Lane | What | Mostly in |
|---|---|---|
| 1 | The fire station, the fire axe, the generator on propane. Then the sawed-off that has to be found | `world/`, `life/power*`, `loot/` |
| 2 | Boards get weak. Then the first trader | `life/`, `save/`, new files |
| 3 | [FOUND.md](FOUND.md), worst first, and the polish table below: the words on the screen, the knife, the campfire, the start | `hud/`, `menu/`, `camp/` |
| The chat | Rain without long streaks, the deer your friend sees floating (number 2 in FOUND.md), the deer on the hood and over your shoulder, the page at `/roadmap`. Leave these alone | `weather/`, `animals/`, `car/`, `roadmap/` |

- Each lane has its own copy (`git worktree`) and its own branch, `wip/lane-1` to `wip/lane-3`, from `day/dec-31`. Nobody works in somebody else's copy.
- **You are the one who merges**, one lane at a time, whenever a piece is finished. All tests, the type check and the build after every merge. When one fails, that piece goes back to its lane, and the day branch stays good.
- `main.ts` is where they will run into each other. Small hooks there, everything else in files of its own.
- **One game open at a time on this laptop**, for all lanes together. Whoever needs it waits. That is what slows down and what makes the frame rates wrong.
- Everything else stays: nothing on `main`, old saves load, a picture of every piece, stop at 11:30 AM with the short list. A piece that is half done at 11:15 AM stays on its lane, pushed.
- Fewer lanes if the usage limit or the memory gets short. One finished piece is worth more than three half ones.

**Already in the day branch, from the chat:** the deer and boar are dead weight now. They fall, bend and lie against each other, in the truck, on the ground and when you shoot one. Tested together with everything up to 9:38 AM (1,511 tests). The picture for lunch is `docs/pictures/2026-12-31/0950-deer-in-the-bed.jpg`, and it takes the place of the old deer pile.

## In this order

**1. Put last night's work together, and test it.** Start `day/dec-31` from `wip/deer-pile`: the cooking, the two tables, the lock on the build menu, the gun and the hands, the deer pile, the deer over your shoulder and rabbits on your pack. Merge `main` and `wip/evening` into it (Escape as back, Tab, M, full screen that comes back, fewer empty drawers on Hard).
- Run every test, the type check and the build. That has not been done for all of it together.
- Play it: the gun and the cooking in one go, an old save, and skinning a rabbit at a fire and at a table, which nobody has tried yet
- The deer pile: four deer and a boar, from behind the truck. Its shape was changed after the last good try.
- What is on a fire and on a table has to be the same for two players

**2. Look for problems before you fix any.** Play the first day from the start, the way a new player would: alone, then again with two windows on this computer. No shortcuts here. A game day is 24 minutes, so this is not long. Write down everything that is broken, unclear or awkward, each with a picture, worst first, in `docs/FOUND.md` on the branch. Do not fix it yet, unless it stops you from playing on.

Then the shortcut for your own checks: a few named starts, so a test run opens right at the moment it needs. For example the first evening, just before the horde on night 5, and a base with stock and old boards. The jump to a horde night, the kit and the hour are in the mod menu already, so build on that.
- **Only while working on the game** (`import.meta.env.DEV`), never in what players get, and not with `?test` either
- Only for automatic runs and pictures. Chris always plays from the real start, and so does this look around: a shortcut hides whether the days before it are any good.

**3. Your game is kept when you close it.** Today it only saves at a bed. Close the tab, or let the browser crash, and everything since the last sleep is gone. Keep it every few minutes and when the page is closed, and start again right where you were. Dying still takes you back to your bed. Not in the middle of a horde. With two players, only your own.

**4. Concrete stops feeling empty**
- 12 to 15 more houses you can walk into
- **The shops show the panic** (Chris, 7:35 AM). People grabbed water, cans, medicine and ammo first. Nobody thought of the seeds, the paint or the fishing line. Whoever learns what everybody forgot does well.
  - Each shop has what it sold since Dec 30, so that part is done. The shelves are drawn half empty too: cans 24 % full, ammo 10 %, seeds 62 % (`full` in `world/goods.ts`). But every shelf is equally likely to have something (`SHELF = 0.6` in `loot/shops.ts`). Let that follow `full`, so what you see is what you get.
  - Grabbed first: mostly bare, now and then a single can that rolled to the back. Forgotten: often something, and a good handful of it.
  - You see it from the door: an empty box or two on the floor by the food, a cart on its side, and the seed rack hardly touched
  - Fishing line is a new thing to find, at the sporting goods store and the grocery store. It does for a rod what the 4 plant fibers do now.
  - No sewing kit yet. Clothes do not wear out, so there is nothing to sew.
  - Kitchens in homes stay as they are, and so does the help when you are starving. Check with a test that a new player still finds enough to eat on the first two days.
- The volunteer fire station, with a fire axe and the generator in it. The generator runs on propane, and tanks come from backyards. It is not in the workshop any more. Old saves keep the one they have, and it keeps running. The truck keeps its gas today. It will run on ethanol made from corn, later ([NIGHT_IDEAS.md](NIGHT_IDEAS.md)).

**5. The sawed-off is not in your hands at the start.** You find shells first, then the gun: under the bar in the tavern. The four shells at the start go too. Whoever has it in an old save keeps it.

**6. Boards get weak.** Over about two weeks outside, by the days alone for now. Leave one number in the rule for how wet it is, so rain can speed it up later without building it again. You see it, and a plank and nails make it good again. That is the loop: go out, come back, patch it up.

**7. Polish, worst first.** What you found in step 2 and this list together. Whatever annoys a new player the most goes first.

| What | Known so far |
|---|---|
| "Done: ..." lies on top of the hint at the bottom | Seen in four of his pictures |
| A plank that floats in the air | In his picture of the build menu |
| The tripod over the fire | One leg goes through the fire and the pot, the hook does not hold the pot, and the fire is not in the middle |
| The hand when you pick something up | "Awful", "a weird gesture". It has to look like a real grab. |
| What you do is what your friend sees | He sat down and stood on the other screen. Sitting and parked cars went live at 11:06 PM, so check whether he tested before that. Then look at every other one: lying in a bed, crouching, chopping, cooking, working at a table, carrying. |
| The glove box | Only from inside the car |
| 17 fps in the open field | Measure it on this laptop and write it into [SPEED_LOG.md](SPEED_LOG.md) |
| Sort button on your own pack page | Sorting is there in chests and with your companion, by kind, name, amount and weight |
| Take everything | Is there for chests. Look at bodies, bags and cars. |
| How wide you see | Cannot be changed today. A slider in Settings. Mouse speed is there already. |
| Your own keys | They can be changed already, under Settings, keyboard and controller. Only check that it is easy to find and that every key is in the list |
| Where you get hit from | Nothing shows it today. A short red mark on that side. |
| Stuck in a wall | A button in the pause menu that puts you on the nearest free ground |

**8. The first trader.** Last on purpose. If the day runs out, this is what waits. **Chris, 9:27 AM: she is a grumpy old woman with a barge on the Skagit,** at the landing every few days and not in between ([BEST_SURVIVOR_GAME.md](BEST_SURVIVOR_GAME.md), "Our trader"). Build what she does first (the days, the swaps, what she remembers), with a stand-in for her and the barge.

## For the laptop, now: every trace has its year (Chris, 1:39 PM)

Read [CALENDAR_OF_18_YEARS.md](CALENDAR_OF_18_YEARS.md), the last part first ("What this changes"). Finish what is open in a lane, then: alders the right height, blackberries taller than a person, the same minute on every clock that was plugged in, and what came later lies on top of what came earlier. Nothing that is built already is thrown away.

## For the laptop, only when its three lanes are finished

Fetch the real river, the real weather and the tree tops once, as small lists ([REAL_VALLEY.md](REAL_VALLEY.md), "For whoever fetches it"). The chat's computer cannot reach those sites. Do not stop a lane for it.

And **the line on the walls** in the low streets, from the one big flood ([REAL_VALLEY.md](REAL_VALLEY.md)). It belongs to the eighteen years and works like `age.ts`: one number for the whole town.

## Next, not today

Chris said yes to these on the way to work. Today is full, so they come right after it, in this order. "Whatever makes sense and whatever is the most efficient."

1. **Try things out** (the chat builds this now, on the branch `wip/try-out`, with the first rain in it): the part of the mod menu where Chris listens, looks and picks ([TRY_OUT.md](TRY_OUT.md)). It comes before the rain, so he picks the rain in it.
2. **Rain**, with free parts that exist already ([WEATHER.md](WEATHER.md)). It does not rain in the game yet, and three things wait for it: boards that weaken faster, the barrel, and wet clothes. So it is built once, as one thing the others ask: is it raining, how hard, and am I under a roof. The same for two players.
3. **The blue rain barrel** under a downspout ([POWER_AND_WATER.md](POWER_AND_WATER.md)). It needs no power, so it does not wait for the rest of that file.
4. **Look at a can before you eat it** ([NIGHT_IDEAS.md](NIGHT_IDEAS.md)). Small, and it waits for nothing, so it can go in anywhere there is a gap.

The boxed battery for quiet light is a yes too, but it is advanced and comes much later ([POWER_AND_WATER.md](POWER_AND_WATER.md)).

## At 11:25 AM

Stop and hand over: push the branch, then a short list for Chris. What works, what does not, and one picture of each piece. No long report.

## This morning's box, done

**8:30 AM to 11:30 AM.** Chris is at work and is not playing today. He looks at pictures and says yes or no.

> **New at 10:29 AM: Chris leaves early, and the laptop stops at 11:30 AM** (it was 1:15 PM). After that it is closed, so what is not pushed by then is out of reach.
>
> - **11:05 AM:** nobody starts anything new. Finish what is nearly there.
> - **11:15 AM:** merge the lanes that are finished. All tests, the type check and the build, once, for all of it together.
> - **11:25 AM:** push `day/dec-31` **and every lane**, half done ones too, each with a line in its last commit about what is missing. Then the short list and the pictures.
> - **What matters most until then:** the fire station with the glass case, the sawed-off, boards that get weak, and the worst of FOUND.md: sleeping with two players (1), the kitchen knife (3), the campfire on steep ground (6).
> - **Not today any more:** the trader. She is in February now, because Chris wants the base game first (10:40 AM): what is there has to work, then crafting, sounds and taking over a place ([ROADMAP.md](ROADMAP.md)). Keep what lane 2 has on its branch, nothing is lost.
> - The chat goes on by itself after 11:30, from what was pushed.
> - **Leave `game/src/roadmap/` alone until then.** The page goes by months now, and the chat ticks the boxes. When it is in the way of a merge, take the version of `day/dec-31`.
> - **Do not push to `main`.** Vercel is full for now (100 in 24 hours), see [RULES.md](RULES.md).
