# Phase Tracker

*Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

The big picture is in [ROADMAP.md](ROADMAP.md). Tick boxes here only.

**Updated:** Dec 30, 2026, 11:45 PM

## Start here

**Read [TWO_LANES.md](TWO_LANES.md) first (Jan 1, 2027).** It is the newest list and replaces everything below that is not done yet.

**[TONIGHT.md](TONIGHT.md) (Dec 30, 2026, 11:45 PM)** is newer than the rest of this page: what the game is about now, who works on what, and what the laptop does next.

*Where the work stopped on Dec 30, 2026. Whoever goes on, Chris or an AI tool, begins with this part.*

**Where it stands:** everything that is finished is on `main` and live. Types, all 1,113 tests and the build pass. The live site was played through in a clean browser at 4:05 PM (title, new game, pause, pack, phone, cooking, handing things to Wes, pump, rifle, truck, Compatibility mode, Low), and the start, the phone's map, cooking and the truck again at 4:30 PM with everything in it. No errors.

### Tonight comes first: two players (Chris, Dec 30, 2026, 5:19 PM)

**The laptop does this `[claude]`.** Points 1 to 4 and 6 are done: two players see each other ([picture](pictures/2026-12-30/1727-two-players.jpg)), playing alone is untouched, the relay is up, and two copies of the finished game played over it. Point 5, two devices, is done too: Chris played with a friend over the live site. **Now point 7, the same world for both:** the dead, the doors and boards, what is in drawers and pockets, what you take from the land or take apart, what you build and put down, and the trucks are the same since the evening ([boards](pictures/2026-12-30/2046-same-boards.jpg), [a hut](pictures/2026-12-30/2116-same-hut.jpg), [riding along](pictures/2026-12-30/2157-ride-along.jpg)). Patching each other up and helping each other up is in as well ([a hand up](pictures/2026-12-30/2218-helped-up.jpg)), so the list in point 7 is built. **Chris has not seen it yet:** the boxes stay open until he has. **What was still separate is the same now too** ([a deer in his arms](pictures/2026-12-30/2251-carried-deer.jpg))**:** the animals, a dish on a fire, the fires of the town's camps, bait, dropped bags, what is marked out to build, sitting down and carrying a deer. Left out on purpose: standing in the truck's bed while the other one drives, shooting out of it, and a crash that hurts both. **Next: Chris's own notes, he has a lot of them.** The list, in order, is in [PLAYING_TOGETHER.md](PLAYING_TOGETHER.md), under "Step 1, a first try". In short: see the pretend player and the two windows work, make sure playing alone is untouched, put it on `main`, put up the relay on Chris's own Cloudflare login (he said yes), then two devices. The room code is his to type and never goes into this repo.

**Push to `main` rarely, all of you.** Every push to `main` makes a new version of the live site, also one with nothing but notes in it, and Vercel's free plan takes about 100 a day. It was used up on Dec 30, 2026 at 5:51 PM. So: the day log and the plans go out together with the next piece of the game, not alone.

The chat keeps the plan and leaves `game/src/net/` and `relay/` alone. Step 11 (your companion hands you things), seeds in the stores, and solar and water wait until two players can walk around together.

### Concrete first, Rockport is on hold (Chris, Dec 30, 2026, 8:50 PM)

**Nobody starts anything inside Rockport until Chris says so.** Everything goes into getting Concrete right: its houses, shops, streets, woods, river, loot, animals and the dead. Rockport stays as it is. You can still drive there, and it must not break. What is marked "on hold" further down waits with it. New things to find go in and around Concrete.

**What Chris wants there (Dec 30, 2026, 8:54 to 9:05 PM).** The buildings look great, but they feel almost empty. In this order. The chat does these `[claude]`, one after the other; the laptop goes on with the same world for two players.

- [x] **What you find depends on the place.** The feed store has seeds and fertilizer, the drugstore medicine, the hardware store nails and tools, the auto shop car parts, and so on. Racks with something for sale on them can be looked through, and say what they are ("the seed packets"). Your companion goes to the right shop too. Fertilizer is new: dig it in, and what grows there needs about a third less time. Rules in `loot/shops.ts` `[claude]`
- [x] **No more haze in doors and windows.** Every pane you can go through or shoot out had a gray film over all of it. Now you see through, the sky shows in it at an angle, and the dust sits at the edges `[claude]`
- [x] **Burn barrels that were there before you.** Eight, behind buildings in Concrete. Throw a branch in, cook on it, or take it apart in Build ([PEOPLE_AND_PLACES.md](PEOPLE_AND_PLACES.md)) `[claude]`
- [x] **The phone runs down in your pocket too,** about four days from full, so you need power: a running generator, or a truck with its engine on `[claude]`
- [ ] **The truck is a find.** It stands up on the lift in the auto shop on Main Street. To get it down you need power: carry the generator there from the workshop, start it, lower the lift, and roll up the big door. So you walk at first, and the generator is the key. In a new game there is this one truck. Old saves keep the trucks they have. The steering wheel sits too high and no hands are on it: that is fixed in the same step. On `wip/truck-find` `[claude]`
- [ ] **The truck becomes an old square pickup** (Chris, 9:45 PM: "it definitely does not fit this world, but I feel we can definitely turn it"). Two seats, square like the ones from the late seventies and eighties, a mix, no maker. Plain steel rims. The racks and bars still fit. It gets the same worn paint as the parked cars, milder, because it stood indoors. Later a camper for the bed, found in somebody's yard. Next, on `wip/truck-square` `[claude]`
- [ ] **Little habits in the truck.** Your companion brushes her hair back, looks out of the window, and after a fight folds the visor down and wipes her face in its mirror. On a quiet road one hand is enough for the wheel. After that, on `wip/truck-habits` `[claude]`
- [x] **Many different cars, not one again and again.** Eleven models in place of three boxes, in seventeen colors, with rust, faded paint, dirt and moss: a boxy gold station wagon near where you start, a square and a round sedan, a hatchback, a coupe, a wagon with wood on its sides, a van, a four by four, and three pickups. No two of the same model share a color. You see the seats through the windows, and you can get into every one of them once you have looked through its glovebox. None of them runs, and none makes a sound. From afar each is a plain copy, so it costs hardly more than before. Numbers in `world/cars/models.ts`, shapes in `body.ts` `[claude]`
- [ ] **More in the rooms.** Every shop and house gets more of what would stand and lie there: goods on the floor, boxes, papers, dishes, clothes, things people left in a hurry.
- [x] **The companion's page was a wall of text.** Look at your companion and press G: a small menu with five columns, where you switch on what you want. The game goes on behind it. The big page has the same switches and no explanations any more. Rules in `friend/menu.ts` `[claude]`

**Written down for later, not started:** real sounds ([SOUNDS.md](SOUNDS.md)), a place somebody already made safe, a couple of people who live in a town ([PEOPLE_AND_PLACES.md](PEOPLE_AND_PLACES.md)), and the utility truck that turns the power back on ([POWER_AND_WATER.md](POWER_AND_WATER.md)).

### Handoff notes, Dec 30, 2026

1. **New today:** 26 weapon parts and a Weapons tab, a new sawed-off, pistol and pump shotgun, **the hunting rifle**, old roads and sidewalks in both towns, cooking with 12 recipes, rounder menus, more light in the woods by day. From the chat: a crowbar, sitting down, trees that stay felled and grow again, talks that come from what just happened, and since 4:30 PM wild food that goes bad, recipe books and the phone's own map ([WILD_FOOD.md](WILD_FOOD.md)). The needles on the truck's dash move.
2. **Faster? Yes.** Low on the small graphics chip: 61 fps on average, 54 this morning, and the slowest moments went from 24 to 30. The stops right after you pick a hero are less than half as long. The rifle and the light in the woods cost nothing.
3. **Play on Medium on the strong AMD chip:** 88 fps on Main Street and 62 in the Deep Woods, against 62 and 33 on High. A gaming laptop starts on Medium by itself now. If Settings still says High or Auto (High), pick Medium there. On the small chip stay on Low.
4. **Left out:** your companion handing you things with a real hand (step 11), because the chat was working in `game/src/friend/` until the end of the day. High on the small chip was not measured: Medium is already too slow there.
5. **Try first tonight:** the hunting rifle, in the chest of the camp south-east of town, and a deer to go with it. Then cook that meat at the fire: raw, it goes bad after 2 days. Then take the truck to Main Street, with Medium on.
6. **Nobody has listened to the sounds** of the pump, the rifle and the cooking yet. Say what sounds wrong.
7. **Go on with:** step 11, then "If there is time left" below, from the top.

### Today: seven hours, and a game to play tonight (Chris, Dec 30, 2026)

**What it is for:** tonight Chris wants to sit down and play: run around, loot, shoot the dead, live the loop. No late game. When two things compete, the one he will notice tonight goes first.

**What matters now (Chris, Dec 30, 2026, 10:38 AM):** living on the map from day to day. Loot, salvage whatever you need, cook, clean, kill the dead, do what you would normally do, and make better what is already there. **Building and the tower defense are on the back burner:** they stay in and must not break, but nobody works on them now.

**Fixes come before new guns and new looks (Chris, Dec 30, 2026, 11:46 AM).** Step 7, playing the loop and fixing it, decides whether tonight is good, so nothing takes time from it:
- It starts by 5:30 into the run (about 2:05 PM), or sooner if the menus are done sooner. A menu page that is not finished by then stays as it is now.
- If the guns run long, the hunting rifle, the revolver and the submachine gun wait for tomorrow. The sawed-off and the pump come first.
- Whoever works on the guns helps with the fixes from then on.

He asked for this list so the work can go on without him. It counts as his go: do not wait for him to try the game or to say yes to a step. Work down it in order, and change the State column with every push, so he can see from anywhere how far it is.

**What is happening right now** is in [DAY_LOG.md](DAY_LOG.md), written while it happens. Pictures from the game that go with it are in [pictures](pictures/README.md).

| Step | What | Starts at the latest | State |
|---|---|---|---|
| 1 | Make it safe, and measure | 0:00 | done `[claude]`: six branches on GitHub, 14 rows in the speed log |
| 2 | Speed | 0:30 | done `[claude]`: the stops at the start are less than half as long, 14 new rows in the speed log |
| 3 | Weapon parts | 2:00 | done `[claude]`: 26 parts and a Weapons tab |
| 4 | Roads | 2:45 | done `[claude]`: old asphalt, broken edges, gravel and sidewalks in both towns, and faster than before |
| 5 | Cooking, with real recipes | 3:30 | done `[claude]`: 12 recipes over a campfire, a wood stove or a fire barrel |
| 6 | The menus: rounder and more modern | 4:30 | done `[claude]`: one round corner everywhere, fewer frames, one look for what is chosen |
| 7 | Play the loop as Chris will, and fix what is wrong | 5:30 | done `[claude]`, 2:15 PM: every line below was played through, and what got in the way is fixed. The boxes stay open until Chris has seen it |
| 8 | Hand it over | 6:30 | done `[claude]`, 4:20 PM: speed run, a last look at the live site, and the handoff notes above |
| 9 | **The hunting rifle** (Chris, 2:45 PM). The model is in the game already, its bolt has to be cut loose. Something to hunt with tonight. Where it is found: [WEAPONS.md](WEAPONS.md) | after the speed run | done `[claude]`, live since 3:57 PM: made new in code, with a bolt your right hand works after each shot. It lies in the chest of the camp south-east of town, with nine rounds |
| 10 | **More light in the woods at noon.** A little, so you can see the ground and what stands there. Nights stay as they are. Before and after pictures of the same three places | after 9 | done `[claude]`, live since 4:03 PM: about three quarters more light on the ground deep in the woods by day. Open land, dawn, dusk and night are as they were |
| 11 | **Your companion hands you things.** A hand held out with the thing in it, and yours takes it. Both ways. Pull `main` first: the chat is in `game/src/friend/` until about 5:00 PM | after 10 | left out today `[claude]`: that folder belongs to the other chat until the hard stop. First thing for the next run |
| 12 | Hand it over again: a short speed run of only what 9 to 11 touched, and the handoff notes brought up to date | last | done `[claude]`, 4:20 PM: the woods run as fast as before, 61 fps on Medium on the strong chip |

- **HARD STOP AT 5:00 PM (Chris, 3:35 PM). He takes the laptop home then, and goes on from there tonight.** By 4:45 PM everything that works is on `main` and everything else is pushed on its `wip/` branch, with one line here on what is missing. After 4:45 start nothing new: write the handoff notes and the last line in the day log.
- **Steps 9 to 12 are new (Chris on the phone, about 2:45 PM): "I feel like we could do a lot more."** He wants the time until he is home used, so the run does not end at 3:34. Finish the speed run you are in, then go on with 9. The chat makes the wild food (below) at the same time.
- **Done early? Go on with the next step.** All twelve done? Take "If there is time left", from the top.
- **Not done in time? Leave it on its `wip/` branch,** write down what is missing, and go on. **Step 7 starts at 5:30 whatever is unfinished.** After that nothing new goes on `main`, only fixes.
- **`main` can be played after every push.** He may stop the work early. If something on `main` turns out broken and is not fixed within 15 minutes, take it out again.
- Helpers in their own copies are fine, but nothing else runs during a speed run.

**Four quick wins for tonight (Chris, Dec 30, 2026, about 1:30 PM).** Being made in the chat `[claude]`, on `wip/quick-wins`. Leave them alone, go on with 7 and 8.
- [x] A tree you felled still lies there when you load the game `[claude]`
- [x] The fishing rod is in your hands while you fish `[claude]`
- [x] A crowbar for taking things apart `[claude]`. Wood comes apart in about half the time, with a board more, and the dead do not hear it. It pulls boards off windows as well. The first one is with the tools in a shop or garage other than the workshop
- [x] Sit on chairs, sofas and beds, and let an hour pass `[claude]`. G to sit, G again for an hour, walk to get up

Each goes on `main` by itself when it is finished and tested. **Start step 8 at 3:00 PM all the same.** What comes in later the chat tests and looks at itself.

**Also from Chris this afternoon, being made in the chat `[claude]`. Leave `game/src/camp/felling.ts` and `game/src/friend/` alone today:**
- [x] A felled tree stays until you cut it up, also when you leave and come back. After that a new one grows from the stump, full size after four days in the game. Cut it early and there is less wood in it (2:27 PM). `[claude]` Live. The first day there is only the stump. Nothing comes up through a floor, a fire or the truck, and where you dig the stump out nothing grows again. Trees from an older save start growing when it is loaded. Up to 12 trees can lie about at once. Rules in `game/src/camp/felling.ts`, tests in `tests/survive.test.ts`
- [x] **Wild food, and recipes you find** (2:50 PM). `[claude]` Five wild plants, five new dishes, four recipe books that stay on their counters, fresh food goes bad, a berry that makes you sick, poisoned bait for the dead, and how fit you are. All of it in [WILD_FOOD.md](WILD_FOOD.md). Seeds and materials in the food stores are not in it yet
- [x] **The phone's map shows only the places you have found** (3:56 PM). `[claude]` There is no service, so no live dot for you or anybody else. Shops, campsites, viewpoints and the road out go on it when you get there. The companion's mark is off the big map: you see each other on the round one. Rules in `game/src/phone/found.ts`.
- [x] **The big map is dark where you have not been** (4:55 PM). `[claude]` Concrete is open from the start with all its names, because the two know it. Outside of it there is dark smoke over the land: Rockport opens about 80 m around you as you go, and the highway once you have come along it. The names of the towns around stay on it. The picture on your phone is dark in the same places. Your arrow, your truck and your own things always show. Older saves start with what they must have seen. Rules in `game/src/menu/fog.ts`
- [x] **A question at the end of the road** (4:56 PM). `[claude]` Rockport, how far it is, whether you have been there, and Yes or No (Y and N, or A and B on a controller). The truck brakes to a stop for it by itself, also at full speed. After a No you can go on driving about, and G at the end of the road asks again. Rules in `game/src/travel/edge.ts`
- [x] The two talk about what just happened. No canned jokes: all 24 of the old ones come out. Nora is the older sister and has the brains, Wes the younger brother who knows the woods. He teases, she puts him in his place (2:02 to 2:22 PM)
- [x] A memory for each of them: how long a trip took, how a fight went, what they already said. Short quiet talks by the fire that hit the spot, never the same twice, even after 100 days. The game stays quiet most of the time (2:12 PM). `[claude]` Rules in `game/src/friend/memory.ts` and `talks.ts`, about 60 talks. At most one in an evening, by a fire after dark or when you sit down, and every second evening at most. How much they talk is on their page

**Extra task from Chris, Dec 30, 2026, 9:41 AM: pictures to show somebody.** State: done `[claude]`, 12:20 PM

He wants a few screenshots of the game itself today. Give this to a helper in its own copy, as soon as no speed run is going. The steps go on meanwhile.
- 8 to 10 pictures of the newest version on `main`, on High if the laptop can hold still for it, 1920 x 1080, the real game and nothing painted over.
- The old bridge in the morning, Main Street, deep woods, the river, one or two of the shops inside, Nora up close, a house built from the kit with furniture and lamps at night, the dead coming down a street, the pistol or shotgun in the hand, and driving the truck.
- Without the fps line. Look at each one first: nothing missing, nothing half loaded, no error on screen. Leave out what does not look good.
- Save them as `.jpg`, under 500 KB each, in `docs/pictures/2026-12-30/`, named by what they show. Push them, and write the time in the day log, so he can get them from anywhere.
- After step 6, two more: the new start menu and the new pause menu.

