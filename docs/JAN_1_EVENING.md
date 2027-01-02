# The Evening of Jan 1, 2027

*Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md). What Chris decided on the phone from about 5:40 PM on, while his internet was out. Written down by the chat as he talked. Where this disagrees with an older note, this one wins.*

**For the Claude on the laptop:** these are notes, not a job list. Finish what you are doing and go on in your own order ([CAMP_AND_CRAFTING.md](CAMP_AND_CRAFTING.md), "Next, from the top"). Nothing in here gets started until Chris says so. When he does, begin with part 1, it is short.

**Chris** means he said it. **Yes** means Claude suggested it and he said yes. **Idea** means Claude suggested it and he has not said yes.

What is hidden where stands in his private notes, and so does the story. This repo is public.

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

## Still open

- The woman with the barge: does she stay next to the new trader? **Idea:** she lives out on the river, you only reach her with the kayak, and she trades fish and clay. Chris wants to think about it
- The questions under the lure tower

## Where it goes in the year

Claude's sorting, as agreed in [ROADMAP.md](ROADMAP.md). It is not on the page at `/roadmap` yet. Whoever takes this file puts it there.

| When | What |
|---|---|
| January | Tent, rain, the weather switches, the pickup body |
| February | Sheriff station, pawn shop, cabin, the pond |
| May, roads and wheels | Pieces you swap, the camper, the wagon and the 4x4, fuel cans |
| June, grow it | The clearing, corn, the still, pipes to the garden |
| August, something is out there | The lure tower, the quiet town and the animals, the airfield alarm |
| 2028 | The dam, the handset for the radio |
