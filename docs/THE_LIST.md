# The real places of Concrete, all of them

*Belongs to Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md). Where each one lies and what it is good for: [TODAY.md](TODAY.md) and [REAL_PLACES.md](REAL_PLACES.md).*

**Chris, Dec 31, 2026, 2:31 PM:** "How many things is it adding, building-wise?" This is the count. Whoever builds one ticks it off here and adds the picture. The names are the real ones, so that we find them on the map. **In the game every business, school and group gets a made-up name.**

The map today has 249 buildings, each on the spot of a real one. More houses come with the bigger map by themselves. Counted here is only what gets its own look and its own reason to go there.

**For the Claude on the laptop: fetch `notes` again by yourself after every building you finish,** and look at the top of [TODAY.md](TODAY.md). Then Chris does not have to paste anything.

## The whole town gets laid out first (Chris, Jan 1, 2027)

**This is the one job list for the map.** It replaces every earlier note about the school field, the roof and the trees, the railroad trail, and "place first, polish later".

### Rules for all of it

- **The box is locked.** The town stays the size it is now, no more land. A place that really lies outside gets the nearest spot that fits, and that is said
- **Only the town you are in gets loaded.** It works like that today and stays so. Check that nothing of the second town is loaded or drawn while you are in the first, except what the trip needs. The other towns still show on the map. The road trip stays as it is. Flying in the test mode stops at the edge
- **Everything goes on the test version, not live, until Chris says yes**
- Our own names, no real businesses. Old saves keep every house and car where it was. What is finished is not touched, except for the fixes below
- Small tests: does it load, can you walk, do saves work. Nothing takes over the computer without asking "Hands off? Say GO."
- Claude does all of it. Codex gets an area for a bug check and the last polish only when Chris says so

### Step 1: the groundwork, all 61 places in one go

- [x] **One table in one file:** number, our name, spot, size, height, direction of the door, stage. It is `game/src/world/groundwork.ts`, Jan 1, 12:20 PM: 61 of 61 have a spot, 17 of them a guess. Number 10 and 59 are the same building. The real grocery (30) and the little library (32) lie outside the box, so they have the nearest spot that fits. **Tested in code, not looked at in the game yet**
- [ ] Open, for step 3: the top of the dam is level now from the west bank to the rock in the east, but in the east there is no way up that rock yet. The power house (37) has only a footpath along the river, the bank is too steep for a driveway. The painted arrows in town still lead to the ball field on Main Street, not to the evacuation zone at the school
- **Stages:** 0 not placed, 1 groundwork, 2 real shape, 3 detail, 4 aged, 5 inside
- **A building:** level ground, the real outline, a plain solid block with the right height and roof shape, a path and a driveway to the road
- **A field, lot, park or trail:** its real shape on the ground, in the right surface, edges marked
- If a building stands there already, it is marked as the place. No second one
- Each plain block has a small number you can read up close, only in the test version
- No detail, no wear, no insides yet. Nothing blocks a road, a door or another building
- If the real spot cannot be found: the best one, marked "guess"

**Order:** the south first, then Main Street and the town, then river, dam and hills, then the edges.

- [ ] **Airfield:** the runway must look like a runway, not a road: no lane lines, square ends, numbers, grass beside it. Hangars, emergency helipad, fuel tank, parking. **Ticked too early: the hangars were missing** (Chris, Jan 1)
- [x] **School:** field with track and stands, gym, middle school, elementary school, district office, garden. The evacuation zone is built already, it goes on the real field
- [x] **Ball field on Main Street:** a version is built and switched off. It goes in its real place and gets switched on
- [x] **The dam** is only a gray lump today. Its real size and height, with the lake behind it at the right level
- [x] **The new places, 49 to 61,** further down
- [x] **The old railroad trail,** groundwork only: through town past the silos, with its trestles, the railcar bridge and a spot for one boxcar by the silos
- [x] **The ways out,** groundwork only: school field, airfield, boat landing, roadblock on the highway west, the trail, and the hill above the school