**And pictures all day long (Chris, Dec 30, 2026, 10:11 AM).** He follows the work by its pictures and gets them sent as they come in, about once an hour.
- Every step from 3 on: 2 to 4 pictures of what is being worked on. Before and after from the same spot where something changes: a gun with and without parts, a road, a house on its land, a menu page. In step 7, one for each part of the loop.
- Push them as soon as they are good, also when the step is not finished. Say "not finished" in the caption then. At least one push of pictures an hour while there is something to see.
- They go where all the others go: [pictures](pictures/README.md), with a caption, the time and the step. Not during a speed run.

**Extra task from Chris, Dec 30, 2026, 10:44 AM: the game next to real life.** State: done `[claude]`, 12:20 PM: all eight places have both pictures.
- [REAL_PLACES.md](REAL_PLACES.md) lists main places and a real photo for each. **Open each photo's page first and check the license,** because nobody has. Then download it, under 500 KB, as `docs/pictures/places/<place>-real.jpg`, and credit it there and in `CREDITS.md` in the same commit.
- Look for the three places that have none yet: the Baker River, and the bridge and the highway at Rockport.
- Then take the game's picture again from the same spot and angle as the photo, on High, without the fps line: `<place>-game.jpg`.
- Put both in the table, with one line on what is the same and what is not.

**1. Make it safe, and measure.** Bring the six local branches to GitHub, so they are not only on one laptop. Commit what is loose, then push each under a plain name: `wip/speed`, `wip/weapon-parts`, `wip/buildings-in-land`, `wip/trees`, `wip/roads`, `wip/cars`. Only `main` goes live, so this does not touch the game. This repo is public: check rule 9 in [RULES.md](RULES.md) on each branch first, and leave out any file that fails it. Then the full run in [SPEED_LOG.md](SPEED_LOG.md) on `main` as it is.

**2. Speed.** Chris, after a first look: "it is a little laggy". Finish the second part (`wip/speed`, G.1). Leave the numbers on the strong graphics card open for him. Then find what stops the picture in the first four seconds after you pick a hero, and write down the longest stop before and after, on a first visit and on a later one. Then the full run again.

**3. Weapon parts** (`wip/weapon-parts`, H.1c). Run tests and build on it, and fix the three small faults of the tab. With no part on it, a gun has to look and shoot as it does now.

**3b. The guns, a line of work of its own (Chris, Dec 30, 2026, 10:20 to 10:25 AM).** State: the pistol, the sawed-off and the pump are in. No new gun today: the helper plays and fixes

Put the weapon parts live, then go straight on to the roads. **A helper does everything below in its own copy** (`wip/guns`), in this order, while the steps go on. It stops during a speed run. Each piece goes on `main` alone, when it is finished. One finished gun is worth more than three half ones. The whole plan is in [WEAPONS.md](WEAPONS.md).

1. **The double barrel, made over.** Chris: it "needs a huge overhaul". It is a sawed-off now: short barrels, no shoulder stock, worn and ordinary, a throwaway gun. Hands that close round it: in the hand today, the fingers of the right one lie open along the wood. It takes cloth and a finish, nothing else. The other shotgun parts wait for the pump: nobody finds or makes them until it is in, and what a save already has stays in the pack.
2. **The pistol: done `[claude]`, in the chat.** The slide is 26 by 28 mm (it was 30 by 38), in dark worn steel with scratches, and the frame is slimmer. The sight line is at 65.4 mm now (`SIGHT_LINE`), and the muzzle, the hand on the slide and the places for parts moved with it. All tests pass. Looked at with `?gl&tier=low`: at the hip, at the eye, reloading, and with the dot sight, muffler and light. **Not looked at yet: WebGPU and High, and the other parts on it.** Do that before fitting parts in 4. In your copy of `guns.py`, take this one's pistol part.
3. **The pump shotgun: done `[claude]`, in the game since 12:57 PM,** and the shotgun parts move over to it. It lies in the case under the counter of the sporting goods store on Main Street.
4. **Every part adjusted to the weapon it is on.** Now that the guns have their shape, so nothing is fitted twice.
   - **What it does:** a part gives the same percentage on every weapon today (`does` in `gun/parts.ts`). Let a weapon have numbers of its own where it would really differ: a rubber sleeve does more for the pump, which kicks hard, than for the pistol. The rules in the tests stay: better at something, worse at something, never simply the best.
   - **How it sits:** a place, size and angle of its own on each weapon. The dot is where the shot goes, and no finger or barrel goes through a part.
   - **What fits where** goes by the places a weapon has and what kind it is, not by its name, so the next gun gets its parts by saying which places it has.
   - **The Weapons tab** says for each part which other weapons it fits.
5. **The hunting rifle,** then **the wooden bow you make yourself** (Chris, Dec 30, 2026, 12:15 PM), then **the old revolver,** then the submachine gun. The bow is not for today.

- **Up front you have** the pistol, the sawed-off and the hunting knife, all of them ordinary, and few rounds. Every other gun has to be found, in certain places on the map. The first places are in WEAPONS.md.
- **Nothing new once the run is 5:15 old (about 1:50 PM).** What is not done by then stays on its branch, and step 7 is played with the guns that are in.
- Pictures: each gun in the hand, at the eye and with parts on, and the double barrel before and after.

**4. Roads** (M.3). Done and on `main`: worn asphalt with cracks and patches, edges that crumble into the gravel, wheel tracks on the forest roads, and sidewalks of separate slabs with curbs.

**5. Cooking, with real recipes** (H.21, H.30 step 2). Done and on `main`. At a campfire, a wood stove or a fire barrel you pick a recipe on the Crafting tab, under Cooking: what goes in, what you have, where to find the rest, and what it does for you. Then you see it cook in the pot or the pan, and take it off before it burns. The big close-up screen with its pictures comes later.

**6. The menus.** Chris: the start menu and the pause menu are "looking a little boxy". He wants them rounder and more like today's big games, with the feel of Red Dead, Grand Theft Auto, Dune and Conan.
- The feel, not the thing: no layout, icon, font or picture of theirs (see "Reinvent, do not steal" in RULES.md).
- Start menu and pause menu with all its tabs. Corners are 3 and 4 px nearly everywhere in `game/src/style.css`. Make it one value and larger, and use it everywhere. Fewer boxes inside boxes, more room, one thing that is clearly chosen, soft moves between pages.
- Keep the logo, the colors, the fonts, the words on the buttons and the approved HUD layout. It still has to work with a mouse, keys and a controller, and be read from a couch.
- Keep a picture of each page before and after for him. The big redraw in [MENU_LOOK_BRIEF.md](MENU_LOOK_BRIEF.md) comes later.

**7. Play the loop as Chris will.** The built game, a new game on Normal, from the title, with real keys and without the Mods tab unless it says so. Write down every fault, then fix what is broken first, what is annoying second. No new features here.
- [ ] Title, pick a hero, and you can move. No error in the console, no long stop
- [ ] Search a house, find the hammer in the house by the old bridge, take a few things apart for planks and nails
- [ ] Shoot: pistol, shotgun, aim, reload, knife. The dead see you, come, fall, and can be searched. You are not out of rounds in the first hour
- [ ] Take over a house: clear it, shut and board it, make it yours, sleep there
- [ ] Move in: bed, lamp, storage box, stove
- [ ] Eat, drink, light a fire, boil water, cook three of the recipes from what you found
- [ ] A whole day of ordinary life: loot, take things apart, hunt or fish, pick or water the garden, cook, come home. Nothing in it is a dead end, and you always know what you could do next
- [ ] Get through a night in it: they go for the open way first, the door and walls hold or break as they should, you can mend them, and morning comes
- [ ] Your companion (H.37, new since about 1:50 PM): beside you on a walk, about you when you stand, indoors, at your back when the dead come, a joke or two, and both of you in the truck
- [ ] Die once. You wake up where you should, and your bag is where you fell
- [ ] The build menu still opens, and one wall goes up and comes down. No more than that
- [ ] Save, close the page, open it again: everything is there. A save from before today loads too
- [ ] One horde, started from the Mods tab
- [ ] The same start once more with `?gl&tier=low`, up to the first house you search

**8. Hand it over.** Tests, build, the full speed run, then look at the live site. **Then Medium and High as well,** because Chris asked today how Low, Medium and High compare and nobody has measured it: `?tier=medium` and `?tier=high`, Main Street and Deep Woods, both ways of drawing, 8 rows in the speed log. The small chip will be slow on High, and that is a result too. Write in the handoff notes, in under 10 lines: what is new, what was left out and why, whether it got faster, and the first three things to try tonight.

**If there is time left, in this order**

1. The small faults below.
2. Guns that feel better (H.1b): a kick of its own for each, brass and hulls that fall, smoke, better hit marks. In code only.
3. Gun art, ready for Chris: he says it has to be dealt with at some point. Pictures of both guns in the hand, what looks wrong, and a prompt for each. He makes the models. No Meshy credits.
4. Ordinary life: sit on seats, a crowbar for salvage, planters that grow, and the first small piece of cleaning up a house of your own (S.14): bag the junk, sweep, wash a window. No timer, never needed, and you see the difference.
5. New trees (`wip/trees`, M.2), **on their branch only.** Chris says the woods look great as they are, so new ones do not go on `main` until he has seen both. Fix the thin crowns, the white specks and the green, and take pictures side by side.
6. Parked cars (`wip/cars`, M.3), on their branch.
7. **Buildings that sit in the land** (`wip/buildings-in-land`, M.3). 8 tests fail. It goes on `main` only when every test passes, every door in both towns can be walked through, and an old save loads with its houses, boards and boxes in place. Otherwise it waits on its branch.

**Not today:** anything new for building, traps and the maze, power, traders, more houses to go into, more towns, playing together, world events.

**What only Chris can decide stays open.** Put it under "Waiting on Chris" and go on. He will send the names for the two heroes. Until then Nora and Wes stay as they are.

**His first look, Dec 30, 2026:** the trees, the wilderness and the inside of the houses look great. The menus are boxy, the guns need better art at some point, and it is a little laggy. He has not tried the rest.

### After today, in this order

1. **What Chris says after playing.** That comes before everything else. Keep one game tab open, more of them slow each other down. F9 measures the speed, and **Copy result** copies it for the chat.
2. **What is still half done.** The table says what is missing.
3. **Then the next big ones:** cooking you can watch (H.21, H.30), the first trader (5.8), and 12 to 15 more houses to go into in Concrete (M.3, stage 2). The ones in Rockport are on hold.

**Half done, each on its own branch on GitHub**

| What | Task | State | Branch |
|---|---|---|---|
| Buildings that sit in the land and not on blocks of concrete | M.3 | 8 tests fail. **Do not merge** | `wip/buildings-in-land` |
| New trees with real bark and branches | M.2 | Seen on its own test page only. Thin crowns, white specks, too green | `wip/trees` |
| A small graphics chip draws the older way (WebGL), 13 to 20% faster there | G.1 | Works. Missing: a look at the picture on such a chip, the loading time and the first seconds measured, and laptops with two chips of one maker. `?gpu` switches it off | `wip/small-chips` |

Three of them began about 40 commits before today's work. For each: bring the newest `main` into it, finish it, check it, look at it in the game, and only then put it on `main`.

**Before anything goes to `main`:** in `game/` run `pnpm test` and `pnpm build`. Then look at it in the game three times: as usual, with `?gl` in the address (browsers without WebGPU), and with `?tier=low`. Then the short run in [SPEED_LOG.md](SPEED_LOG.md). A push to `main` is live about a minute later.

**Small faults we know of**

- Some rooms are quite dark at noon. That waits for Chris's word on the new look. The woods are lighter since Dec 30.
- In some town houses the stairs cut across a window.
- The light of a lamp you put up goes through inner walls.
- In the truck: no hands on the wheel, and the mirrors are plain gray.
- For about 4 seconds after the title, short presses on a controller do nothing.
- Watering the garden uses no water and shows no stream.
- "The Big River" in the Mods list puts you inside a bush.
- A dark patch where the road ends under the east end of the old bridge.
- A campfire you make can stand in a fern, and the fern goes right through it (seen at the first camp, Dec 31, 2026).
- One parked car in Concrete (near x 380, z 110) stands on a slope and leans far over to its side.

**Nobody has tried yet:** a controller with the build menu, the companion's ring and taking things apart; a real Firefox on Linux, an older Mac and a gaming PC; driving and a horde in a browser without WebGPU.

**Waiting on Chris:** names for the two heroes (H.23). His traced buildings (M.7). How the graphics (G.1) and the controller (H.13) do on his gaming PC. How Easy and Hard feel (S.10). Whether the revolver and target pistol become real guns. All open questions are in [QUESTIONS_AND_IDEAS.md](QUESTIONS_AND_IDEAS.md), under "Asked since".

**On hold:** playing together (H.4, not designed), [communities and more companions](handoffs/UNINVITED_DEAD_COMPANION_AND_CHARACTER_DESIGN.md), the trailer (8.4, a future DLC), and tasks 0.1 to 0.8. Rules for more models are in [MESHY_LIST.md](MESHY_LIST.md) and [ASSET_ANCHORS.md](ASSET_ANCHORS.md).

## How far along

| Done | Phase | What it is |
|---|---|---|
| 90% | Phase H | Moving, guns, bodies, loot, food, animals, day and night, saving, HUD, menus, controller and test tools |
| 84% | Phase M | The map |
| 72% | Phase G | Graphics: the game tunes itself, every browser, light at night, better effects |
| 75% | Phase S | Taking over a house: doors, boards, and nights that can go wrong |
| 6% | Phase 0 | Prove the trap maze is fun |
| 10% | Phase 1 | One Open House (the first full night) |
| 30% | Phase 2 | Real neighbors |
| 60% | Phase 3 | A builder worth the maze |
| 0% | Phase 4 | Power |
| 30% | Phase 5 | The valley |
| 15% | Phase 6 | The five-day life |
| 0% | Phase 7 | More ways to be a bad host |
| 72% | Phase 8 | The El Cajon truck |
| 25% | Phase 9 | Give it away |

These are estimates of what is built, not of what Chris has approved. Phases 1, 2, 5, 6 and 9 count parts that were built early under H and M: guns, zombies, the land, stragglers, the loading bar and the live site. Update this table with every task.

**Tick a box only when it works in the game and Chris has seen it.** Phase 0 and 1 are written out in full. Later phases get written out when we reach them.

## Chris's list, Dec 30, 2026 (his order, comes before everything below)

| Done | Step | What it is |
|---|---|---|
| 100% | 1. Small things | Found by playing from the title to Rockport: a real flame, berries the right size, a small light at the road out of town, wood counts toward the goal you have, the menu steps aside when you make a fire or a box, no news told twice, a line out of the flyover photo |
| 100% | 2. The pause menu | H.16. Codex started it, Claude finished it |
| 100% | 3. Nora's new head | Chris's own head on her body, with her glasses, earrings and loose strands. She blinks, and looks at you when you are near (H.23) |
| 85% | 4. Playable for everybody | "Not everyone's computers are the same and not everyone's browser is the same." Every browser on a computer can play now, also without WebGPU, and there is a Compatibility mode in Settings (G.1). Loading is about 40% shorter. A street takes about 180 fewer drawings a frame, most of them shadows. The first opening of the phone or the build menu no longer stops the game, and the stops at the start are less than half as long. Left: the numbers on other computers |
| 100% | 5. Colors of a world after an outbreak | "Make this place less bright": low cloud and smoke, haze between the trees, duller greens and blues while blood, brick, fire and skin keep their color, darker nights. The sky drifts between closed and broken cloud from day to day |
| 85% | 6. Building | "Take ideas from the best building games". Live: 14 pieces drawn anew, 16 wall materials, a menu with pictures of the real materials, changing a piece where it stands, undo (H.30). And 89 things to place: beds, tables, storage, stoves, lamps that light the room, rugs, pictures, fences (H.33). Left: sitting on seats, planters that grow, saving a design |
| 90% | 7. The companion | Built: keeps a distance on the lookout or covers your back, warns you, fetches by kind, gathers wood, logs, fiber and stones, mends, brings you what you need badly, and says what to do next. A ring of orders on J and a clean page (H.27). Left: garden, hunting and fishing with you, sitting on your seats, a voice |
| 90% | 8. Take things apart | Built: hold the use key on nearly anything in the rooms and streets and it comes apart into planks, nails, scrap, cloth and parts, a car in three goes. Your companion can do it for you (H.36). Whole houses stay. A crowbar does wood faster and quietly |

- [ ] Chris has seen each of them

## Phase H: Handling and movement (top of the list)

Chris's targets: Red Dead, GTA, Call of Duty, Battlefield. Each step waits for him to try the one before.

### [x] H.1 How you move and handle a gun, in first person
- **Built Dec 28, 2026:** gun bash with a push back, leaning (walls stop it), crawling, climbing up to 2.25 m and going over thin things, gun lowered at a run and pulled up at a wall, recoil that settles, an unsteady aim, shots that stray more when you move, and a crosshair that shows it.
- Every key can be changed in Settings on the front page (`game/src/player/keys.ts`, `settings.ts`). Ctrl is refused: Ctrl and W closes the tab.
- Climbable now: the roadblock on Main Street (`roadblock.ts`), the crates, counter and low shelves in the shop, logs and boulders. Building walls and bridge rails are not.
- Rules: `player/stance.ts`, `player/walker.ts`, `world/climbs.ts`, `gun/rules.ts`. Tests in `tests/moves.test.ts`. `player/state.ts` is the one record for H.3.
- Rules as pure functions with tests. No new art needed.
- Chris played it, Dec 28, 2026: "feels good"