### Step 2: show Chris, then stop

- [x] [The picture](pictures/2027-01-01/1220-town-map-61-places.jpg) is made. The speed is measured, seven spots in both: 72.6 frames a second with the new map, 70.6 before, so it costs nothing ([SPEED_LOG.md](SPEED_LOG.md)). Most of it: 2.9 at the school field, where the real field and its stand are new. Now Chris walks it. One picture of the whole map from above, every place numbered and colored by stage. The count, like "40 of 61 placed", and which spots are a guess. Speed before and after. **Then stop.** Chris walks it and says what is in the wrong spot

### Step 2 is approved, with these fixes (Chris, Jan 1, 2027, afternoon)

He went over the whole map picture. The groundwork is approved with the ten fixes below, then step 3, the south, goes ahead as planned. Everything stays on the test version, nothing goes live until he says yes. Where this disagrees with an older note, this one wins. The street names here are the real ones, so that we find them, spelled the way he said them. In the game they get our own names.

- [ ] 1. **The gym (2)** looks like it is on top of the high school (1) and pushed up against the middle school (4). Check the real footprints. Nothing may overlap or flicker. If the real buildings touch, keep that and tell him. **Built, and looked at in the game at 3:45 PM:** the real high school, the round hall at its end and the gym really touch. Between the gym and the middle school is a gap of one or two metres. Ours stand the same way now. One corner of our gym did stand a metre inside the school, that is fixed, and the old picture drew the school as one full box, which made it look worse
- [ ] 2. **The six hangars.** The list has them ticked, but there are none in `groundwork.ts`. They go in by the runway. **Built, and looked at in the game at 3:45 PM:** all six stand where the real ones stand, with their real size. The register had them as low sheds, so they keep their number. Big doors to the runway
- [ ] 3. **Ball field:** number 13 is on Main Street. Check if there is a second real one by the school. If so, add it. **Built, and looked at in the game at 3:45 PM:** there is one, south of the elementary school: a full baseball field that opens to the northeast, and two small ones all of earth beside it. Letter K on the map
- [ ] 4. **Missing streets:** Pine Street. The alley just above Evergreen Manor, between South Superior and South Wrights, with the houses along it. The alley above Duffy, between North Wrights and North Park. **Built, and looked at in the game at 3:45 PM:** Pine Street with its houses. The alley above Evergreen Manor runs at the north edge of it, through to South Superior. The one above Duffy runs behind the garages. Which two he means is our best guess. Also new: South Wrights goes on to the south like the real one
- [ ] 5. **Robertson Court:** does it really end in a turnaround? Build it like the real one. **Built, and looked at in the game at 3:45 PM:** yes, the real one ends in a round turnaround, 25 metres across. So does ours
- [ ] 6. **The houses north of Main Street,** from North Superior west to the end: a small rework, and a hunting trail from there up the mountain. **Built, and looked at in the game at 3:45 PM:** the alley behind the houses runs through to the next street now. The hunting trail (letter N) starts at the top of North Wrights and climbs about 155 metres, along the gentlest slopes there are
- [ ] 7. **The streets above Limestone:** a small rework. One of them becomes a way into the backcountry. You can walk between the houses and into the trees behind them. **Built, and looked at in the game at 3:45 PM:** one missing street is in. The way into the backcountry (letter P) starts at the end of the street with the last houses, then goes on as a trail up the valley behind them
- [ ] 8. **The cannabis shop** near Marnie's boutique is in the wrong spot. Move it. Our own made-up shop, with just a green plus on the sign. **Built, and looked at in the game at 3:45 PM:** there never was a cannabis shop in our town, so he must have seen another one. The real spot is just south of the highway, and that empty shop has a board with a green plus now (letter M)
- [ ] 9. **Across from it is a pool of water,** around (146, 290). The water goes. It becomes a concrete contractor's yard: a big dirt lot you can drive into and loop around. The building and the open shed stay. Real photos only for looking, never in the repo. **Built, and looked at in the game at 3:45 PM:** the water is gone. A dirt lot with a heap in the middle to drive round, bins for sand and stones, one way up to the highway and one down to the road by the river (letter L)
- [x] 10. **A new picture of the map,** with the hangars, the ball field and the highway bridge drawn in. [Here it is](pictures/2027-01-01/1512-town-map-ten-fixes.jpg)

### Step 3: after his yes, area by area

The south until it is complete: real shapes for the whole area, then detail, then age, then insides. Then the next area. The 302 buildings on the new land need their aging too.

**Speed rule:** each building gets three versions: full up close, simple from across the street, a plain shape far away. Insides only exist when you are near. Measure the same seven spots after each area. If an area costs more than 3 frames a second, that gets fixed before the next one.

**Fixes, together with the south:**

- [ ] 1. **Walls that only exist from the front.** The low wall with HIGH SCHOOL on it, the one like it on the other side of the steps, and the long retaining wall can be seen through from behind. A real back and real thickness. Then every building and wall we made ourselves, from all sides and from above, with a list of what was found. A small automatic check so it cannot come back
- [ ] 2. **The ramp.** Left of the entrance a handrail runs along the wall with only grass under it. The concrete ramp that belongs there, joined to the porch, rails on both sides, and you can walk it
- [ ] 3. **The entrance.** Some white beams over the porch seem to end in the air: join them. Close the black gap beside the door frame
- [ ] 4. **Leaning pipes on the front wall:** if they are loose drain pipes they stay, with a bracket or a broken end to see
- [ ] 5. The roof gap above the three school windows
- [ ] 6. The long retaining wall: level rows, not slanted
- [ ] 7. The SLOW sign: its letters run over the border
- [ ] 8. Rocks near the school look like flat slabs. A real shape, sunk into the ground
- [ ] 9. Fir trees: no bare spike of trunk on top
- [ ] 10. Two pale lines run across the big river on the map, near where the rivers meet. Find out what they are. Seams go

### From Chris, Jan 1, 2027, 3:38 PM: trees at the edge, the south-west, the swap meet, the houses

**These replace every older note about this area, the swap meet and the houses.**

**The trees**

On every side of the map there are stretches with no trees, where you look out over the bare, flat ground outside. Three rows of trees go along those stretches, two where there is little room, so they block the view.

- [ ] Only where it is bare. Where woods stand already, leave them. **Built, not looked at in the game yet:** 1,634 trees along 2.8 km of bare edge, letter Q in "Go to". Only the rivers, the lake and the roads are open
- It must not look planted in rows: uneven gaps, different sizes and kinds, a few bushes in front, like the woods we have
- Roads and rivers stay open, and so do the Road Closed signs. The trees come close on both sides there, so you only see out through a narrow gap. Off the runway, and out of everything from 1, 2 and 3 below
- Simple trees that cost little. The speed rule counts here too. Nothing a player built in an old save gets covered
- The painted view behind it (step 4) stays for later

**Why the town looks cookie cutter**

- [ ] `survey-heights.json` has no roofs for the 302 buildings in `ring.json`. Run the USGS 3DEP laser survey for them, section 1 first. **Section 1 is done,** with `tools/map/homes.py`: place, turn, parts, roof and ridge of each house
- [ ] All 422 houses come out of one function, `house()` in `fronts.ts`. Teach it about eight real kinds: small old company cottage, bungalow with a deep porch, two-storey farmhouse, long low ranch with a garage, split level, mobile home, cabin, duplex. Each has its own shape: wings, L and T plans, dormers, roof slopes, add-ons, carports, porches. Chosen by the real outline, the roof height, the lot and the neighbors. **Built for section 1** (`homes.ts`, `homesView.ts`), the rest waits for his yes. Two of the same kind never stand side by side, unless the real ones do
- [ ] Chris saw the same building twice, side by side and even on top of each other. The outlines do not overlap, so look at what gets drawn. **Most likely cause:** a two-storey house draws the same floor twice, one above the other, and all houses shared one plan, 15 walls and 6 roofs. In section 1 that is gone