### [ ] H.1b Hands with a life of their own
- [ ] **Eating, drinking and the flashlight in your hand. Built Dec 29, 2026, merged:**
  - The left hand brings up the very thing you eat or drink. Bottles and cans tip to your mouth. Solid food is gone in three bites. Each mouthful makes a sound.
  - Eating takes 2 seconds and drinking 1.8. Both took 1.1 before. It counts only when finished, so breaking it off wastes nothing.
  - The flashlight is in the left hand with the pistol and the blades, and strapped to the barrel of the shotgun. The hand puts it away to reload, eat, search or climb, and the light stays on.
  - Bodies others see do all of it too.
  - Rules in `player/meal.ts`, how things sit in the hand in `gun/props.ts`, tests in `tests/meal.test.ts`. The items themselves are in `hud/things.ts`, shared with the small pictures.
- [ ] **Hands that do things. Built Dec 29, 2026, on `main`:** Chris: "I need actions", loot moves for the left hand, body moves for every action, and guns placed on the screen the way big shooters place them.
  - The left hand does what you do: press, push or pull a door, turn a tap, lift a lid, take, put down, go through pockets, search a drawer, pick berries, pull branches, fill a bottle, drink from your palm, pour, pull a cord, sow, help up. What you got is in the hand as it comes back.
  - Bodies others see, and your companion, do the same: they kneel, bend and reach, and the gun goes down to the hip meanwhile.
  - Felled trunks are cut up with three blows of the hatchet, held in both hands. So is the swing at a tree. Without a hatchet you pull it apart by hand.
  - Filling, pouring and the cord take a moment now. They used to be done at once.
  - Guns sit lower and more to the right, and lean a little into a step to the side.
  - **Every thing has an anchor:** its real size, and where the palm goes on it. The fingers and the thumb close until they touch. One of a thing, not the whole bundle: one stick, not five. Rules in `player/anchors.ts`.
  - **Not in the hand, because it is too big or floppy (Chris: "some items don't need to be in the player's hand"):** generator, logs, planks, bedroll, fishing rod, clothes, truck parts and old handguns. They go straight to the pack, and the empty hand shows the move.
  - Food is opened: the bottle without its cap, cans with their hole or lid, crackers out of the box, trout on a stick, stew in a bowl.
  - Moves in `player/deeds.ts`, tests in `tests/deeds.test.ts`.
  - Not yet: two hands for big things, hands on the fishing rod. Not tried: two players watching each other do it, and a controller.
- [ ] **New hands and arms. Built Dec 29, 2026:** Chris: "those hands still look terrible", and asked for an arm that is connected properly.
  - The arm is one piece now, from the cuff over the elbow to the shoulder (`gun/arm.ts`). It was five loose parts that only touched. The glove bends into the sleeve at the wrist.
  - Leather work gloves with seams, stitches, creases and a palm patch, painted by `tools/assets/glove.py` for the hand model we already had.
  - With the guns the wrists bent 57 to 96 degrees. Now 34 to 44. The shotgun is held anew with both hands.
  - Hot-wiring and boarding up a window use the same arm. Test in `tests/arm.test.ts`.
- [ ] **Weapons that react, aim and sit in the hands like real ones (Chris, Dec 29, 2026)** `[claude]`, a helper in its own copy, started Dec 29, 2026: kick, weight and sway for each weapon, aiming down the sights, and how the hands hold them.
  - **First part built Dec 29, 2026, in `main`, waiting for Chris to try it:** a new pistol and a new double barrel shotgun with a shoulder stock, made in code (`tools/assets/guns.py`). Hands that fit them without a finger going through anything, a trigger finger that lies along the side until you aim or shoot, and both reloads step by step. Other players and the companion hold the shotgun at the shoulder.
  - Not yet: a kick of its own for each gun, weight and sway, brass and hulls that fall and lie there, smoke, better hit marks.
- [ ] **A better bash (Chris, Dec 28, 2026):** one hand on the pistol. You step forward and reach out with the right hand to knock them back.
- Chris, Dec 28, 2026: one pose for everything looked awful.
- **Chris, Dec 28, 2026:** running with both hands up looks funny. He wants it more natural: maybe only one hand seen at a time, and the gun hand swinging with the run.
- **The run, built Dec 28, 2026, merged:** the arms swing from the hip, so one hand comes up as the other goes back. The gun hand swings too, with every weapon; the shotgun is carried in one hand. Steps are longer (2.1 m, was 1.25), so arms and view no longer pump too fast.
- **Parked (Chris, Dec 28, 2026):** still not good enough, but good enough for now. Come back to it with better hand art.
- **Built Dec 28, 2026:** arms that hang from the shoulders, leather gloves, and hands that wrap the grip. The gun is drawn nearer its true size.
- Each has its own motion: run (one hand with the pistol, across the chest with the shotgun), crawl, climb, jump, search, bandage, pills, swap, resting low, and looking the gun over when left alone. Finger off the trigger unless ready to fire.
- Searching and patching up take a moment (`player/use.ts`), and anything else you do breaks them off. Others see them too.

### [ ] H.1c Putting parts on your weapons (Chris, Dec 29, 2026)
- [ ] Chris has seen it: Esc, **Weapons**
- **Built Dec 30, 2026, merged:** 26 parts for the pistol, the shotgun, the knives and the hatchet: sights, muzzles, a light, magazines, grips, a butt pad, shell holders, handles, edges and finishes. All of them made up, no real makers.
- You find them or make them. The Weapons tab in the pause menu shows every weapon you have, what goes where, and what gets better and worse. Most go on anywhere; the big ones need a workbench or a table. You see your hands put it on, and you see it on the weapon from then on.
- The dot of the sight is where the shot goes. The muffler makes a shot about a third as loud to the dead. With the light on the pistol, F lights that one.
- A weapon with nothing on it looks and shoots as before. Saves keep the parts, and older saves load with none.
- "Long barrels" and "Shoulder stock" are out again: the new shotgun is full length and has a stock.
- Rules in `gun/parts.ts`, models in `gun/partsModels.ts`, how they go on in `gun/partsView.ts`, the tab in `menu/weapons.ts`, tests in `tests/gunparts.test.ts`. Finishes go by the name of a gun's material, from `tools/assets/guns.py`.

### [ ] H.1d More guns (Chris, Dec 30, 2026)
- Eleven more, made up, with the range of a game like Deadside. Shared ammo, shared parts, and pieces only one gun takes. The plan is in [WEAPONS.md](WEAPONS.md), and what happens today is step 3b at the top.
- [ ] The double barrel becomes the sawed-off. **Built Dec 30, 2026, on `main`, waiting for Chris to try it.** Short barrels, no stock, both hands closed round it. It strays more, reaches less far and jumps harder. It takes cloth and a finish. Parts an old save had on it are back in the pack.
- [ ] Pump shotgun
- [ ] Hunting rifle
- [ ] Old revolver
- [ ] The rest of the list

### [ ] H.2 How bodies fall
- Dead weight, but human: the body goes limp over a moment, knees and hips first, joints bend only as far as a person's, and it settles on slopes, steps and walls. Never a stiff plank.
- The shot matters: where it hit and from which side
- A vehicle or blast may throw the body like a crash dummy
- The same system for zombies and players
- **Built Dec 28, 2026, waiting for Chris to see it:** `body/ragdoll.ts` (the rules: 17 weights, joint limits, muscles that let go in turn), `body/rig.ts` (bones follow it), tests in `tests/body.test.ts`. A shot in the head drops one at once; elsewhere the knees go first.
- `horde.runDown()` throws a body for a vehicle. No vehicle uses it yet. Your own fall uses the same rules, seen from where your head is.
- The walk is worked out too (`zombie/gait.ts`): a bad leg that drags, planted feet, a bent back, uneven pace. Every one is different. The death clips and the hiker's walk are out of the game.

### [ ] H.3 The body others see
- One small record says what a player is doing (place, aim, stance, lean, gun, action). It drives both your own view and the body others see, so they always match.
- Legs and upper body move separately: run while reloading, aim while crouched
- Tested with a second, copied player beside you, before any internet code
- Ends with one fixed list of moves for one Meshy batch
- **Built Dec 28, 2026, waiting for Chris to see it:** `player/figure.ts` works the whole body out from `PlayerState`: stand, aim, crouch, crawl, walk to sprint in any direction, lean, reload, bash, climb, jump, fall. No clips, so there is nothing to order from Meshy for this.
- B brings up your double. It copies you from the same small packets another computer would get, 20 a second (`player/wire.ts`). Tests in `tests/player.test.ts`.
- Six bodies on screen made no difference to the frame time on Chris's computer.

### [ ] H.6 Hatchet and knives
- **Built Dec 28, 2026, waiting for Chris to see it:** 3 takes out what you have found, and 3 again takes the next one. Click swings. Quiet, and no rounds used.
- Hunting knife: fast, 3 hits, and you start with it. Stone knife: 4 hits. Hatchet: slow, 2 hits, and it knocks them back. The nearest camp's chest always has the hatchet and the stone knife; others turn up by luck.
- Numbers in `gun/rules.ts` (`MELEE`), how the swings look in `gun/swing.ts`, the models in `gun/blades.ts`, tests in `tests/melee.test.ts`. Others see the same swings.

### [ ] H.5 What they carry
- Always a gamble. Usually nothing or one small thing: ammo, clothes, medic supplies, low handguns, melee weapons, food, water. Each zombie had its own life, so each has its own odds, and the last few finds do not come up again soon.
- **Built Dec 28, 2026, waiting for Chris to see it:** `loot/loot.ts`, tests in `tests/loot.test.ts`. G searches a body, Tab shows the pack (12 places), H uses a medic item. What does not fit stays on the body.
- Works now: medic items heal, and the guns reload only from rounds in the pack (Chris, Dec 28, 2026). You start with 24 pistol rounds and 4 shells beyond what is loaded. The dead carry rounds more often when you are nearly out. Waking up always leaves you 12 pistol rounds.
- Only kept in the pack for now: clothes, water, handguns, and the kitchen knife, hammer, bat and wrench (no models for those yet).
- [ ] Taking clothes changes how the body looks. Needs a zombie in an undershirt and shorts (never nude), on the same skeleton.
- [ ] **Later, not now:** 1 time in 100, a key to a "dungeon". Not designed and not in the code.

### [ ] H.7 Growing food
- **Built Dec 28, 2026, waiting for Chris to see it:** three back yards with four planter boxes each. G does the next job at the box you face: plant, water or pick. The wheel changes the seeds at an empty box. N goes to the first yard, as the last stop.
- Seven crops, ripe after 8 to 14 game hours of damp soil (a game hour is a real minute). A soaked box dries out in 8. Dry soil only makes a plant wait; nothing dies. Tomatoes and strawberries keep bearing, the rest give a seed packet back. Three boxes start ripe.
- Seeds turn up in loot. H eats what you grow (see H.9).
- Rules in `farm/garden.ts`, drawing in `farm/gardenView.ts`, tests in `tests/garden.test.ts`. Gardens are saved (H.10).
- [ ] Your own boxes at home, once there is a home base.

### [ ] H.8 Animals on the map
- **Built Dec 28, 2026, waiting for Chris to see it:** 13 deer, 9 rabbits, 4 boar and one bear, from Open Most Days. They eat in the clearings morning and evening and lie up in the woods the rest of the time. Deer and rabbits run. Boar and the bear stand up to you, then charge if you stay.
- Guns and blades work on them, and shots scare them off. G butchers one (you need a knife). Another comes after 8 to 16 game hours, the bear after 48 or more.
- Rules in `animals/herds.ts` and `kinds.ts`, drawing in `animalView.ts`, tests in `tests/life.test.ts`. The dead and the animals ignore each other.
- [ ] Fish, later (Chris, Dec 28, 2026). The bluegill and pike models are already in `game/public/assets/food`.

### [ ] H.9 The day and night loop
- **Built Dec 28, 2026, waiting for Chris to see it:** by day find, hunt, grow and cook; by night get through it or sleep. A day is 24 real minutes and starts at 8 am.
- Food runs out in 30 game hours and water in 20. Low on either you heal slowly; out of either you lose health and in the end die. H eats, drinks or bandages, whichever you need most.
- Five of the dead by day. At night 8, one more each night up to 12, more of them runners, and they come into the woods too. (The plan said zero to four on ordinary nights: Chris to decide.)
- G at a camp's fire cooks meat, at a bedroll or a bed sleeps until 6 am (after 7 pm, with none of the dead near), and at a river drinks. You wake up where you last slept if you die.
- Bars bottom left, day and time top middle. A first, plain version: the approved HUD V1 is still to be built.
- Rules in `life/needs.ts`, tests in `tests/life.test.ts`.
- Saving is H.10.

### [ ] H.10 Bedrolls, saving and where you wake up
- **Built Dec 28, 2026, waiting for Chris to see it:** a bedroll takes 4 branches and 8 plant fiber. G at a standing tree gives 2 branches (4 with a hatchet); G looking down at a bush or fern gives 2 fiber. Each has more after 24 game hours.
- X makes one, lays it out in front of you, or rolls up the one you are at. It needs dry, open, fairly level ground, indoors or out.
- G at any bedroll or house bed saves; after 7 pm it sleeps until morning and saves. Not with the dead close. Where you last saved is where you wake up if you die, and where the game starts next time. Roll that bedroll up and you wake up at the start instead.
- Only bedrolls and beds save. Closing the page loses what you did since.
- Kept: day and time, health, food, water, pack, loaded rounds, gardens, bedrolls, places searched, trees and bushes picked. Not kept: where the dead and the animals are, and bodies.
- One save in the player's own browser, `uninvited-dead:save`, with the one before it held as a spare. The menu has Continue and New game.
- Rules in `camp/bedroll.ts` and `save/save.ts`, tests in `tests/save.test.ts`. Every new thing worth keeping goes in `Save`, with a fallback so old saves still load.

### [x] H.11 HUD V1
- **Who:** `[claude]`. Built after Chris said yes to the plan. Approved and merged (Chris, Dec 28, 2026).
- Left out on purpose: temperature (the game has none) and the amber marker (not locked). Energy is new: running, jumping and swinging use it, rest brings it back.
- The approved look is in [UNINVITED_DEAD_WORLD_HUD_ART_HANDOFF.md](handoffs/UNINVITED_DEAD_WORLD_HUD_ART_HANDOFF.md) and [ud_hud_v1.png](art-reference/hud/ud_hud_v1.png).
- **Vitals Chris wants:** health, food, water, energy. Everything else later.
- The driving controls are a short list over the health bar, not a line across the screen (Chris, Dec 28, 2026). It hides once you are driving, and comes back when the truck stands still. Merged.
- **Done when:** Chris has seen it in the game and said yes

### [x] H.12 Home and pause menus
- **Who:** `[claude]`. On the branch `menus`, in the HUD's look (Chris, Dec 28, 2026).
- Home: continue, new game, settings, controls, credits. Pause: the time, what you most need, your vitals, settings, controls, and quitting to the home menu.
- Behind both: a slow film from high over the land, wide shots only, no hands and no close looks at unfinished places (Chris, Dec 28, 2026). `menu/film.ts` picks the views; the pause camera turns to the side with the fewest buildings. The home menu is always at dusk and does not touch your saved time.
- Chris's own logo is the title, on the loading, home, pause and Credits pages (`assets/logo.webp`), with one of its eyes as the tab icon. "Paused" is in the worn letterpress face. The studio name is at the bottom and the map credit is on the Credits page (Chris, Dec 28, 2026).
- The HUD moves now: bars glide, what is low breathes, and the hotbar fades back when you leave it alone.
- New game and quit ask first, because they lose something. Quitting goes back to your last save.
- Changing the graphics while paused waits for the next load, so it cannot lose your progress.
- Rules in `menu/rules.ts`, drawing in `menu/menu.ts`, tests in `tests/menu.test.ts`.
- **Done when:** Chris has seen them in the game and said yes

### [ ] H.13 Controller
- [ ] Chris has played it with a real controller
- **Built Dec 28, 2026:** walking and shooting like Call of Duty and Battlefield, driving like GTA and racing games, and every menu. Pick it up and it works: the hints change to its buttons (Xbox or PlayStation names), and back when you touch the mouse or keyboard.
- **On foot:** left stick walks, right stick looks, RT fires, LT aims, A jumps and climbs, B crouches (hold to crawl), X reloads (hold to search, gather, get in), Y next weapon, RB knife or hatchet, LB heals, L3 runs, R3 hits with the gun. While aiming, LB and RB lean. Arrows: up companion, down bedroll, left eat, right medicine. View shows the pack, Menu pauses.
- **Driving:** RT gas, LT brake and back up, left stick steers, A or RB hand brake, View changes the view (seat, close, far), R3 looks behind, Y gets out, X glovebox and rocking it free. Pedals and steering go by how far you push.
- Settings: stick speed, aiming speed, dead zone, up and down reversed, aim help, vibration. Every button can be changed under Controls. Aim help only slows the stick over the dead. It never aims for you.
- Playing does not depend on the mouse any more. It pauses if the controller comes unplugged or you leave the window.
- **Known limit:** browsers may keep the sound off until the page has been clicked or a key pressed once. The game says so when that happens.
- Rules in `player/pad.ts`, tests in `tests/pad.test.ts`. Which controller to listen to, and the shaking on rough ground, are from Project Baja's `gamepad.js`.