**Lining up, and the outside of the homes.** A little more care than usual, not twice the time

- Lining up: lay each outline over the laser survey and the aerial photo, and fix its place, its turn and its size. Where they disagree, the aerial photo counts. Then: how far it stands from the street, if it looks the right way, if driveway and path lead to the door, and that it sits on the ground: no floating corner, no buried door
- From the laser: the height, one or two floors, the kind of roof, which way the ridge runs, lower parts like a garage or porch. It is from 2016, so for newer houses go by the photo
- The outside: windows that fit the floors, a real front door with steps, porch, chimney, gutters, trim and siding that suit that kind of house, and 18 years of wear that differs from house to house
- Before a street is done, go down it once from both ends and fix what looks copied, crooked or empty

**1. This section first: x -1376 to -1215, z 440 to 770, 34 buildings.** Check what each building really is, too

- [ ] The dirt road along the highway: a car has to be able to drive it. Free of things in the plan, not driven yet
- [ ] The grocery store (30) and the little strip mall on that road. **Built, not looked at in the game yet**
- [ ] The long narrow buildings behind it are a self storage, not shops: units with roll-up doors, a fence, a gate. Some stand open, some are locked. **Built, not looked at in the game yet**, letter S
- [ ] The short street from (-1306, 633) to (-1306, 716) is really a little dirt road. Chris counts two houses along it and one at the end. Follow the aerial photo. A house that is not real goes, but its number stays, for old saves. **Built, letter R.** The photo and the survey show more than he counted: eight houses, all real, so all stayed
- [ ] The house at the end, about (-1308, 737): the biggest on that road (changed by Chris, 4:20 PM), 18 by 13 m, two floors, the garage inside it with one wide door, a small porch. Our own design. Windows and back door boarded up, the front door not. The inside comes later. **Built, not looked at in the game yet**
- [ ] A camp somebody built, on the open grass by the Road Closed sign, x -1343 to -1317, z 602 to 624: tarps, tables with goods, a fire. You see it from the turn into the dirt road, and from the house if nothing real stands in the way. Only the camp for now. **Built, its fire does not burn yet.** You see it from the turn. From the house a real one stands in between
- [ ] The other houses in the section, with the new kinds. Yards differ too: fences, sheds, driveways, junk. **Built, not looked at in the game yet**

Then Chris walks through it. The new kinds go no further until he says yes. 2 and 3 go on meanwhile.

**2. Right beside it**

- [ ] The swap meet, in the field between 30 and 55, roughly x -1224 to -1062, z 491 to 553. Check the real ground, keep the low bank. A Saturday while they were setting up: torn tents, full tables, 18 years of weather. **Built, not looked at in the game yet,** letter T: it stands on the flat part (x -1180 to -1085, z 491 to 516), the bank on its south side stays as it is
- [ ] The gas station and burger place (55): pumps, a roof over them, a sign. There is no pump model. Free first, then made in code. **Built, not looked at in the game yet,** number 55. No free pump with a clear license was found, so the pumps are made in code. The building and the roof over the pumps stand where the survey has them

**3.** New start spot at the grocery store. **Built, not looked at in the game yet.** Old saves stay where they are

**4. After his yes**

- [ ] The other houses below the highway, west of South Superior: the full rework, lined up the same way
- [ ] Everywhere else, north of the highway too: only an adjustment. Streets, lots, shops and Main Street stay. Change only houses that look too much like the ones next to them

**For all of it:** old saves still work. Every house keeps its number and its front door, and a house that moves to its real place must not break a save. The ones you can go into keep their rooms, or get listed for Chris. Three versions of each building, no more than 3 frames a second lost per area. Our own names on everything. Google only for looking, never for tracing.

### Step 4: the painted view outside the box

- [ ] Mountains, forest and river that look like a real photo in the distance, with haze. Simple shapes, no single trees, no shadows. Trees and slopes hide our edge, so there is no hard line. The flat green strip in the south, the cut-off lake in the north and the dark sides on the map belong to this too. The lake and both rivers run on into the distance without a break. Time of day, weather and snow still change it. One picture from the hill and one from the airfield, before and after