### [ ] H.14 One test companion
Now one of the two heroes (H.23). Everything built here carries over to them.
- [ ] Follow, wait, come back, ride along, and the three behaviors
- [ ] A loot trip: is gone a while, brings things back. Built Dec 28, 2026, waiting for Chris: search what is near (cars, chests, rooms they can walk to, the dead on the ground), or go out for 1.5 to 5 game hours to the six nearest places nobody has searched. What they take is gone from those places. They can come back hurt or with nothing, **never dead (Chris, Dec 28, 2026: like the helper in Sons of the Forest)**. Rules in `friend/trips.ts`, tests in `tests/trips.test.ts`
- [ ] Eats, drinks and heals from their own pack, like you do. Healing is built; food and water are not.
- [ ] Jobs: garden and hunting. Fishing once there is fishing.
- [ ] **Send them for a certain thing (Chris, Dec 30, 2026),** so two jobs get done at once: a crate, a place you mark on the map, something out of a box at home. What they can do already and what is missing is in [WORLD_EVENTS.md](WORLD_EVENTS.md).
- **First step built Dec 28, 2026, merged:** a farmhand (Chris's own Meshy model, stand-in name Wes) stands by the bridge where a new game starts. Look at them and press G to ask them along. After that G has them wait or follow, and the wheel changes how they fight: stay out of it, fight only what comes for you (the usual), or go after any dead nearby. J does wait and come back from anywhere.
- They have a hatchet, so they use no rounds. They step out of your way, crouch when you do, and get in on the passenger's side when the engine runs and the truck stands still. Left far behind, or with no way through, they walk to you out of sight and turn up nearby. A dot on the round map shows where they are.
- The dead go for whichever of you is nearer. At no health they go down, never for good: G helps them up, or they get up alone after 50 seconds if none of the dead are close. Chris confirmed that they never die; the 50 seconds are Claude's.
- Saved with everything else. Rules in `friend/companion.ts`, body and way-finding in `friend/friend.ts`, the seat in `player/figure.ts`, tests in `tests/friend.test.ts`.
- **Built on `melee-moves` (Dec 29, 2026):** helped up, they get up off the ground instead of snapping upright. With nothing to do they sit down by a burning fire, fold their arms, and point at dead ones nobody has noticed. Rules in `friend/rest.ts`.
- The dead smell a dead animal from 34 m and kneel to eat, so a kill you leave lying draws them. They do not use it up.
- **Not yet:** climbing over things, fighting animals (and bears and boar leave them alone), a voice. The dead cannot find a way round walls to a companion who is far from you.

### [ ] H.15 The companion at the wheel
- Chris, Dec 28, 2026: put a marker on the map, they drive you there and back, and you shoot out of the window. Not started. Needs the map (M.6) for the marker. Plan in [WHATS_NEXT.md](WHATS_NEXT.md).

### [ ] H.16 The pause menu with tabs
- **New look, Dec 30, 2026:** started by Codex, finished by Claude. Your day, goal and vitals in cards with bars on the left, warm highlights, calmer panels, crafting in the same style. The tab says where you are, so the page no longer repeats it. The map and the HUD in play are as they were.
- Chris, Dec 28, 2026: the pause menu wastes space. Use it, with tabs for the map and so on, like other games have, ready for more later.
- **Chris, Dec 30, 2026:** the start and pause menus are a little boxy. Rounder and more modern. **Built Dec 30, 2026, on `main`, waiting for Chris to look.** Every corner comes from one number (`--round` at the top of `game/src/style.css`): panels take 1.5 of it, small marks half. Amber means "this one is chosen", in every tab. Before and after are in [pictures](pictures/README.md).
- [ ] Chris has seen it
- **Built Dec 28, 2026:** your day, task, vitals, Resume and Quit on the left. The rest of the window is tabs: Map, Pack, Companion, Settings, Controls. Q and E or LB and RB change tab. M opens the map from the game.
- **Map:** the whole square, from the same picture as the round map. Zoom, drag, find me. Shows you, your companion, trucks you have started, your bedrolls and where you wake up. The 3D map of the whole territory is M.6.
- **Pack:** all twelve places, with pictures where there is one, and what each thing is good for. **Companion:** how they are, orders and behavior.
- A new tab is one line in `menu/rules.ts` and an empty section in `index.html`. Traders and vehicles can use the same card as the companion (`menu/pages.ts`).

### [ ] H.17 Test tools
- [ ] Chris has used them
- **Built Dec 28, 2026:** a Test tab in the pause menu: time of day, how many of the dead (up to 40), nothing can hurt you, any item, a full kit, heal, go to any place, straight into a running truck, and the speed test. Only while working on the game, or on the live site with `?test` in the address.
- **First crowd numbers, by Claude in a hidden Chrome on the laptop, Low, daytime by the old bridge:** 12 of the dead 53 to 61 fps, 24 of them 51 to 55, 40 of them 40 to 46. Most were wandering and out of view, so a horde in your face will be slower. One run read 7 to 9 fps and could not be repeated in four tries.

### [ ] H.18 to H.21 The companion's work, and food
Asked for by Chris, Dec 28, 2026. H.18 and H.19 are built, the rest is not started. Plan in [COMPANION_AND_FOOD.md](COMPANION_AND_FOOD.md).
- [ ] H.18 Hold a button on the companion for a menu, with the keys listed on the left. Built Dec 28, 2026: orders and how they fight. Their pack, weapon and jobs go in the same menu when they are built.
- [ ] H.19 Their own pack. Built Dec 28, 2026, merged: eight places, both packs side by side, hand over one or all, choose which blade they fight with, and they bandage themself from it when badly hurt. Tools can be given but do nothing until the jobs (H.14). No guns for them yet
- [ ] H.20 Meat by the part of the animal, from Open Most Days
- [ ] H.21 Recipes with a few clear buffs, about 12 to start, with ideas from Cookbookverse. **Built Dec 30, 2026, waiting for Chris:** 12 recipes. You know six, the other six are on cards in kitchens, about one in every third you search

### [ ] H.22 The test menu drops things into the world
- Chris, Dec 28, 2026: a mod menu for testing. Drop any item, material, vehicle or new companion, god mode, and so on. It builds on the Test tab (H.17).
- **There already:** any item or material into your pack, god mode ("Nothing can hurt you"), time of day, how many of the dead, a full kit, go to any place, into a running truck.
- [ ] Drop an item on the ground in front of you
- [ ] Drop a vehicle where you look, with the parts you pick
- [ ] Drop another companion. The game holds one today, so this needs the companion code to handle several.
- [ ] Drop one of the dead, or an animal
- [ ] Clear away what you dropped

### [ ] H.24 The mod menu (Chris, Dec 29, 2026)
- God mode, fly mode and the rest of the test tools, as check boxes. It will be hidden in the finished game.
- Fly mode: check the box, go back in the game and you hover. Space goes up, C comes down. Touch the ground and you walk again, and the box unchecks itself. No key of its own.
- **Built Dec 29, 2026, and merged:** the Test tab is now the Mods tab, with check boxes: God mode, Fly mode, The dead leave you alone, Building is free, Stop the clock. The old O key for flying is gone. You can land on floors, bridges and built roofs, and not on deep water. The compass and small map follow you in the air. Rules in `player/hover.ts`, tests in `tests/hover.test.ts`.
- N (next place) and T (three hours later) only work with the mod menu now, and are not in anybody else's list of keys (Chris, Dec 29, 2026). Merged.

### [ ] H.25 The pack on Tab (Chris, Dec 29, 2026)
- One press of Tab opens the pack menu. Tab or Esc closes it and you are back in the game.
- **Built Dec 29, 2026, and merged:** Tab opens the Pack tab, and Tab or Esc closes it. M does the same for the map. On a controller, View opens and closes it. Pick food or medicine to use that one, or a blade to hold it. The game waits meanwhile. The old list at the side is gone.

### [ ] H.26 Storage boxes (Chris, Dec 29, 2026)
- Opening one shows your pack and the box side by side.
- Each box has a label you can write on.
- One click sorts it, in four different ways: kind, name, amount, weight (Claude's advice, taken by Chris).
- **Built Dec 29, 2026, and merged:** make one on the Pack tab with 4 planks, 8 nails and a hammer. It stands in front of you, holds 24 kinds of things, and has its label on a paper tag on the front. Up to 32 in each town. Your pack and the box each have the four sort buttons. "Put away what matches" and "Take everything" move a lot at once. An empty box can be taken apart, and you get the planks and nails back. The cupboards of a house of yours work the same way, without a label. Rules in `camp/boxes.ts` and `loot/sort.ts`, tests in `tests/boxes.test.ts`.
- Not yet: the dead leave boxes alone, boxes are not on the map, and the camps' chests can only be looted.

### [ ] H.37 The companion acts like a person (Chris, Dec 30, 2026, 1:17 to 1:25 PM)

**What Chris wants:** they act like a human player would. They look around, keep some distance, have your back, and do things of their own, but stick by you when it matters. They walk up when they want to talk or give you something. They have feelings and a character: dumb jokes, and serious too. Not somebody who stands there and stares, and not somebody you have to steer with hand signals.

**Why they looked like a mummy:** "Stay close" was what everybody started with. It walked straight at you, stopped 2.3 m off and turned to face you for as long as you stood. The clever ways (lookout, your back) only came on an order.

**First part built Dec 30, 2026, in `main`, waiting for Chris to try it:**
- **"Walk with me" is how they start now,** in new games and in old saves. Rules in `friend/easy.ts`, tests in `tests/easy.test.ts`.
  - They walk beside you, about 1.9 m to one side, at your own pace. They jog to catch up, run when you run, and go behind you where it is narrow or when you sneak.
  - They notice after a moment that you go on. When you stand they stand about, look at the street, the woods, the dead far off and what you look at, and stroll a few steps now and then. They look at you now and then, for a second.
  - Once the dead come after you they are at your back, without being told.
  - Come up to them and they turn to you, for about 5 seconds.
  - Waiting and "Stay close" do not stare any more either. The three other orders stay. The same order twice gives them back their own way.
- **They walk up to you first** when they are done with something or want to say something, and look at you while they talk.
- **Feelings** (`friend/mood.ts`): all right, in a good mood, a bit down, tired, on edge, badly shaken. Bites, falls, fights, the night, a horde, a fire and a good morning move them. It shows: on edge they stay nearer, stroll less and keep checking every side. Their page says how they feel.
- **Words** (`friend/lines.ts`, `friend/heart.ts`): about 90 lines written for this game: small thoughts, worries, and asking after you when you are hurt. Never in a fight, never two at once, and in one sitting every line once before one comes back. The 24 jokes that could be told anywhere (knock knock and so on) are out since 3 PM: Chris wants it funny the way it is in real life. On their page: a lot, now and then, or only when it matters.
- **Remarks about what just happened** (`friend/moments.ts`, 216 lines, 108 each; tests in `tests/moments.test.ts`):
  - After a real fight (three or more down): a few seconds of quiet, then one remark that fits how it went. A horde, a close one, hardly a shot left, all of it by hand, far too many shots, a big one, not a scratch, or nobody left standing within 60 m. Once per fight, and never while one still walks within 25 m.
  - Blood on their face or on yours. Many shots for one of them, a shot at nothing, a blade while the gun is loaded, a shot right past them.
  - Burnt food and good food, a hard landing, hopping, sneaking for nobody, standing in the river, a crash, one over the hood, driving off the road, three empty places in a row, a good find, a pack full of cans, something taken apart, a tree down, fishing, staring at a wall or at them, a photo, a thank you for helping them up, a round number of days, a door left open, and the first step into each kind of shop.
  - **How often:** Wes at most once in 5 minutes, Nora at most once in 7 and a half. After a fight sooner, half of that. 40 seconds of quiet after any line first. The same kind again after 12 minutes at the earliest, mostly. Small talk came down to once in 5 to 9 minutes. With "A lot" more, with "Only when it matters" none.
  - None when one of you is badly hurt, badly shaken, or was down in the last 3 minutes.
  - Every line of a moment once before one comes back, and then only after 30 days. When all that fit are resting, they say nothing. That is in the save.
- **They remember** (`friend/memory.ts`; Chris, 2:13 PM: "a memory brain system within each and every character"): trips and how long they took, on foot or in the truck; fights and how close they were; who was down and who helped; fish, animals, meals, nights and where, hordes, good finds. 60 entries at most, first times and the big ones for good, the rest as a number. In the save, and it comes along to the other town. By day one of them brings something up with the real numbers in it, each thing twice at the very most, and then in other words.
- **Quiet talks** (`friend/talks.ts`, 58 of them, two to four short lines between the two): by a fire after dark, or on a seat after five, when nothing is wrong and you have been still for 22 seconds. At most one in an evening, never two evenings in a row, and then about 6 evenings in 10. Each one once in a whole game. They move along with the days: what they say on day 3 is not what they say on day 60. Mom and dad come up as a question; no line says what became of them.
- **A hundred days of nearly the same** (`tests/days.ts`, `tests/memory.test.ts`): about 12 remarks in an hour of play and 23 at most, 34 to 36 quiet talks and none of them twice, the most frequent line 5 or 6 times, never sooner than 15 days after the last time. The quiet talks last until about day 150, then the evenings are quiet.
- **Who they are (Chris, Dec 30, 2026, 2:02 to 2:21 PM; the names are still stand-ins):** brother and sister, both grown up. Nora is the older one: a solid head on her shoulders, plans, keeps count, jokes seldom and dry. Wes is the younger one: teases, shows off with what he knows about the woods, gets caught out, and is on your side at once when it counts. Wes learned the woods from their dad, as a scout. Nora was mom's girl and a tomboy, and followed dad in some things. Their running thing is who was mom's and who was dad's (10 lines, each once in a whole game). What became of anybody is story and does not go in this repo.
- **In the truck:** the bench was 24 cm above where their hips were, so they stuck in it up to the stomach, with their feet through the floor. The bench is lower now, and they sit on it, lean back, and have their heads under the roof and their feet on the floor.

**Looked at** with `?gl&tier=low` only: beside you on Main Street, a joke on the screen, their page, and both in the truck. **Still to look at: WebGPU, High, indoors, and a real night.**

**Next, in this order:**
- [ ] A gesture for giving you something, and taking it
- [ ] Posture goes with the mood: shoulders up on edge, hands in the pockets, leaning on a wall, wiping the brow, warming their hands. Many of the moves are in the pack already and unused
- [ ] They use the place: sit on your seats, look out of a window, try a door, look at a shelf
- [x] Remarks about what just happened: a missed shot, burnt food, a good find, a door left open, shops they see for the first time. Still to do: a town they see for the first time
- [x] They remember across a save which remarks they made
- [ ] A real count of how many of the dead are left in a town. Today new ones keep walking in from 45 m and more, so a town is never empty, only the street you stand in
- [ ] The garden, hunting and fishing with you (H.27), and a voice one day

### [ ] H.27 The companion's menu (Chris, Dec 29, 2026)
- Clicking on them opens a full menu instead of the list at the side: their pack, their health and the rest, with buttons for what they should do.
- They loot the bodies they kill.
- They can look for certain things you need and cannot find.
- **Built Dec 29, 2026, and merged:** the search key or a click on them opens the Companion tab, with their health, what they are doing, orders, how they treat the dead, and both packs. Holding the call key opens it from anywhere, and a tap still means follow or wait. The old list at the side is gone. They go through what they kill once it is quiet and you are within 16 m.
- "Go out and look for" sends them for one thing: rounds, shells, medicine, food, drinks, a hammer, nails, planks, seeds or truck parts. They only go where it could be, bring only that, and if they come back without it, the next trip for the same thing finds some. Rules in `friend/trips.ts`.
- **Built anew Dec 30, 2026, waiting for Chris to try it:** a helper you can lean on, with less on the page.
  - **Hold J** (up on a controller) for eight orders in a ring, over the game: point with the mouse and let go. Their own idea, the thing you look at, keep a distance, cover my back, stay close, fiber, wood, search near here. A tap on J is still come or wait. A click in the middle opens the page.
  - **The thing you look at** changes with what it is: one of the dead (they go for it, whatever else you told them), a cupboard or car (they search that one), a tree (they cut it down), or a spot (they go there, wait, and come back to it after a fight).
  - **Where they keep to:** close by, about 9 m off on the lookout and moving on round you now and then, or 3 m behind you looking the other way. They walk round you, never through you. Kept in the save. Rules in `friend/post.ts`.
  - **They call out** what comes at you from where you do not look, with how many and which side, and point out the dead that have not noticed you. How far they see depends on where they keep to. Rules in `friend/lookout.ts`.
  - **Gathering:** branches, logs (they cut one tree down, away from you and never on to a house, and cut it up), plant fiber and stones, from the same trees, plants and rocks as you, once each until they grow back. Then they walk up to you and hand it over. Rules in `friend/tasks.ts`.
  - **Going out** is by kind now, not by thing: building materials (a hammer first if you have none), food and water, medicine, ammo, or anything useful. What you asked for they bring to you. Old saves with an old wish still work.
  - **They mend** what is broken of what you built, out of your stores, when you ask.
  - **What now?** They look at how you both are, what you carry, what you marked out, what is broken and when the horde comes, and offer up to three things to do, each on a button that does it. The most pressing they say out loud now and then. You badly need medicine, water, food or rounds and have none: they bring theirs without being asked. Rules in `friend/advice.ts`.
  - The page has two leaves, orders and packs, so neither is in the way of the other (`menu/matePage.ts`, the ring in `hud/orders.ts`, tests in `tests/mate.test.ts`).

### [ ] H.28 Full screen (Chris, Dec 29, 2026)
- The game takes the whole screen. Esc does not leave it. The way out is the button at the top of the screen.
- **Built Dec 29, 2026, and merged:** it happens on the first click, because no browser allows it sooner. In Chrome and Edge Esc is only a key in the game, but holding it down still leaves: the browser insists. Firefox and Safari always leave on Esc. Once you leave by the button it stays in a window until you pick Full screen in Settings or open the game again. Code in `player/full.ts`.

### [ ] H.29 The core loop of survival (Chris, Dec 29, 2026)
"We just need a core world to live in and a purpose to keep playing." Everything else comes later.
- **Worked already:** killing, looting, hunting, growing food, storing, sleeping, building.
- **Built Dec 29, 2026, and merged:**
  - **Water:** fill an empty bottle at the river. Boil it at a fire. Unboiled, it can make you sick, and painkillers or a first aid kit cure that.
  - **Fishing:** make a rod, cast, wait for the bite, pull it in. Better at dawn and dusk.
  - **Trees:** any tree falls to a hatchet and leaves a stump. Cut it up for logs, and logs into planks.
  - **Berries** on some of the bushes. They are back after two days.
  - **Cooking:** from recipes, one dish on each fire (H.21). Boiling river water does every bottle at once.
  - **Crafting** on the Pack tab: planks, bandages from clothes, a fishing rod.
  - **A purpose:** the Goals tab, 23 goals in 4 chapters. The next one is always at the top left. Each horde you survive lets you carry more (from 16 places up to 24), and the dead of a horde carry twice as much.
- Rules in `camp/cooking.ts`, `craft.ts`, `felling.ts`, `berries.ts`, `life/fishing.ts` and `goals.ts`. Tests in `tests/survive.test.ts`.
- Known: nails only come from looting and taking wooden things apart. The trout looks like a pike.
- [ ] Try it all on a controller
- [ ] Better models for the stand-ins: prompts in [FURNITURE.md](FURNITURE.md)
- [ ] Chris has played it

### [ ] H.31 Hitting things feels right (Chris, Dec 29, 2026). Comes before the rest of H.30
From [the free-first handoff](handoffs/UD_FREE_FIRST_ASSET_ANIMATION_HANDOFF.md). On `main`, about 87%.
- **Built:** six free recorded blows, on both heroes and the companion, with the whole body in them. In your own view every swing winds up, goes through and comes back. The knife has three hits in turn, the hatchet two.
- A hit sticks for a moment, and jolts the view the way it was going (not with "reduce motion" on). What is knocked back goes about a metre and reels for 0.75 s.
- **New: shove.** The hit key with a blade out. It does 6 damage, but always knocks them back.
- **New: block.** Hold aim with a blade out. From the front, 15% of a bite gets through, or half of a big animal's blow. The dead one reels away. Each costs 7 energy, and out of breath you cannot.
- **New: kick.** The hit key while blocking. 18 damage, about 2 m back, 4 energy.
- Wrists: with a blade the forearm now follows the hand, and knives sit more upright in the fist. They used to fold up to 109 degrees.
- **New: the knife is held blade down (Chris, Dec 29, 2026: "this way of holding the knife should be the default way").** Both knives, with new swings, block, run and rest. The third hit comes down from above. The fingers close up round every handle. The companion and other players hold it low at the hip when they stand about.
- **The old grip is for careful work:** cutting up an animal on the ground. That takes 2.4 seconds now, with the blade drawn across, and anything else you do breaks it off. On the truck it is still done at once.
- Rules in `gun/rules.ts`, `gun/swing.ts`, `player/moves.ts`. Tests in `tests/melee.test.ts`.
- Not yet: the companion blocking or kicking, bare fists, worn-out weapons, a spear or bat in the hand, the dead reeling away from the side they were hit on, a free butt stroke for the shotgun.
- [ ] Chris has played it, on keys and on a controller
- [ ] Two players see each other's hits

### [ ] H.30 The menus and the work feel right (Chris, Dec 29, 2026)
Chris played the core loop: "it needs to be 100% more polished". One step at a time, on `main`.
- [ ] **1. Building,** like Dune, Conan, Satisfactory, Green Hell and Sons of the Forest, but right for this time and place.
  - **Built Dec 29, 2026, and merged:** the hammer opens a build menu like an old lumberyard catalogue: pages, a picture of every piece in every material, what it costs, what you used last. The wheel turns a piece. X switches snapping on and off, with the grid chalked on the ground. Hold the button and drag for a whole row, floor or wall at once, up to 40 pieces.
  - What you put down is only marked out. Your companion builds it from the ground up while you go on, and you can hammer too. Planks and nails come out of your pack, theirs, and your boxes within 30 m. Marked out pieces are kept in the save.
  - Most materials, stairs, the roof ridge and paint are learned from goals. A whole plain house can be built from the start.
  - Rules in `build/plans.ts`, menu in `build/catalogue.ts`, tests in `tests/plans.test.ts`.
  - **Built Dec 30, 2026, the second big part:**
    - Six new pieces, 14 in all: open doorway, big window, low wall, railing, post and front steps. A porch, a cover to shoot from and a big way through can be built now.
    - 16 wall materials, 10 roofs, 13 floors, 4 kinds of posts and railings, 16 paints, and 13 finishes for the inside of a wall. All from the photos the town is made of, so what you build fits beside it.
    - Every piece is drawn anew: closed corners, frames, sills, skirting, studs and joists where a wall is rough, rafters under a roof, a rim and blocks under the floor, handrails on the stairs.
    - Six things to build with: planks, nails, stones, scrap metal, cloth and spare parts. Stone, brick and concrete take stones and stand about twice as long as boards. Stones come off rocks in the woods (more with a hammer) and out of the gravel by the river.
    - The menu shows every piece as it will look, in the material you chose, with its strength, what it takes, what you have, and where to find what you are short of. Locked materials show what teaches them.
    - H makes the piece you look at what is in your hands: another material, or a window in place of a wall. You pay only the difference. Z takes back the last 60 steps, Shift and Z does them again. Keys 1 to 9 pick a piece without the menu.
    - Files: `build/skins.ts` (materials), `build/stuff.ts` (what things take), `build/studio.ts` (the menu's pictures), `build/buildView.ts` (drawing). Tests in `tests/newpieces.test.ts`. The lists in `skins.ts` and `KINDS` in `pieces.ts` are saved by number: only ever add at the end.
  - Not yet: moving a finished piece a little, saving a whole layout (3.7), a flat porch roof that meets the eaves.
- [ ] **2. Cooking,** the one that matters most: "it holds the key to all things within this game". **The Cooking DLC, first part, is built: [COOKING.md](COOKING.md) (Dec 31, 2026).** A recipe book, and a cooking screen where you see the food cook close up. More recipes with clear buffs (H.21), and meat by the part (H.20).
  - **Built Dec 30, 2026, waiting for Chris:** the recipe book is the second page of the Crafting tab. Up to four portions at once. A pot hangs under a tripod, a pan stands on a grate, and the food in it goes from raw to brown to black while a small bar says when to take it off. Too late gives you a scorched or a burnt meal. A good one does something for hours, and the words stand next to food and water: Full (no hunger), Rested (you run longer), Warm (you heal sooner and twice as fast), Strong (your blows land harder). It goes on while you walk off, and burns if you sleep. Rules in `camp/recipes.ts`, tests in `tests/recipes.test.ts`, drawing in `camp/cookingView.ts`, the page in `menu/cooking.ts`.
  - Duet's `claude/small-fixes` is joined into this branch. Chris still has to do the F9 check.
- [ ] **3. Crafting by hand:** a menu that feels like making something with your hands, not a list.
  - **First part built Dec 29, 2026, on `cooking`:** a Crafting tab of its own (K), with pictures and what each thing takes against what you have. It used to be a row of buttons under the pack. Laying the parts out by hand waits for the new look.
  - The build menu (B) now opens without a hammer, so you can look and mark out. Putting it up still takes one. The Mods tab shows on the live site too until release: set `TESTING` in `main.ts` to false then.
  - The new look of all menus: [MENU_LOOK_BRIEF.md](MENU_LOOK_BRIEF.md) for ChatGPT.
- [ ] **3b. Everything can be used (Chris, Dec 29, 2026):** "I need everything to be interactive".
  - **Built on `new-assets`:** the sink's cupboards open when searched and its tap turns; the toilet's lid, seat, handle and tank cover move; the bathtub's taps and plug move. A sink and a toilet each hold one last bottle of water, to be boiled.
  - **Built on `melee-moves`:** a new refrigerator. Its door, freezer and drawer open, and what is inside stands on the shelves: meat and fish in the freezer, vegetables in the drawer. In your own house it shows the food you keep there, and opens your storage. Beside a wall the doors stop square. Not yet: the light inside.
  - The generator stands in the workshop with a full can of gas beside it. Pour, pull the cord (up to three pulls), and it runs six hours a can, with a work light, and every one of the dead within 45 m comes to look. It can be carried home. The empty can is filled again from old cars, once each. Rules in `life/power.ts`.
  - A trout hangs from the line when you catch one.
  - Not yet: getting into the bathtub (its anchors are in the file), sitting on things, and drawers and doors on the furniture that is one solid lump. The list is in MESHY_LIST.md.
- [ ] **4. Boxes, benches and the like close up,** the same way as the cooking screen.
- [ ] **5. Fishing:** a tackle menu where you see that you have everything you need.
- [ ] **6. Hunting:** the same and more.
  - [ ] Sit and lie on all seats and beds. Eat there, and let an hour pass (suggested Dec 29, 2026, not started)

### [ ] H.32 A phone (Chris, Dec 29, 2026)
On `main`, about 90%, waiting for Chris to try it. Chris: it "does not call or do anything since nothing works. You can just charge it for photos, and notes and other stuff alike." It looks like the phone in Open Most Days.
- **Settled:** no calls, no messages, no internet, ever. It has a battery and has to be charged. It takes photos and keeps notes.
- **How it works:** P, or left on the pad, takes it out and puts it away. It is a real phone in your left hand and its screen is on the glass. The world does not stop: you can walk, not run or shoot. A hit makes you put it away. Others see you hold it.
- **On it:** Camera, Photos, Notes, Map, Weather and Phone. It always says "No service", and Phone only tells you so.
- **Camera:** it fills the view, with 1x, 2x and 4x. It keeps 24 photos. **Notes:** 40 of them, 600 letters each.
- **Battery:** you start with 62%. In a real minute the screen takes 4%, the camera 8%, and a photo costs half a percent. Put away it uses nothing. It warns you at 15%.
- **Charging:** 30% a minute, in the truck with the engine on or within 3 m of a running generator.
- **Kept:** the battery goes with your save. Photos and notes stay in this browser, even when you start a new game. Old saves get a phone at 62%.
- **Claude chose, Chris can change it:** you always have it, so it is never in the pack and cannot be lost. It has no light, because the flashlight is free.
- **Not done:** photographing a note you find, using it while you sit in the truck, a phone for your companion.
- Code: `game/src/phone/`. The model is made in code, so no bought or downloaded one is needed.

### [~] H.33 Things to place, and moving them (Chris, Dec 30, 2026: "add so much more placeables"). Built, waiting for Chris
- [ ] **89 things in the build menu,** second tab, on eight pages: seats and beds, tables, storage, fire and light, on the wall, small things, workshop, outside. Each shows what it does and what it takes.
- [ ] **They find their place.** Backs go to the wall, small things to the floor, a table or a shelf, chairs turn to the table, counters and fences line up in a row. X turns that off, the wheel turns them.
- [ ] **H picks one up** with all that is in it and on it. Right click puts it back where it was, or takes one apart: you get all its parts again. Z and Shift+Z undo and redo.
- [ ] **They work.** Beds: sleep and save. Wardrobes, chests and shelves: storage with a label, and building takes from them. Stoves and fire barrels: cook and keep warm. Clocks: the time.
- [ ] **Lamps light the room.** An oil lamp always. Electric ones while your generator runs within 40 m. A street lamp lights the ground too.
- [ ] **Comfort.** Twelve kinds of it (a bed, a lamp, a rug, books...). Sleep in a comfortable room and you are rested: you run longer and heal faster. A second one of a kind adds nothing.
- [ ] Take a wall down and what hung on it comes down too, and you have the parts.
- [ ] Saved for each town, and old saves load. 240 things to a town, and the menu shows how many there are.
- [ ] Chris has moved in somewhere
- Measured: 240 things in view on Low without WebGPU, 94 fps before and 85 after.
- Next: sit on the seats and let the companion use them, planters as garden beds, the 19 things in `world/furniture.ts`, nudging by 5 cm, and the dead breaking furniture that is in their way (until then a ring of sandbags keeps them out).

### [~] H.36 Taking things apart (Chris, Dec 30, 2026: "we should be able to take apart most stuff"). Built, waiting for Chris
- [ ] **Hold the use key (G) on a thing** and it comes apart: about 2,000 things in Concrete, in the rooms and in the streets. The line under the crosshair says what is in it. A tap still searches, opens or drinks as before.
- [ ] **With the right tool:** wood with a hammer (or a hatchet), metal with a wrench, televisions with a screwdriver, couches with a knife, and the rest by hand. You see the tool work. A hammer and a wrench are heard by the dead.
- [ ] **A car in three goes:** the wheels, the engine, the doors and seats. The shell stays.
- [ ] **It is gone for good,** also after loading, and so is its shadow. You and the dead walk through where it stood. Old saves load.
- [ ] While building, the right mouse button does the same to what was there before you.
- [ ] **Your companion does it too:** "Take that apart" for what you look at, or "Take things apart" for what stands outside near by. They need the tool in their own pack.
- [ ] Chris has taken a car apart
- Not with your things in it: search it first, take off what lies on it, and the last cupboard of your own house stays. The buildings stay, with the bank's vault door, the garage lift and the stage.
- The first wrench and screwdriver are always in the workshop in Concrete.
- Rules in `game/src/build/strip.ts`, tests in `tests/strip.test.ts`. What it all adds up to is in [BALANCE.md](BALANCE.md): a lot. If parts should be harder to come by, that table is the place to change it.
- Next: pieces that lie about where a thing came apart.

### [ ] H.34 Several saves (yes from Chris, Dec 31, 2026, not started). All of it is in [SAVES.md](SAVES.md)
- Three playthroughs side by side, each with a photo, its day and its level. The save there is now becomes the first one.
- Photos, saved designs and the recipe book belong to all of them.
- [ ] Old saves load

### [ ] H.35 Start situations, your own rules, challenges (suggested Dec 29, 2026, not started). Needs H.34
- Ten ways to begin, six ways to play and ten challenges: see BEST_SURVIVOR_GAME.md, part 4.
- The rules are the numbers in `life/level.ts` as sliders, with a short code to share them.

### [ ] H.23 The two heroes
- Chris, Dec 28, 2026: you play one of two people, and the other is your companion. More companions come later. The story canon is in `docs/private/`, on his computer only: it has spoilers and this repo is public.
- [ ] Chris has seen it
- **Built Dec 28, 2026:** "Who are you?" before a new game, with a picture of each. The other one is with you from the start and follows you. Kept in the save; old saves go on with Wes along. Both bodies are Chris's own (Meshy, V4), made smaller: 14 and 16 thousand triangles, 0.9 MB each. The game moves them itself, so the walking and running clips he sent are not used.
- [ ] **Nora looks like her mock-up.** Built Dec 30, 2026 from the new head Chris made (5.8 million triangles, made into 10 thousand with the color and fine shape kept). Glasses, earrings and strands as in her drawing. Real eyeballs and lids: she blinks, her eyes never stay quite still, and head and eyes turn to you within 6.5 m, or to what she is after. The ten steps are in `tools/assets/nora/`. She is our own character
- [ ] Names. **Nora and Wes are stand-ins.** One line each in `game/src/friend/duo.ts`.
- [ ] He or she in what the game says. It says "they" now.
- [ ] Your own sleeves in first person match who you play. They are the same red plaid for both now.

### [ ] H.4 Playing together
- **Chris, Dec 30, 2026:** up to four players, and two more heroes. The plan with its steps, costs and open questions is in [PLAYING_TOGETHER.md](PLAYING_TOGETHER.md). Not today: the daily life of one player comes first.
- [ ] **Two people walking around in the same world, for testing (Chris, Dec 28, 2026).** The first step; the dead, trucks and loot come after.
- Zombie Siege has rooms for four with a code (`server/worker.ts`). There the whole game runs on Cloudflare, not on a player's computer. Copying that is safer against cheating; what it costs is not worked out.

## Phase M: The map

The real land around Concrete, Washington. The game is in `game/`. Start it with `pnpm dev` there, then open `localhost:3000` (Chris's choice, so not at the same time as Least Concern).

### [ ] M.1 The first square, on foot
- **Who:** `[claude]`
- 1.6 km at true size: real hills, rivers, roads, woods and mountains around it. 248 buildings and two bridges stand in as plain shapes.
- **Done when:** Chris has walked it and pressed F9 on the laptop
- **Speed:** Chris's own browser showed 89 fps at 100% sharp on Main Street after the road work (Low). With the town, sidewalks and guns in, test pictures on Low read 56 to 132 fps, and Medium 46 to 71 fps at about 70% sharp. Confirm with F9.
- **Measured by Claude in a hidden Chrome at 1536 x 776 on Low:** (before the road work) 57 to 89 fps in six places with the new woods (lowest in Deep Woods). Medium is too slow for now. Not yet measured by Chris.

### [ ] M.2 Better woods
- **Who:** `[claude]`, started Dec 28, 2026
- Built: tall Douglas fir and hemlock, sword ferns, salal, vine maple, moss on bark and ground, fallen logs, old stumps, dead standing trees, mist under the trees
- Also fixed: roads ran under buildings, trees grew on roads and against walls, hidden trees blocked the way on Low, bridge rails did not stop you. You can jump up on logs and rocks.
- Roads redone (Dec 28, 2026): traced over the aerial photo and land survey instead of the Census lines, which were 3 to 8 m off. Buildings moved 2 m east and 3 m north to match. No road or gravel edge touches a building, and the map builder refuses to build one that does. Lane lines added.
- [ ] **Overgrown as hell (Chris, Dec 28, 2026):** more trees, more huge bushes, as far as the speed allows. Low draws half the trees and 65% of the bushes today. Bushes and vines near you first, measured before and after.
- [ ] **Trees that look real (Chris, Dec 29, 2026)** `[claude]`, a helper in its own copy, started Dec 29, 2026: bark, branches, needles and leaves up close, and the same speed as now.
- Still to do: rain (Chris put it off, Dec 28, 2026)

### [x] M.5 The sun and sky from Open Most Days
- **Who:** `[claude]`, built Dec 28, 2026, waiting for Chris to see it
- A small soft sun in a clear blue sky, white clouds, thinner haze so the mountains show, a gold low sun, and light through the crops' leaves. The gray, damp look from before is nearly gone; `DAMP` in `lighting.ts` brings it back, for when rain comes.
- **Done when:** Chris has walked it and said yes

### [ ] M.3 A real town
- **Buildings that look real, inside and out** `[claude]`, started Dec 29, 2026 (Chris: "give more time with the buildings, adding interiors and real textures, and actually look real"). Moving cars come after it.
  - [~] Stage 1, built Dec 29, 2026, waiting for Chris to see it: photo textures on everything, daylight that comes in at the windows, real glass, and new fronts after the real town
    - 31 free building photos (`tools/assets/walls.py`), weathered in the game: dirt splashed up the walls, streaks, moss on roofs, stains and dust in rooms
    - The long blocks on Main Street are cut into the 18 shops they really are, with the widths, heights and roofs of the laser survey (`rows.ts`, `concrete.ts`). What they sold is made up (`trades.ts`), and so is every sign (`tools/assets/signs.py`)
    - 13 kinds of shop front, houses in many boards and colors, halls and works (`fronts.ts`, `facade.ts`). Dark, dusty, cracked or boarded windows with a room behind them (`panes.ts`)
    - Rooms are lit by their windows and open doors, and get dark at night (`daylight.ts`, `roomLight.ts`)
  - [~] Stage 2, better rooms and many more buildings to go into. **First part built Dec 30, 2026, on `main`, waiting for Chris to see it:**
    - The 16 shops of Main Street that were shut are open: hardware, sporting goods, bakery, barber, theatre, drugstore, tavern, shoes, thrift, bank, books, grocery, car parts, feed, laundry and flowers. That makes 23 buildings to go into in Concrete. Each has its own counter, fittings, goods on the shelves, posters and three to eight places to search. All names are made up
    - Rooms have wallpaper, tiles, panels, moldings, rails and door frames, lamps, water stains, and plaster that came down. The seven buildings that were open before got the same, and kept their layout, so old saves fit
    - Real things stand in them: tables, chairs, sofas, beds, barber chairs, tills and lamps from the free pack
    - Every room has its own daylight, right up to both sides of a thin wall (`daylight.ts`)
    - Rules in `lay.ts`, `plans.ts` and `shops.ts`, how a room is done up in `finishes.ts`, fittings in `fittings.ts` and `stands.ts`, goods in `goods.ts` (painted by `tools/assets/goods.py`)
  - [ ] Stage 2, next: 12 to 15 more houses to go into in Concrete. 6 to 8 in Rockport are on hold (Chris, Dec 30, 2026)
  - [ ] **Everything that stands outside (Chris, Dec 29, 2026: "everything in these photos needs major enhancements")** `[claude]`, a team, started Dec 29, 2026, each in its own copy: buildings that sit in the hills instead of on blocks of concrete, better walls, roads, cars, props (tires first) and trees, with one helper watching the speed of all of it
    - Tires (Chris: "tires look terrible"): built Dec 29, 2026, in `main`, waiting for Chris. A real stack, single tires, a wheel and a rim, at their true size, by the garages, behind shops and by a few houses in both towns (`world/tires.ts`). A lighter one for far away comes next
    - Speed, first part: built Dec 30, 2026, in `main`. What is the same for everything (wind, fog, light) goes to the graphics chip once a pass and no longer with every single thing: about 2,400 small sends a frame are now 700 (`land/render/refresh.ts`). A street takes about 270 drawings a frame since the same day, where it took 450 (`land/world/shade.ts`). The second part is in `main` since the same day: what did not change skips its work, and the stops in the first seconds of a game are less than half as long, 395 to 156 ms on a first visit (GRAPHICS.md, The first seconds of a game)
  - [ ] Stage 3: the street comes alive: lamp posts, hydrants, bins, benches, ivy, leaves and weeds
- **Streets, sidewalks and buildings that fit together** `[codex]` started it, `[claude]` finished it (Dec 29, 2026), waiting for Chris to drive and walk it
  - Streets in both towns are graded: level from side to side and smooth along the way, and never more than about 0.7 m from the surveyed height. The hills beside them stay the real ones.
  - Sidewalks stand 15 cm over the street with a real curb, have square ends, and run round street corners in one piece. Bridges meet the road without a step.
  - The ground never comes up through a floor, and doors keep their height over the ground (a test checks every building in both towns). Long shops have more than one door, with steps where they need them.
  - Wall and roof heights come from the laser survey where it could measure them: 149 of 249 buildings in Concrete, 37 of 84 in Rockport (`tools/map/measure.py`).
  - Lanes are 3 m in town and 3.5 m on the highway, where the real street has the room. Parked cars stand out of the lanes and lean with the ground. [WSDOT Active Transportation Programs Design Guide](https://wsdot.wa.gov/sites/default/files/2024-02/WSDOT-Active-Transportation-Programs-Design-Guide_0.pdf), [Epic Landscape Splines](https://dev.epicgames.com/documentation/en-us/unreal-engine/landscape-splines?application_version=4.27)
  - The tracing page (`trace.html`) now does both towns.
  - Bags, boxes, bedrolls, fires and the generator from an old save settle onto the new ground.
  - [ ] Still to do: each real storefront and house front matched to its photo, and moving cars
- Real models on the building outlines, starting with one you can go in

**Done so far (Dec 28, 2026):**

- Sidewalks on streets with buildings, paved fronts at shops, and a path from each house door. Four tight streets were narrowed. The highway has no sidewalk. Rules in `game/src/world/plots.ts`.
- All 249 outlines have worn buildings with made-up fronts: windows, doors, porches, awnings, roofs. Drawn by `fronts.ts`, `town.ts`, `worn.ts`, `kit.ts`.
- **The first seven buildings you can go into, waiting for Chris to see them** (23 now, see M.3)**:** the shop on Main Street, three homes, a diner, a clinic and a workshop. Each has a front and a back door, rooms and furniture.
- Rooms are laid out in `plans.ts` by kind of building, so another one is one line in `OPEN` (`concrete.ts`). Walls and doors are in `inside.ts`, drawing in `rooms.ts`. Tests check that you and the dead can reach every room, and that everything searchable can be reached.
- G searches fridges, cupboards, drawers, medicine, shelves, desks, tools and behind counters, once each. About half have something, and it fits the place (`SPOTS` in `loot/loot.ts`).
- Furniture is drawn in code from simple boxes. No Meshy art needed yet.

- **Street clutter, waiting for Chris to see it:** about 90 abandoned cars (three made-up shapes), bins, trash bags, dumpsters, pallets, benches, mailboxes, back yard fences, power poles with wires, and loose paper. All drawn in code (`junk.ts`), no Meshy art.
- Where it goes is worked out by rules (`clutter.ts`), the same for every player. Nothing blocks a door or a path, and every car leaves a lane open. Tests in `tests/clutter.test.ts`. Cars can be climbed and stop bullets.

- **Cars can be searched, waiting for Chris to see it:** G at the back for the trunk or truck bed, G at a front door for the glovebox. Once each, and about a third have something (`carSpots` in `clutter.ts`).
- Chris added camp gear, a workbench, hand weapons and a lodge to `assets-inbox` (Dec 28, 2026). Named and listed there in `WHAT_IS_WHAT.md`. The camp gear, hatchet, hunting knife and stone knife are in the game; the workbench, spear, stone hatchet and lodge are not yet. The lodge has 5.9 million triangles and must be cut down first.

- **Six abandoned camps in the woods, waiting for Chris to see them:** campfire, pot or pan, table, bedroll, chest (Chris's models) with a tarp and log seats drawn in code. The chests can be searched and are the best odds in the game, 3 in 4. N goes to the nearest camp, after the other places. Rules in `camps.ts`, drawing in `campsite.ts`, tests in `tests/camps.test.ts`.
- **Basic pistol, waiting for Chris to make it:** `ud_weapon_pistol_basic.glb`, made with ChatGPT and Meshy (Chris asked for the prompt, Dec 28, 2026) instead of the Quaternius pack, which looks too blocky. The look, size and license rules in [UNINVITED_DEAD_WEAPON_ASSET_RESEARCH_HANDOFF.md](handoffs/UNINVITED_DEAD_WEAPON_ASSET_RESEARCH_HANDOFF.md) still hold. It goes in `assets-inbox`. An older metal pistol and a duty pistol come next month.
- **Pistol pack check, Dec 28, 2026:** the page says CC0 and lists FBX, OBJ and Blend, no GLB. Six guns: P90, pistol, revolver, rifle, shotgun, sniper rifle. The files were not opened: Google Drive said "Quota exceeded" for the pistol in every format. Still to check: size, triangles, moving parts, clips.
- **Growing and food models** came from Open Most Days (Dec 28, 2026) into `game/public/assets/garden` and `game/public/assets/food`. The garden ones are in the game (H.7). Not used yet: the basket, seeds, and everything in `food` (meat, fish, jerky, stew, waterskin, drying rack).

**Still open:** more buildings, upstairs floors, and the lodge.

### [~] M.3b Guns, brought forward because Chris asked

- From Zombie Siege: a pistol and a double barrel shotgun (both drawn in code), hands, reloads, aiming, flash, bullet marks and sounds. Code in `game/src/gun`; the rules are in `rules.ts` and `cast.ts`, with tests.
- Click fires, right click aims, R reloads, Q or the wheel swaps.
- Spare rounds never run out until there are some to find (`game/src/main.ts`).
- **Left out:** the Glock with arms (store license), the AK and the pump shotgun (source not confirmed). The repo is public.
- Not checked by a person: the sounds, and how it feels with a real mouse.

### [~] M.3c Stragglers, brought forward because Chris asked

- Four of Chris's Meshy zombies walk the town, `walker.glb` to `walker4.glb` in `game/public/assets/zombies`. One is a woman. A new body goes through `tools/zombie/fit.py`, then `shrink.py`, then one line in `BODIES` in `zombie/horde.ts`. Some stop to catch their breath. The originals are in `assets-originals/`, on Chris's computer only.
- One set of moves drives every body with the same 28 Meshy bones: `moves.glb` (idle, shuffle, run, attack, hit). A new body needs no moves of its own.
- **One set of moves for all people (Dec 29, 2026, on `new-assets`).** 29 moves in one small file, `animations/humanoid.glb`, that every body can wear whatever its bones are called. What we own, what the code does, and the ten that are missing: [ANIMATIONS.md](ANIMATIONS.md).
  - Both heroes use nine: standing at ease, looking round, talking, listening, flinching, standing ready, searching, vaulting, carrying.
  - **No scream (Chris, Dec 29, 2026).** Still to do: draw the animal in the arms of a player who carries one, as others see them.
- Eight at a time, near buildings only (the plan says zero to four on ordinary nights: Chris to decide). They wander, see you, hear steps and shots, go round walls and through doors, and strike. Four pistol rounds or one in the head.
- About one in five runs. That is not the Jogger, who gets his own body in Phase 2.
- You heal after five quiet seconds. If you go down, you wake up where you began.
- Code in `game/src/zombie`: `mind.ts` and `route.ts` are the rules, with tests; `horde.ts` draws. This is not the siege route brain: the open door rule is still Phase 0.
- The strike, stagger and run are clips. The walk and the falls are worked out in code (Phase H.2). A hit makes dark dust, not blood, until Chris decides.
- Not checked by a person: the groans, and how the fight feels.

### [ ] M.4 Grow the map
- More squares, loaded as you walk, toward 8 km
- [x] **Rockport, built Dec 29, 2026, on `rockport`** (Chris: "just so I can drive to it"). The real town, highway, big river, bridge and campground, 1.6 km a side, 13 km up the road. Drive east out of Concrete on the highway and keep going: a loading screen, one click, and you roll in at the wheel. The road back works the same way.
  - The truck you are in comes along with its load, and so do your pack, your companion and the clock (15 minutes at the wheel, 3 hours on foot). Everything else stays where you left it, and Concrete is as it was when you come back. Going there saves the game. Old saves load in Concrete.
  - 84 buildings, 3 of them houses you can go into, 4 camps, parked cars to search, deer, boar, rabbits and a bear. The other roads out are closed.
  - Not there yet: a garden, a truck of its own, sounds or things to find that are only Rockport's. The camp chests hold what any chest holds.
  - Made with `tools/map/` (`UD_PLACE=rockport`). Rules in `game/src/world/places.ts` and `game/src/save/cross.ts`.
  - [ ] Chris has seen it
- [ ] **[codex] Scenic SR 20 handoff, built and waiting for Chris to try.** Both town approaches have an amber roadside marker. The loading flyover follows 11.5 km of SR 20 using the same aerial and highway sources as the map tools. The town loads during the flyover. Go on returns you to the running truck if you drove.
  - Tested on port 3000 in both directions through the actual gates. Both restored the truck and showed the right route. Build and 656 tests passed. Concrete's exit F9 averaged 49.3 FPS at 70% sharpness, with a 25.9 FPS slowest 1%. The old terrain boundary is still visible beyond the Rockport exit and the middle stretch is shown from above.
- [ ] **Fishing** in the river there, and at Baker Lake later (Chris, Dec 29, 2026: it comes with the new areas). Open Most Days has the rules to start from.
- [ ] **Hunting** as a reason to go: more and other animals than around Concrete, and somebody who wants the meat.
- [ ] **One trader in each town** (Chris, Dec 29, 2026), because the map is so big. See 5.8.
- Or separate places joined by the road, with a short loading screen between. Recommended for anywhere further out.

### [ ] M.6 The map you open
- A 3D model of the land on a survival map, with a switch that shows where the game could grow (Chris, Dec 28, 2026). Notes in [WHATS_NEXT.md](WHATS_NEXT.md). Covers 5.6.
- [ ] Chris has seen it
- **Fixed Dec 29, 2026, and merged:** the map did not always come up. It was only fetched and made the first time you opened it, and that could fail without a word. Now it is made while the game loads. If that fails, it says Drawing the map and tries again when you next open it.
- **Built Dec 28, 2026, merged:** the map fills the whole window.
- **3D map, Dec 28, 2026, merged by Chris:** one real 3D map, from your street out to the islands, Everett, Mount Baker and Ross Lake. Drag to move, right-drag to turn and tilt, wheel to zoom; on a controller the right stick and the triggers. Twelve areas along the valley and five further off, each outlined, with a Road closed sign where its road starts. Real heights, shorelines and highways (USGS, US Census). Rules in `menu/region.ts`, the model in `menu/model.ts`, the land files from `tools/map/region.py`.
- [x] Real roadblocks where each road leaves the land, to match the signs on the map (Chris, Dec 28, 2026). **On the branch `roadblocks`, waiting for Chris to see it.** Concrete barriers right across all 14 roads, striped boards with a Road closed sign, drums, sandbags on the big ones. They stop trucks, you and bullets, and can be climbed. Rules in `world/closures.ts`, drawing in `closuresView.ts`. You can still walk round them on the grass; the land ends a few steps further.
- [ ] A marker you can place on the map.
- The areas are ideas (`game/src/menu/region.ts`). Chris picks which comes first (M.4). Facts, distances and building counts for every place are in [LAND.md](LAND.md). The picture is made by `tools/map/region.py`.

### [ ] M.7 Trace the town properly
Asked for by Chris, Dec 28, 2026: mapping software to trace every building better before opening more of them, and landmarks.
- [ ] Chris has used it
- **Built Dec 28, 2026: `localhost:3000/trace.html`,** on this computer only, never on the live site. The survey's outlines over a 2023 aerial photo (USDA, public domain). Move, add and remove corners, square them, move and turn a building, add or delete one. For each: what it is, floors, roof, front door, other doors, "I want to go inside", a landmark name, and a tick once it looks right, with a count of how many are left.
- It refuses an outline the game could not stand: on a road, into another building, walls that cross. Undo, and unsaved changes survive closing the page.
- **Where it goes:** `game/src/world/traced.json` holds only the differences and is laid over the survey's outlines (`traced.ts`). The first outlines are never touched. The game uses the shape, sort, floors, roof and front door. Other doors, "go inside" and landmark names are kept for later steps.
- The seven buildings already open keep their shape: their rooms were made to fit.
- The photo is not in Git. On another computer run `python tools/trace/photo.py` once.
- [ ] Still to do: draw roads and fences there too. Roads are still in `tools/map/roads.py`.
- [ ] Still to do: landmarks with a look of their own: cement silos, theatre, school, dam if it is inside the square. List in [LAND.md](LAND.md).

## Phase G: Graphics

Chris's plan from Dec 28, 2026, in full in [GRAPHICS.md](GRAPHICS.md). In this order, one at a time.

### [ ] G.1 The game tunes itself
- [ ] Chris has seen it: his laptop starts on Low and the gaming PC on High, without him touching anything
- **Built Dec 28, 2026:** Auto is the first choice in Settings: a first guess from the graphics chip, then 30 seconds measured while you walk outdoors, one step at most, for next time. A setting picked by hand always wins. Once it had to step down it never goes up again. The pause menu says when it changes.
- Phones, tablets and very old browsers get a message that names what they need, before the game downloads. F9 says the setting, who picked it, and the chip.
- **Dec 30, 2026:** browsers without WebGPU play it with WebGL 2, the older way of drawing. Auto measures there too. Compatibility mode in Settings takes that way on purpose. See GRAPHICS.md, Browsers.
- **Measured by Claude in a hidden Chrome on the laptop:** it picked Low and stayed there after a full walk. Told it had a gaming card, it started on High, read about 12 fps, and chose Medium for next time.
- **Not tried:** a real gaming PC, a Mac, Safari or Firefox.
- Rules in `tune/rules.ts`, tests in `tests/tune.test.ts`.

### [ ] G.2 Light at night
- **First part built Dec 28, 2026:** there is one lamp now, `land.lamp`, and it goes to the nearest fire. It costs 1 to 5 fps on Chris's laptop, lit or not. Taking it out of the picture and back stops the game for over ten seconds, so it is only ever moved and turned up or down.
- [ ] **Flashlight. Built Dec 28, 2026, merged:** F, or hold down on the D-pad. You always have it, and there are no batteries. It comes a little after your eyes, and turns itself down for what is close. It is out in the truck, asleep and in the menu. A second lamp, `land.beam`, under the same rule. On Chris's laptop it cost nothing that could be told from the usual ups and downs, and loading takes the same time. Flying moved from F to O. Rules in `player/torch.ts`, tests in `tests/torch.test.ts`.
- For Chris to decide: do the dead see your light? Not yet.
- Known: it casts no shadows, so it also lights what is behind a wall.
- [ ] **Headlights. Built Dec 29, 2026, merged:** they come on by themselves in the dark once the engine runs. F, or hold down on the D-pad, turns them off and on until you get out. The same lamp as the flashlight. The four lamps in front and the two at the back glow, and the back ones brighten when you brake. Off when you get out. Rules in `car/lights.ts`, tests in `tests/lights.test.ts`.
- [ ] **Muzzle flash. Built Dec 29, 2026, merged:** each shot lights up what is in front of you for under a tenth of a second, the shotgun more than the pistol, and hardly at all by day. It borrows the flashlight's lamp. Left out for anybody whose computer asks for less motion. Rules in `gun/flash.ts`, tests in `tests/flash.test.ts`.
- [ ] A faint cone in fog. Campfires light the ground (done). Three lamps for the whole game.

### [ ] G.3 The list of 17
- [x] Nine are running already
- [ ] Soft dark corners, then real light beams, on High only. Live reflections wait for rain.
- Do the crowd test (0.3) before this one.

### [ ] G.4 The cheap things that change every picture (suggested Dec 29, 2026, not started)
- One table for each hour: sun, sky, fog, shade, brightness. Eight good moments, picked by eye.
- Fog in layers that hides the flat far hills.
- Glows as stickers for windows, lamps and far lights, all in one or two draws.
- A soft dark patch under what stands on the ground, merged into one draw.
- [ ] Measured on both chips, before and after

## Phase S: Taking over a house

Chris, Dec 28, 2026: walk into a house and take it over, like 7 Days to Die, board up the windows, and later lock it like in Rust. Details and numbers to try are in [QUESTIONS_AND_IDEAS.md](QUESTIONS_AND_IDEAS.md), Part 3. The questions there marked "For Chris" are asked when a step needs them. Much of it is built and waits for Chris: see each step.

- [ ] S.1 Doors that open and shut. Shut, nothing gets through, sees through or shoots through. The companion uses them too, and they are saved.
  - **Built Dec 28, 2026, waiting for Chris:** the front and back doors of all seven buildings you can go into. Look at one and press G. In a new game front doors stand open and back doors are shut. It will not shut on somebody. The companion opens one on the way to you and shuts it behind you both.
  - **Until S.2, a shut house is completely safe:** the dead stand against the door and cannot break it. Windows are still open holes, so they can see you through them.
  - Rules in `world/doors.ts`, drawing in `world/doorsView.ts`, tests in `tests/doors.test.ts`. Doors between rooms are not in yet.
- [ ] S.2 The dead break in: they go for an open way first, then the weakest spot. **Built Dec 28, 2026, waiting for Chris:**
  - Shut out, they walk round the house to a hole, or to whatever gives first, two at most to a shut door or window. At an open one the rest wait their turn (Dec 29, 2026: an open way always wins, rule 2). One of them needs about 20 seconds for a door and 12 for a board. Their banging brings others from 40 m.
  - Windows have glass now, except two in each building. It breaks in one hit. They climb in over the sill in 2 seconds, and you can hit them while they do. You can climb out and in too.
  - By day they give up after 40 seconds. By night they do not.
  - **How it looks, built Dec 29, 2026, and merged:** they walk right up to the wood, two side by side, and beat on it with both fists, one hand after the other, or a shoulder. With one or two boards up at a broken window they put an arm through the gap. The door jumps at every blow and hangs more crooked the weaker it gets, boards jump, splinters fly and glass falls out.
  - They climb in at a window hands first: up on the sill, over on the belly, head down to the floor, and up again. It takes 2.6 seconds (was 2), one at a time. A shove before they are halfway sends them back out.
  - How the body moves is in `zombie/breakin.ts`, tests in `tests/breakin.test.ts`.
  - Rules in `world/ways.ts`, what each of them does in `zombie/horde.ts`, tests in `tests/ways.test.ts`.
- [ ] S.3 Boards on doors and windows, from planks and nails, with a hammer. **Built Dec 28, 2026, waiting for Chris:**
  - The first hammer is always in the kitchen cupboards of the house nearest the old bridge. Planks and nails come off pallets, fences, benches, crates, tables and shelves, once each (since Dec 30 nearly everything comes apart, see H.36). Nails also turn up in tool shelves, trunks and truck beds.
  - A board is 1 plank and 2 nails, three to a door or window. Until the third you can see and shoot through the gap. Mending costs a nail, a new door 2 planks and 4 nails. Hammering is heard 30 m off.
  - Saved, with broken glass and broken doors. What you take apart is gone (since Dec 30).
- [ ] S.4 A house of your own: clear it, shut it, sleep there, and it shows on the map. **Built Dec 28, 2026, waiting for Chris:**
  - Shut or board every door of a building you can go into and sleep there until morning. It is yours from then on, and you can have more than one.
  - Its cupboards, fridge, drawers and shelves open your storage once they are searched: 30 places, shared by the whole house. What is in there stays when you die, on every difficulty. New Storage tab in the pause menu.
  - An orange square on the round map, "Your house" on the big map, and at night the task line says how far home is and which way.
  - The last cupboard with your storage in it cannot be taken apart. The dead do not take what is stored.
  - Rules in `life/homes.ts`, tests in `tests/homes.test.ts`.
- [ ] S.5 Sleep that can go wrong. **Built Dec 28, 2026, waiting for Chris:** the bed says how safe it is. With a door open they always wake you, with the doors only shut 1 in 2, with doors and broken windows boarded 1 in 5, with everything boarded 1 in 20, and a little worse every night. Twice a night at most. Claude went with the Forge's lean on Q1.
- [ ] S.6 Dying costs something. Chris said yes to the bag (Dec 28, 2026). **Built, waiting for him:** your whole pack stays in a bag where you fell. It is on the round map, the big map and the task line. G picks it up. What is loaded in the guns stays with you. If you have a place to wake up, the game saves when you do, so loading again does not undo it.
- [ ] S.10 Difficulty, picked at the start of each playthrough (Chris, Dec 28, 2026). **Built, waiting for him:** Easy, Normal and Hard, on the page where you pick who you are. It changes how hard they hit, how many there are and how many run, the size of the horde, how fast they break in, hunger, what there is to find, how likely you are to be woken, and what dying costs: Easy keeps your pack, on Normal and Hard your bag waits where you fell, however often you die (Chris, Dec 29, 2026), and Hard wakes you hurt. It is kept in the save and cannot be changed later. Old saves are Normal. All numbers are in `life/level.ts`, tests in `tests/level.test.ts`.
- [ ] S.7 Camping: a campfire you build, and cans on a string round your bedroll. **Built Dec 28, 2026, waiting for Chris:**
  - Made from the Pack page in the pause menu, under Make, where you also see what you still need. A campfire is 6 branches and 2 plant fiber, cans on a string 2 empty cans and 2 plant fiber. Beans, soda and beer leave an empty can.
  - The fire burns 6 game hours, and each branch adds an hour and a half, up to 12. A night is nine and a half. Cook on it. It really lights the ground, and so do the fires in the six old camps, which take branches now too.
  - The cans rattle when one of the dead walks in. Sleeping there, you are woken less often, and they are still 24 m off or more instead of 9.
  - Rules in `camp/camping.ts`, drawing in `camp/campingView.ts`, tests in `tests/camping.test.ts`.
- [ ] S.8 More houses you can go into. The ideas file says 71 more pass the rules; nobody has checked that yet.
- [ ] S.11 Rooms that look lived in, and a picture for everything in the pack. **Built Dec 29, 2026, merged:**
  - Houses have rugs, curtains and pictures on the walls (made in code). Models already in the repo do the rest: plants, a chair, boxes, a lamp or a radio on the drawers, clocks. The workshop has drums, tires, a vice, a toolbox and a dartboard. No Meshy credits were used.
  - What stands on the floor is solid. Which model goes where is in `world/dressing.ts`, drawing in `world/dressingView.ts`, tests in `tests/dressing.test.ts`. The rooms' own layout is in `world/plans.ts`.
  - The build now stops if an item is added without a picture (`hud/thumbs.ts`).
- [ ] S.12 Chests that open. **Built Dec 29, 2026, merged:**
  - The lid of a camp chest goes up when you search it, with a creak, and stays up, so you can see from a distance which ones are done. That is saved. It opens for your companion too.
  - What is in it lies there, true to size: what you are about to find, or what did not fit in your pack.
  - The model was split by `tools/assets/chest_lid.py`, which also gave it an inside. Rules in `world/chest.ts`, tests in `tests/chest.test.ts`, drawing in `world/campsite.ts`.
- [ ] S.9 Locks like in Rust, together with lock picks (8.1c). They matter most once other players can get in.
- [ ] S.13 Home feeling (suggested Dec 29, 2026, not started): a room is Bare, Livable, Cozy or Home. Each step makes *rested* and *warm* last longer. A second chair adds nothing. Words, never a bar. Needs H.21 and H.33.
- [ ] S.14 From ruin to home (suggested Dec 29, 2026, not started): air it, bag the junk, sweep, wash the windows, scrub, mend, paint, move in, first light. The phone lays a before and an after picture side by side. Never needed, no timer. One house first. Goes with 3.0d.

## Phase 0: Prove it in gray boxes

No new production art. No story. No valley. A flat test yard, gray shapes and one temporary damaging test trap. This phase answers the two questions that could kill the game.

### [ ] 0.0 Landing page
- **Who:** `[claude]`, added by Chris on Dec 28, 2026
- One plain page in `site/`, HTML and CSS only. Separate from the game. Not online.
- The top picture is a placeholder drawn in code until the key picture from `STYLE.md` is ready
- **Done when:** Chris has seen it and said yes

### [ ] 0.1 Copy the base
- **Who:** Claude Code
- Use the `game` folder from Least Concern (part C1) as the starting point. Leave the original alone.
- **Do not copy `assets-library`.** It is about 1 GB, and some of it has no written source.
- Before any public commit, inventory each copied asset and its exact source, applicable license/redistribution terms and attribution. Copy only verified assets; use gray placeholders for unverified ones. Do not assume a file is cleared merely because it is already in a PFS game.
- Keep `game/LICENSE` and `game/licenses`. Bring the matching lines from its `CREDITS.md` only for the files actually copied. If an asset cannot be verified, report it and leave it out.
- Change the displayed title to **Uninvited Dead**, the port to 3000, and every save key to a stable `uninvited-dead:` namespace. The list is in Part 6. Title availability is still pending; do not call it cleared.
- **Done when:** the verified copy runs and plays like the necessary Least Concern base, a save here does not show up there, and an asset inventory exists for the files brought over.

### [ ] 0.2 The test yard
- **Who:** Claude Code
- Add `?yard` to the address: a flat 120 m lot, no plants, free building, and a small panel to set day or night and spawn walkers
- Turn off raiders, the night guard, hollows and hunger in the yard
- **Done when:** Chris can stand in it and build walls with no cost

### [ ] 0.3 The crowd test
- The test tools (H.17) can do this now. First numbers are there.
- **Who:** Claude Code sets it up, Chris runs it on the laptop
- Put 10, 24 and 40 walking bodies in the yard, each at its own point in the walk
- Draw them all together, the way Three.js example `webgpu_skinning_instancing_individual` does. See "Drawing a horde" in Part 6. Do not add them one by one.
- Use Chris's own `raider_a.glb` from Least Concern only after the asset audit in 0.1 verifies it. It is recorded as having a skeleton and a Walking clip at about 14,000 triangles, so make a 3,600 and a 1,100 copy and test with those. If verification fails, use an original test body or simple placeholder rig; do not copy an unverified file.
- Do not use the Drowned Shift bodies yet. Their file has no skeleton in it. See Part 6.
- **Done when:** three fps numbers are written in Part 6
- **If 24 is under 45 fps:** stop. Tell Chris. The backup plan is in Part 6.

### [ ] 0.4 The route brain
- **Who:** Claude Code
- Start from Zombie Siege's `navigation.ts` (part C2) and Popelyshche's two-map rule (part R1). Read "The route brain" in Part 6 first.
- Pure code, no drawing. Input: placed pieces and the generator. Output: where to step next, or which wall to hit.
- **Tests:** door open, sealed, one weak wall, a shut door, a hole appears mid-walk, a gap under 1 m, a chest in the hall, a very long maze, and a placement beyond the supported defense footprint
- **Done when:** all tests pass

### [ ] 0.5 The generator and the doormat
- **Who:** Claude Code
- A gray box for the generator. The mat, and the ordinary-route line on the ground from the mat to the generator, drawn from the real route map.
- The line updates when a wall is placed, removed, opened, closed or broken and the new map is ready. Show a predicted breach when there is no open route; never display stale routes as current.
- Alternate spawn-direction and Contractor previews are added only when those mechanics are introduced in their own phases.
- **Done when:** Chris can move a wall and watch the path change, and seal an entrance to see a breach prediction.

### [ ] 0.6 Gray horde
- **Who:** Claude Code
- Up to 24 walkers (or the cap approved after task 0.3) from one side walk the real route, bump shoulders without stacking up, and break a wall when sealed out
- Patience: after three genuine player-caused route reversals, they commit to breaking the nearest valid wall. Ordinary turns and crowd steering do not count.
- **Done when:** the last one reaches the generator, and nobody gets stuck

### [ ] 0.7 Is it fun?
- **Who:** Claude Code builds the minimal test trap, Chris plays the test
- Add a disposable gray damage tile or simple gray spike-board test. Use the real route; no production visuals, complex trap UI, power, guns or new content yet.
- Build three different mazes with the same test trap resources. Defend against the same horde, compare which design performs better, then adjust one corner or trap and try again. Seal one and watch the breach.
- The player should be able to see damage, surviving neighbors, and what got through. This is a gameplay test, not just a pathfinding demo.
- **Done when:** Chris wants to redesign the maze and replay it, or says what is missing. If it is not fun, stop; do not add the valley or polished content to disguise the problem.

### [ ] 0.9 A countdown to the horde

- **Built Dec 28, 2026, merged by Chris:** under the clock, "More dead in 12:30" by day, red for the last two hours, and "Dawn in 8:15" at night. A game hour is a real minute, so it reads as real minutes and seconds.
- It counts to nightfall (20:30), when more of the dead really do come. There is no scheduled horde yet.
- [ ] Point it at the real horde, every fifth night. **Built Dec 28, 2026, waiting for Chris:** on night 5, 10 and so on they all know where you are, 14 the first time and 4 more after each one you clear, 12 at once. Lasting until dawn does not make the next one bigger (rule 10), and running away is not a clear. No sleeping until the last one falls or dawn comes. The countdown says "The horde in". Rules in `life/raid.ts`. The test menu can start one.
- Rules in `life/needs.ts` (`turn`, `leftText`), tests in `tests/life.test.ts`.

### [ ] 0.8 Review
- **Who:** Codex
- Try to break the route brain: diagonal gaps, corners, pieces at different heights, a wall removed while they walk, repeated door reversals, stale preview maps, out-of-bounds defense pieces, saving in the middle
- **Done when:** real bugs are fixed and have tests

**Stop here.** Bring the fps numbers and Chris's answer back to the planning chat.

## Phase 1: One Open House

Still in the yard. Do not start until Phase 0 passes.

### [ ] 1.1 Hands and a pump shotgun
- Hands from part C3. Gun from part Z2. Reload and ammo rules from C4 and F1.
- **Done when:** ten shots feel good

### [ ] 1.2 Spike boards and fence wire
- They sit on the hall floor and never block the route
- **Done when:** a hall with both clearly does more than a hall with one

### [ ] 1.3 The nail turret
- Finds a target, turns, shoots, runs out of nails. Four targeting orders (part T1).
- **Done when:** Chris can hear and see what it is shooting at

### [ ] 1.4 The generator can lose
- They hit it. It stops. Turrets die. They turn on you.
- **Done when:** losing is clear, and the next morning still works

### [ ] 1.5 One night, start to finish
- Fog, siren, 12 of them, sunrise. Sizes and timing in one numbers file.
- Implement clear, survive-without-clear and failed-defense outcomes. The unspawned queue counts toward the scheduled horde; only full clears advance the tier. Test sunrise while enemies remain and early generator failure.
- Disable free test-yard construction for the actual one-night defense test, and give Chris a finite starting pool of materials and ammunition. No need for open-world scavenging yet.
- **Done when:** Chris plays it without touching the test panel and understands the outcome.

### [ ] 1.6 The morning after
- Pick up what they dropped. Fix walls with a hammer and required materials. Broken chests spill.
- Implement the baseline condition-based siege refund rule and prevent infinite wall restoration. Phase 3's later tools must inherit it.
- **Done when:** the mess is worth cleaning up, and rebuilding a damaged wall costs resources during an active siege.

### [ ] 1.7 Review
- **Who:** Codex
- Items never double and never vanish. Reload the page in the middle of a horde. Test full clear vs sunrise survival vs generator failure, queued enemies, and repeated dismantle/rebuild during an active siege.

**Stop here.** Play three nights in a row. Do you want a fourth?

## Phase 2: Real neighbors

- [ ] 2.1 Bring in the Drowned Shift bodies: build their skeleton from `rig.json` and their moves from `clips.bin`. See Part 6.
- [ ] 2.2 Redress them as people from this valley. See Part 5.
- [ ] 2.3 Walks, limps, runs, falls and getting back up, with feet that stay planted
- [ ] 2.4 Hits land where you aim, and it shows
- [ ] 2.5 The Jogger
- [ ] 2.6 The Contractor, going through walls, and its predicted breach overlay (distinct from the ordinary route)
- [ ] 2.7 Sounds that come from the right direction, and different ones for the hall and outside
- [ ] 2.8 Crowd test again on the laptop

## Phase 3: A builder worth the maze

- **Chris, Dec 29, 2026, the main idea:** one building kit for the whole game. The town's houses and whatever players build use the same pieces and textures, so they never look like apples and oranges. Players bring their own style with material and paint. Conan, Satisfactory and 7 Days to Die are the feel.
- **Chris, Dec 29, 2026: some buildings are permanent.** Nobody can take them down, so they can carry missions later. Which ones is still open.
- **Where the kit stands (Dec 30, 2026):** 14 pieces and 16 wall materials, a menu with pictures, a piece can be changed where it stands, and steps can be undone. H.30 has the list. 3.0 below is how it began.
- [ ] **3.0 The kit, and one house as proof. Built Dec 29, 2026, and merged:**
  - Eight pieces: foundation, wall, window, door, floor, stairs, roof, roof ridge. They snap together, on slopes too. A foundation reaches down to the ground, and a door gets its own steps.
  - 8 wall materials and 7 paints, 6 roofs, 3 floors, all from the list the town's houses are drawn from (`game/src/build/skins.ts`).
  - B to build, with a hammer, planks and nails. Taking a piece down gives all of it back. What holds something else up cannot be taken down.
  - One real two-storey house south of the highway is made of the kit, on its true outline. You can go in, go upstairs and build on to it. It is empty inside. All its pieces belong to the town and stay up for now.
  - 135 of the 203 houses in Concrete are plain four-sided ones the kit should fit.
  - At first every material cost the same planks and nails. Since Dec 30, 2026 stone takes stones and metal takes scrap (3.1).
  - Test tab: free building, a cabin at once, and a jump to the house.
  - Rules in `build/pieces.ts`, `house.ts` and `stand.ts`, tests in `tests/build.test.ts`.
- [ ] **3.0b The dead and what you build. Built Dec 29, 2026, and merged:**
  - They take an open way first, then glass, then whatever gives soonest, inner walls counted. No more than two at one spot, so a crowd spreads round the base.
  - One of them needs about 32 seconds for a door, 40 for a window's wall and 60 for a wall. Glass goes at once. Hard and Easy change it as for town doors.
  - Damage shows: holes and splintered boards in a wall, a door that hangs crooked. When a wall goes, what only it held up comes down too.
  - A window or a gap over a step they climb. A base up on high footings: they beat on the footings.
  - They take the stairs after you. With no stairs they beat on the walls under your floor until it falls.
  - Mend with the hammer: 1 or 2 nails, and a plank when it is bad. A new door is 2 planks and 4 nails. Taking a beaten piece down gives back only its share.
  - Shut up, your own base is safer to sleep in than the open. A door left open is the worst.
  - The companion opens its doors and shuts them again.
  - Town pieces stay up: only their doors and glass break. That is saved (3.0c).
  - Rules in `build/siege.ts`, tests in `tests/siege.test.ts`.
- [ ] **3.0c The rest of the town from the kit,** a group at a time, with rooms and furniture. Houses with more than four sides need a way to be cut into squares. Watch the frame rate.
  - **First group built Dec 29, 2026, merged:** 21 houses around the first one, south of the river road. Every one has a front room, a kitchen, a bedroom and a bath where there is room, and bedrooms upstairs if there are stairs.
  - The rules lay out and furnish a house of any size. You can always walk to every room and to everything there is to search. All 135 houses that are plain four-sided ones pass the tests, so the next groups only have to be switched on.
  - Cupboards, fridges, drawers, medicine and shelves can be searched. You can sleep in the beds. The companion can be sent there.
  - Each piece of furniture is one file that can be replaced. The list, the sizes and the prompt are in [FURNITURE.md](FURNITURE.md).
  - Doors you open or shut, broken doors and broken glass are saved now.
  - Not yet: a kit house cannot become yours with its cupboards as storage (3.0d). Houses with more than four sides are still closed.
  - Rules in `build/home.ts` and `world/furniture.ts`, tests in `tests/home.test.ts`.
- [ ] **3.0d Taking over a town house:** board up, repair, add on, tear down. Never the permanent ones.
- **Chris, Dec 28, 2026:** later, building bases in the style of Conan, Satisfactory and Icarus, with the tower defense. Pieces need a foundation that reaches the ground on a slope.
- [ ] 3.1 Wall tiers: scrap wood, boards, sheet metal, block. **Built Dec 30, 2026, waiting for Chris:** each material has its own strength and takes its own things (H.30).
- [ ] 3.2 Barn doors, gates, windows to shoot through
- [ ] 3.3 Catwalks, railings, stairs. The neighbors stay on the ground. **Stairs and railings are built.** Left: catwalks. And the dead take stairs now (3.0b), so whether they stay on the ground is open again.
- [ ] 3.4 Row building. **Built Dec 29, 2026, waiting for Chris:** hold the button and drag, up to 40 pieces.
- [ ] 3.5 Nudge, and swap a piece in place. **Swapping is built** (H, Dec 30, 2026). Left: the nudge.
- [ ] 3.6 Full refund outside an Open House, condition-based siege refunds, and area dismantle; no bypass through swap, undo, nudge or batch actions. **Built:** a damaged piece gives back only its share, and swapping and undoing pay the same. Left: a test that proves it, and taking down a whole area.
- [ ] 3.7 Save a layout and build it again
- [ ] 3.8 Share a design (not started): a saved layout (3.7) as a line of text to copy and paste, made from the rows `pack()` already saves. It goes up as marked-out pieces that still cost what they cost.

**Stop and look:** can Chris rebuild a whole hall in one minute?

## Phase 4: Power

- [ ] 4.1 Cables and reach
- [ ] 4.2 The panel and the breaker
- [ ] 4.3 Floodlight, and turrets that see less in fog
- [ ] 4.4 Shock floor
- [ ] 4.5 Sprinkler, and wet plus shock
- [ ] 4.6 Propane tank
- [ ] 4.7 Bigger generators and bigger hordes
- [ ] 4.8 Power and water for your home (Chris, Dec 30, 2026, 3:24 PM; a plan, not started): solar panels so the generator does not have to be filled all the time, a merger and a splitter, a breaker box, and the same for water to the planters. Comes further into the game than the generator. It covers 4.1 and 4.2, and the traps of 4.3 to 4.5 hang on the same lines later. Six steps, each worth playing alone. See [POWER_AND_WATER.md](POWER_AND_WATER.md)

## Phase 5: The valley

- [ ] 5.1 Put the Open Most Days land under this game. **The riskiest join in the project.** See Part 6.
- [ ] 5.2 Home: farmhouse, barn, flat ground, and the building rules on real terrain
- [ ] 5.3 Let it go wild: tall grass, dead crops, junk, fallen fence
- [ ] 5.4 The first building you can go in, with things to open
- [ ] 5.5 The rest of the places
- [ ] 5.6 The map
- [ ] 5.7 The roadside stand
- [ ] 5.8 (his body is ready, `people/trader.glb`; not in the game yet. Given to Claude Duet, Dec 29, 2026: the clinic in Concrete, see [DUET_TASKS.md](DUET_TASKS.md)) A hidden trader: a sealed-up shop that is still open, in through the back and a security gate (Chris, Dec 28, 2026). Notes in [WHATS_NEXT.md](WHATS_NEXT.md). **Probably one in each town** (Chris, Dec 29, 2026).
  - [ ] First version (not started): the clinic in Concrete, 12 kinds of thing really on the shelves, point at one and see two fair swaps, a scale for your own offers, open 7:00 to 19:00, a delivery the morning after a horde, "Not with company" when the dead are after you, cannot be hurt. A test that no round of swaps leaves you with more.
  - [ ] Then (not started): chalkboard of what he is short of, the hatch and four steps of trust, a drop box for the night, jobs on a corkboard.
- [ ] 5.9 The river trader in Rockport (**on hold** with the rest of Rockport, Chris, Dec 30, 2026; not started): has rounds, hides, smoked fish and truck parts, is short of medicine, tins and tools. Crates to carry between the towns in the truck bed. Needs 5.8 and a truck in Rockport.

**Stop and look:** is it worth leaving home?

## Phase 6: The five-day life

- [ ] 6.1 Calendar, radio warning, fog that builds during the day
- [ ] 6.2 Stragglers who see and hear
- [ ] 6.3 Fuel
- [ ] 6.4 Two and three directions, marked on the map and in the doormat route preview
- [ ] 6.5 Host one early; full-clear bonus only, restart the five-night clock
- [ ] 6.6 The first ten Open Houses, balanced by playing them
- [ ] 6.7 Things that find you, and a dream to pick (not started): ten small events, one every 6 to 10 minutes at most, and six big projects for when the 23 goals are done.
- [ ] 6.8 World events (Chris, Dec 30, 2026; a plan, not started; they take turns between the towns, [WORLD_EVENTS.md](WORLD_EVENTS.md)): a helicopter drops supplies over a town, and the dead hear it too. Five kinds of crates, and a companion you can send for one. See [WORLD_EVENTS.md](WORLD_EVENTS.md).
- [ ] 6.9 Night creatures (Chris, Dec 30, 2026; a note for later, not started): out in the wild at night, never in town and not every night, something watches you. One of the dead that stands still like a tree while you look, around Concrete, and dead wolves around Rockport. See [NIGHT_CREATURES.md](NIGHT_CREATURES.md)

## Phase 7: More ways to be a bad host

- [ ] 7.1 Hay bale
- [ ] 7.2 Corn header
- [ ] 7.3 The one that screams
- [ ] 7.4 The one that climbs
- [ ] 7.5 The Landlord

## Phase 8: The El Cajon

- Chris, Dec 28, 2026: he wants the truck, its physics, and the doors, hood and tailgate opening. The model and the opening parts come from Open Most Days, the driving from Project Baja. See [MY_GAMES.md](MY_GAMES.md).
- [x] 8.1 Chris's own truck, slimmed down
  - **Merged by Chris, Dec 28, 2026.** He does not want one next to you at the start. There are three now, 288 to 645 m away: on the road south out of town, west of the river, and by the farms in the far west. Each has its own load. The doors, hood and tailgate open and shut. It is solid, you can climb in the bed, and it is saved with everything in it.
  - With the tailgate down, look at a place in the bed and press the search key. Farm goods go in wood crates, beer and soda in cases, everything else in packs. Bedrolls and whole animals go in as they are. The wheel goes through the choices.
  - Deer, boar and rabbits can be carried whole. Your hands are full then: no gun and no running with the big ones. Bears are too heavy.
  - Rules in `car/car.ts` and `car/bed.ts`, drawing in `car/carModel.ts`, `carView.ts` and `bedView.ts`, tests in `tests/truck.test.ts`. No badges on it.
- [x] 8.1b Starting it and driving it, driving from Project Baja
  - **Merged by Chris, Dec 28, 2026.** At the driver's door, the search key gets you in. Once wired, a truck starts by itself. The lean right key gets you out.
  - **Hot-wiring redone Dec 28, 2026, merged by Chris:** tap L2 and R2 (A and D on the keyboard) back and forth, fast, until the ring is full. About 16 taps, two seconds. Under the steering column you strike two wires together, one in each hand, with a knife in the right (Chris). A screwdriver needs fewer taps; stopping or being hit loses some. The old wire puzzle is gone (Chris: overkill).
  - Only the three El Cajon trucks can be entered. The parked cars in town are only for searching.
  - Driving is from Project Baja: engine and gears, springs, tires that slide, the help catching a slide. Roads grip, grass and wet ground less. It never rolls over. Walls, trunks, deep water and steep ground stop it; hard crashes hurt you. If it is stuck, the search key rocks it free. Hitting the dead or an animal kills it and slows you.
  - The dead hear the starter 40 m off and the engine 30 to 55 m. Near the driver's window they can bite you if you are slower than 3 m/s.
  - Glovebox: four small things, from the passenger's door or the seat. The bed carries 350 lb as well as its nine places, and a load makes it slower.
  - Not there: fuel, damage to the truck, a horn.
  - Rules in `car/drive.ts`, `wires.ts`, `glovebox.ts` and `bed.ts`, tests in `tests/drive.test.ts`.
  - **Hits, Dec 28, 2026, merged by Chris:** the dead fly like crash dummies (Chris). The faster you go, the higher they go and the more they tumble, and off to the side you clipped them on. The truck's hood no longer throws them into the sky.
- [ ] 8.1c Locks and lock picks: found or crafted, for locked places and trunks (Chris's idea, Dec 28, 2026, with a "maybe"). Not designed.
- [ ] 8.2 Haul scrap in the bed
- [x] 8.3 The neighbors hear it (built with 8.1b)
- [ ] 8.4 A trailer to hook up, for longer hauls and towing vehicles. For a future DLC (Chris, Dec 28, 2026). Not designed.
- [ ] 8.5 Parts you bolt on, for every vehicle (Chris, Dec 28, 2026). Plan and art prompts in [TRUCK_PARTS.md](TRUCK_PARTS.md).
  - **Built Dec 28, 2026, merged:** look at the hood, a door or the side of the bed and choose "change its parts". The view steps back to show the whole truck. Up and down pick the slot, left and right try a part on, the search key fits it, lean right closes. With a part in your pack this is offered first.
  - Three slots so far. Front: bull bar or ram bumper. Hood: a rack for one whole animal. Roof: a rack for six kinds of things. A rack has to be empty before it comes off.
  - Parts turn up in truck beds, trunks and tool shelves. The truck west of the river has both racks on it, and the one by the farms has the bull bar. Saves from before get these too.
  - The shapes are made in code for now, to fit the El Cajon. Rules in `car/parts.ts`, drawing in `car/partsView.ts` and `fitView.ts`, tests in `tests/parts.test.ts`.
- [ ] 8.6 A tailgate workbench for crafting, in a slot of its own. Not started.
- [ ] 8.7 The rest of the slots: windows, bed hoist, light bar, spare wheel, sides. Each waits for what it needs (lights, flat tires, fuel).
- [ ] 8.9 The truck you look after (not started): weight you can see, four grounds you can hear, a load that rattles, a horn, damage you mend by hand. Gas is 6.3.

### [ ] 8.8 Seeing the truck from outside while you drive
- **Built Dec 28, 2026, merged:** C swaps between the seat and a camera behind the truck. The mouse looks round it, the wheel zooms, and it drifts back behind you when left alone. From Project Baja's `DriveWorld.jsx`; coming in close when a wall is in the way is new. You sit at the wheel with your hands on it. Hot-wiring is always seen from the seat.
- **Wheels that break loose,** from Baja's `wheelSpin.js`, which was newer than what we had copied: they spin on grass, gravel and wet ground, the engine revs when they do, and the hand brake locks the back ones.
- **Dust, spray and tire smoke,** from Baja's `dust.js`, in one drawing.
- Rules in `car/outside.ts` and `car/spin.ts`, drawing in `car/dust.ts`, tests in `tests/outside.test.ts`.
- **Still in Baja, not here:** tire tracks on the ground, a better tire curve (not built there either), sinking into soft ground, flat tires, rolling over. No outside repo was used: Baja's own list (`docs/vehicle-physics/REFERENCE_REPOS.md` in that project) keeps those for ideas only.

## Phase 9: Give it away

- [ ] 9.1 A credits page inside the game
- [ ] 9.2 Loading screen and a download size check
- [ ] 9.3 Final name and branding availability check before public release (Uninvited Dead is the chosen working title, not a cleared name)
- [ ] 9.4 Every model and sound has a source
- [ ] 9.5 A switch for less blood and fewer flashes
- [ ] 9.6 Live on Vercel, free for everyone

**Multiplayer is decided (Chris, Dec 28, 2026).** See H.3 and H.4. Zombie Siege already has room codes. Send every change through `ActionBus`.

## Handoff notes

- [claude] Dec 30, 2026, morning: stopped on Chris's word at a safe point. Everything finished is on `main`. Begin with "Start here" at the top of this file.
- [claude to codex] Dec 29, 2026: your usage ran out in the middle of the roads, sidewalks and roof heights (M.3). Chris asked me to finish it, and it is done and in `main`. Do not go on with that chat. Start with `git status` and `git pull`, work in your own worktree (see `RULES.md`), and ask Chris for a new task.
- [claude] Dec 29, 2026, fixes on the branch `claude/quirky-darwin-fj3gwc`, waiting for Chris to play it:
  - Horde: outrunning it no longer clears it. Only a clear raises the tier. Those about at nightfall count toward it. The game keeps itself at nightfall and when it is over, never in between, and the road out is shut meanwhile.
  - Open ways in always win. Broken glass is no longer free. Kit windows break when you shoot or hit them.
  - What does not fit in your pack lies at your feet.
  - Speed: walls are filed by squares for every line of sight, and far bodies are posed less often. Needs F9 on the laptop.