### Written down for later, not built now

- Burlingame Flats, Mount Verity and Cedar-Woolsey have real freight tracks: rail yards with locked boxcars. You cut the chain with the grinder, it is loud, every car holds something different
- Every other town gets the same groundwork step first
- Chris goes through town street by street: driveways, which way houses face, polish
- Community mailboxes, the kind with many small doors and one lock

## Five passes, for every building (Dec 31, 2026, 3:00 PM)

**Chris:** "They're decent. They still need a lot of work. The church is still basic shapes. The cement thing is in the game, but it needs a little bit more detail work."

A building is not finished after the first look. It goes through all five, in this order, with **one** picture at the end, before and after on one sheet (Chris, 3:19 PM):

1. **Shape:** the right size, the right roof, doors and windows where they really are
2. **Edges:** frames, sills, gutters, trim, steps, the thickness of a wall. Nothing on a real house ends in a sharp line
3. **Surface:** what it is made of, so that you see it from ten steps away: boards, seams, joints, nails, the marks of the mold in concrete
4. **What people used:** a ladder, a lamp, a letter box, a handrail, a meter, a sign, a hook. **That is what shows how big it is**
5. **The foot:** how it stands on the ground. Earth pushed up against it, a path that leads to the door, weeds in the corner, a shadow where it touches

**Part of pass 4 in every building that is not a small house: how it was heated and cooled (Chris, 3:07 PM: "Air conditioning ducts. Or heater ducts, whatever you want to call it.")**

| Where | What you see |
|---|---|
| **On the flat roof** (shops, school, gym, grocery store) | Gray metal boxes with a grille and a fan, on two beams. A fat square duct that goes from there into the roof. Vent pipes with little hats |
| **Inside, under the ceiling** (school hallway, gym, fire hall, workshop) | Shiny round or square ducts on straps, with seams every few feet, and grilles that blow down. In the gym the biggest one, along the whole length |
| **On the wall and in the floor** (houses, church) | A slotted grille beside the door, one in the floor under the window, a thermostat. In old buildings none of that: a radiator under the window, or a stove with a pipe through the wall |
| **Outside at a house** | A box with a fan on a slab beside the wall, or one that hangs in the window on two brackets |

- **After eighteen years** (through `age.ts`, later): straps rust through and one piece hangs down, a nest in the grille, a dark stain below the seam, the box on the roof tilted because the beam under it is gone
- **Good for something (suggested by Claude):** a duct carries sound. You put your ear to a grille and hear what moves in the next room, before you open the door. And they hear you the same way. Nobody crawls through it: real ones are too thin and too loud for that. Sheet metal and a fan motor are worth taking apart
- Old buildings had it put in later. So it does not fit: it cuts through a nice old ceiling, and that is what makes it look real

Rust, moss and holes come after that, through `age.ts`, together with all the others. **The test:** hold the picture next to a real one and name three things that are missing in ours. When you cannot find three any more, it is done.

## Schools

- [x] 1. The high school over the road, **finished from outside on Jan 1, 2027, 8:40 AM**, on the real land of the bigger map, its floor above the road half a meter taller than measured. The inside and the way in from below are still to come: the doors are shut (first look 2:37 PM. Chris: "Oh wow, the school. I think I see the stairs."). **Too short, Chris, 2:51 PM, with Street View next to it:** "It looks a little short. The building could go up a little bit more. Not the underbridge part, that is fine. The actual physical school part." And: "It is pretty short if you actually physically look at it."
  - **The road and the opening under it stay exactly as they are.** Only the floor above gets taller, in the middle part and in both wings
  - Measure it in the laser scan and in a real picture: how high is the wall above the opening, compared with the opening itself? Take that proportion
  - If ours is the same already, go up a little anyway, about two feet, and let the windows grow with it, so that they do not look lost in the wall
  - Then a picture from the same spot as the first one, both next to each other
- [ ] 2. The gym
- [ ] 3. The football field with track, stands and floodlights
- [ ] 4. The middle school beside it
- [ ] 5. The elementary school, **with its playground** (Chris, 2:31 PM)
- [ ] 6. The office of the school district (Chris, 2:31 PM): a small building with a big board of keys. Every locked door of all three schools hangs there
- [ ] 7. The school garden with its greenhouse, "Farm to School" (Chris)
- [ ] 8. The school's forest

## Main Street and the town

- [x] 9. The cement silos. Finished on Dec 31, 2026, 11:45 PM, on the real land of the bigger map. Their height is the measured one
  - The five cells look round: dark in the grooves, light in the middle. On the side of the town, which never dries, broad dark bands and some moss
  - Many faint runs instead of five hard ones. Each begins at a post of the railing, a crack, a pipe or a groove, in soot, rust or green
  - A fine ledge where one day's pour ended, with gaps, and here and there the seams of the boards
  - The foot goes down into the ground, with gravel, broken concrete and bushes round it. On the side of the town a loading ramp you can walk up, to a steel door
  - The size of a person: a ladder in a cage up to the roof, its lowest part gone, a steel door with a step and a lamp at the tower, pipes down the wall, one of them broken off
  - The words come off in flakes, most of all where the water runs
  - **Not in yet:** both steel doors stay shut, there is no inside, and the ladder cannot be climbed
- [ ] 10. The office of the cement plant, and the first power house beside it
- [ ] 11. The park at the silos: skate bowl, playground, basketball
- [ ] 12. The town hall with the sheriff
- [ ] 13. The ball field, with the playground behind it
- [ ] 14. The theater front
- [x] 15. The fire hall (live since 2:32 PM), later with the two-cell jail and the lookout on the roof
- [ ] 16. The first church, built of logs, with the banquet room. What makes a church a church, even in the dark: steps up to a double door, tall narrow windows, rows of benches, a board with numbers of songs, a small organ
- [ ] 17. **The church on the hill, with the bell. Finished from outside on Dec 31, 11:10 PM. Open: ringing the bell, its sound, and the horde that comes.** Clean and aged side by side (picture from Chris, 3:01 PM). White boards, a tower with a pointed roof, a big arched window with colored panes, a long winding stair of concrete up the hill with a handrail, and a sign of our own: "Hill Church. Sundays. All welcome."
  - **Very good already:** the shape, the window, the way up in two bends. And the aged one: letters missing on the sign, panes gone, pieces of the handrail gone, rust on the rest. It is the same church, and you see the years
  - **Was missing, seen in the picture by the chat, all done:**
    - Grass comes up between the steps along the whole middle part: the ground is higher than the stair there. Cut the ground out below it
    - At the lower bend the handrail runs straight on, out into the air beside the path
    - The lower part of the tower is one big empty white wall. It needs the same boards as the rest, a window or a door, and a corner board
    - No foundation: the walls stop at the grass. A base of concrete, and where the hill falls away you see more of it
    - Then passes 3 to 5 as for every building: surface, what people used (a bell rope, a lamp above the door, a rack with hymn books, a flower pot), and the foot
  - **The bell (Chris, 3:03 PM):** "It's not like an event, it's just like a little Easter egg of a thing. A friend of yours walks up and it says ring bell, and your friend's one of the curious ones, and he rings the bell, and now you're dealing with an expedited horde almost."
    - The hint says **"Ring the bell"** and nothing else. No warning, no "are you sure", no word about it in the goals or in a tip
    - It is loud, beautiful, and you hear it in the whole valley. Then it fades out, and for about 20 seconds nothing happens at all. That silence is the joke
    - Then they come up the hill from all sides, most of them by the stair. As many as fit that day: a handful in the first days, a real horde later, never more than the map holds
    - It has nothing to do with the lure tower. This one comes on top
    - The other player is not told who did it. He sees his friend stand there with the rope in his hand
    - Once a day. If you are alone, your companion never rings it, but has something to say about it if you do
- [ ] 18. The church in the old lodge hall
- [ ] 19. The old hospital on the other side of the river, a church today
- [ ] 20. The old hotel
- [ ] 21. The tavern with the hidden cellar
- [ ] 22. The newspaper in the old Model T garage
- [ ] 23. The bank of poured concrete
- [ ] 24. The library
- [ ] 25. The post office
- [ ] 26. The museum with the blacksmith's shop
- [ ] 27. The club house with the two monkey puzzle trees
- [ ] 28. The garden with the painted bird houses
- [ ] 29. The laundromat that runs again (the shop is open already)
- [ ] 30. The grocery store (Chris, 2:31 PM). Ours stands on Main Street already and is empty since today. The real one gets its real building, under our name
- [ ] 31. The carved bear, our own
- [ ] 32. **The free library on Dallas Road** (Chris, 2:31 PM): a little box of books on a post in front of a house. Take one, leave one. In our game that is true: put a recipe book in, and whoever plays with you can take it out. Two books that nobody has seen lie in it from the start

## River, dam and hills

**The river changes the map (yes from Chris, 3:04 PM).** Late summer: the water is low and you can wade across at one place. After a week of rain that crossing is gone, and the bridges suddenly matter. It is written down as its own part at the end of this section.


- [ ] 33. The old bridge as the white arch. **You start here**
- [ ] 34. The ruins of the first cement plant, deep in the trees
- [ ] 35. The cable way with its buckets
- [ ] 36. The dam
- [ ] 37. The power plant below it
- [ ] 38. The fish trap with the platform to look down from (Chris found it)
- [ ] 39. **The weather station** (Chris asked where it is). The real one belongs to [that same fish station](https://climate-charts.com/usa-stations/wa/usc00451679.html), so it stands right there by the river, at (296, 51) on our map, a short walk from the old bridge. In the game: a white wooden box with slats on legs, a rain gauge, and a book with a line for every day until somebody stopped writing. Mend it, and it tells you a day ahead when snow comes
- [ ] 40. **The kayak launch on the Baker River** (Chris, 2:31 PM). A [ramp of concrete](https://www.howsyourriver.com/access_sites/baker-river), at about (580, 687), inside the map we have. **A kayak makes no noise.** The one way to cross the valley that none of the dead hears. Two seats. The current takes you down, the way back is on foot
- [ ] 41. **The overlook** above the dam (Chris, 2:31 PM): the lake on one side, the whole town on the other. Field glasses on a post that still work when you put a coin in
- [ ] 42. **The substation in the hills** (Chris, 2:31 PM). The missing piece between the dam and the streetlights: the turbine alone lights nothing, the switches have to be thrown here. Once it hums, everything behind the fence is deadly, for you and for them
- [ ] 43. The lake with its boat ramp
- [ ] 44. The quarry, the dirt hills and the fort in them (Chris)

### The river opens and closes ways (Chris, 3:04 PM: "Sure")

Three states of the water, one number for the whole valley, slow enough that you see it coming over days:

| Water | When | What it does to the map |
|---|---|---|
| **Low** | Late summer, dry weeks | A gravel bar comes out in the **Baker River**. You wade across, up to the hips, slowly, no running, no shooting. Things that lay on the bottom for years lie dry |
| **Normal** | Most of the year | No wading. Bridges, the kayak, or the long way round |
| **High** | After about a week of rain, mostly in the late fall | Brown, fast, loud. The low bank is gone and so is what you left there. No kayak. **Only the bridges are left,** and everybody else who has to cross is on them too, the dead as well |

- **The place to wade is on the Baker River, not on the Skagit.** The Skagit is too big for it: 15,040 cubic feet a second on average, [measured over 77 years](https://wa.water.usgs.gov/data/realtime/adr/2001/data/12194000.2001.sw.pdf). On the Skagit, low water only opens a side arm to a gravel island, with something on it
- **You start on October 25, and the rains are just beginning.** So the crossing is there in the first days, and one morning it is not. Nobody tells you. If your house is on one side and your truck on the other, that is your problem
- **How you can tell:** a post with numbers on it at the old bridge, wet stones above the water line when it falls, a different sound at night when it rises
- **Fair:** the water never takes your house, your chest or your truck, only what lies loose on the low bank. It rises over a day, not in a minute. If you are standing on the wrong side, a bridge is always open, only longer
- **The dead** do not wade at high water. They get carried off, and hang in the branches downstream. That is a way to use it
- Real numbers for the days come from the river list in [REAL_VALLEY.md](REAL_VALLEY.md). Until that is fetched, it follows our own rain
- Comes after the bigger ground (`wip/map`) and the rain, because it needs both

## Around town

- [ ] 45. The airfield with its six hangars
- [ ] 46. The RV park (Chris)
- [ ] 47. The trail where the railroad was

**47 places. One is finished, one is half done.**

## One that is only ours (Chris, 2:36 PM: yes)

- [ ] 48. **A small burial ground of our own on the hill.** A quiet place: no dead, no loot. Details in the private notes

## New on Jan 1, 2027 (Chris): they really exist

- [ ] 49. **The dam warning siren** on a tall pole in town, a locked box at its foot. Later you can switch it on, and it draws the dead from the whole valley
- [ ] 50. The clinic, small and modern. If ours is in the right spot, it is marked
- [ ] 51. The dentist in an old shop on Main Street
- [ ] 52. The ambulance station
- [ ] 53. The food bank on Main Street
- [ ] 54. The community center at the end of the trail
- [ ] 55. The gas station on the highway with a drive-in burger place beside it
- [ ] 56. The hardware store with a yard. If ours is in the right spot, it is marked
- [ ] 57. The auto parts store and a tow yard
- [ ] 58. The county road yard: a big shop, a sand pile, a fuel tank
- [ ] 59. The cement company's office with walls ten inches thick. Check first if it is the same building as number 10
- [ ] 60. The motel with a restaurant on the highway
- [ ] 61. The garbage and recycling station east of town

## Places to add, and things to find (Chris, evening of Jan 1, 2027)

- [ ] **Chris:** a sheriff station. It is a building of its own and it is missing on the map (number 12 has the sheriff inside the town hall)
- [ ] **Chris:** a pawn shop, as a new building. The video store, the laundromat and the pizza place in the strip mall stay
- [ ] **Chris:** a hunting cabin at the end of the dirt road that leads away from number 31
- [ ] **Chris:** every bigger place has one special thing of its own. Everybody who plays can find it once, and there is no second one. You can craft something like it, one step worse. The list is private
- [ ] **Chris:** some places are locked, and you work your way up to them: bolt cutters, then a lockpick, then a grinder, which is loud
- [ ] **Chris:** balls lie about, and you can pick them up and throw them
- **Chris:** forget everything outside of this town for now. It is the only map there is
- [ ] **Chris:** a lot more bushes, everywhere. Nobody has cut anything back for 18 years. Thickest by the woods and the river, overgrown in town. It belongs to the aging, so it comes once the buildings stay put

### A second place: the river camp

- [ ] **Chris:** you can build and hold more than one place. Down at the lower river by the kayak launch (40): a little house, a dock to fish from, and your things down there. It is far from home, all the way across the map by the highway, so it is worth staying a few days
- **Chris:** it is the test for having several bases, before other towns open
- [ ] **Idea:** trout all year, salmon only in the fall
- [ ] **Chris:** the dock has a roof, so you can sit there. **Yes:** a bench under it, and sitting on it is a short rest

## Not in the game, and why

- **Forest Park Cemetery.** Real people of this town lie there. On our map there are trees in its place: no stones, no names, not its shape, not its style. **Chris, 2:36 PM:** "I would 100% not want to use the actual real cemetery. I want to pay respect and do what's right." The game gets one of its own (48)
- Nothing of the tribe whose land this is
- The house of anybody who lives there. Their houses stand on the map, they just are not theirs
