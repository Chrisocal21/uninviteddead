# Day Log

*Belongs to Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

What Claude is doing during a long run, written down while it happens. **If Chris asks "what is happening?", read "Right now", then the newest lines, and answer in a few short, plain sentences.** Times are Pacific. If "Last update" is more than an hour old, say so: the run may have stopped.

## Right now

**Last update:** Dec 31, 2026, 3:21 PM

- **Step:** stopped
- **Doing:** Nothing, waiting for go
- **Next:** Measure the speed of the first map step, then two lanes: map and school, church and silos
- **The live game:** 628049c since 2:32 PM, nothing new
- **Stuck or broken:** nothing
- **Waiting on Chris:** His words on the sound, and a go

## Newest pictures

All of them, with captions: [docs/pictures](pictures/README.md).

![What went live at 2:32 PM and the eighteen years are one game now: the fire hall between bent poles, leaves in the gutter and cracked asphalt](pictures/2026-12-31/1506-fire-hall-in-the-old-town.jpg)

*3:06 PM, step The real places: What went live at 2:32 PM and the eighteen years are one game now: the fire hall between bent poles, leaves in the gutter and cracked asphalt*

![First look, not finished: the high school with the road running under it, and the five cement silos by the highway. Both are built after photos of the real ones and the survey](pictures/2026-12-31/1443-school-and-silos-first-look.jpg)

*2:43 PM, step The real places: First look, not finished: the high school with the road running under it, and the five cement silos by the highway. Both are built after photos of the real ones and the survey*

![Four houses, before and after: a washing line with rags on it, a bicycle, a wheelbarrow, broken windows and a mark on the door](pictures/2026-12-31/1408-yards-before-after.jpg)

*2:08 PM, step Wins 4, 7 and 10: Four houses, before and after: a washing line with rags on it, a bicycle, a wheelbarrow, broken windows and a mark on the door*

## Today's steps

| Step | What | State |
|---|---|---|
| 1 | Put last night together, and test it | done, on the branch |
| 2 | Look for problems, and named starts | done, on the branch |
| 3 | Your game is kept when you close it | done, on the branch |
| 4 | Concrete stops feeling empty | done, on the branch |
| 5 | The sawed-off is found, not given | done, on the branch |
| 6 | Boards get weak | done, on the branch |
| 7 | Polish, worst first | done as far as it goes, the rest is in FOUND.md |
| 8 | The first trader | not today, February |

What each step means is in [TODAY.md](TODAY.md). All of it is on the branch `day/dec-31`, nothing on `main` yet.

## What happened, newest first

**Dec 31, 2026**

- **3:21 PM** Stopped cleanly on Chris's word. All branches are committed and pushed, what is half done says Unfinished. Where each one stands: top of TODAY.md. The new sound runs on Chris's computer for him to listen to
- **3:10 PM** What eighteen years cost: 70 instead of 74 frames. No layer is expensive by itself, it is many small ones
- **3:10 PM** The real fire hall is found: the small light roof at the very end of Main Street, on the corner by the old bridge. The house we made into one is a plain family house in the building register. Ours stays for today
- **3:10 PM** Taken from the box at the top of TODAY.md: five passes for every building with a picture after each, the high school (floor above the road goes up), the church on the hill, the silos, ducts and roof boxes in pass 4. For the bell only a bell and a rope for now
- **3:10 PM** Everything that is live since 2:32 PM is in today's branch, together with the first step of the bigger map. 1,889 tests, types and build are green, looked at in the game, no errors
- **2:43 PM** Frame rate, measured in turns: the clean town 74 on average, the town after eighteen years 70. On two streets it costs 8. Now each layer is measured on its own, to make the expensive one lighter
- **2:43 PM** The bigger map, first part: every place now says itself how big it is. Proof: old and new code make exactly the same land, trees, houses and streets, for all 625 squares of both towns
- **2:43 PM** The high school with the road running under it and the five cement silos stand in the game for the first time, built after real photos, the aerial photo and the laser survey. Not finished: the rock walls beside the road are still missing at the school. Both go to their real spots with the bigger map
- **2:09 PM** Chris: stop the green and the wear, put in the real places first. All three lanes stopped cleanly and switched: a bigger map, the cement silos and the town hall, the high school with the road under it
- **2:09 PM** Nine of the ten quick wins are in. New since the last entry: windows that look broken from across the street, painted arrows you can read from 30 meters, washing lines and bicycles in the yards, leaves in the gutters, earth washed over the road, faded road lines. 1,834 tests. One of them, a time limit, failed because the computer was busy: alone the work takes 45 of the 400 milliseconds allowed, and the test now takes the best of three tries
- **1:47 PM** Merged the second round: roofs that sag, crooked poles and hanging wires, about every third window broken, and nine houses that are gone. All 1,771 tests pass. Where somebody lives in an old save, nothing breaks. Frame rate on the three streets measured in the first start: 67 to 79, no slower than before. A second start was slower everywhere, also where nothing changed, so that part is measured again
- **1:09 PM** The first four of ten quick wins are in and tested (1,731 tests): **the green** (knee-high lawns, grass in every crack), **blackberries** up the walls, **notices** on poles and doors, and **the line of cars** out of town with suitcases along the road. Frame rate: Main Street 63 before and 70 now, the first houses 56 and 53, the west street 59 and 68, Deep Woods 61 and 61. The painted arrows are in too, but too small and too pale to count: they are being made bold
- **12:06 PM** One number for the eighteen years is built (`game/src/world/age.ts`). It says how old every building is, keeps one or two houses in every street good enough to live in, and shares out what each one tells, so that not everything happens to the same house. The clean town is still there: `?age=0` in the copy we work on. 1,687 tests and the build are green. Frame rate before: Main Street 63, the first houses 56, the west street 59, Deep Woods 61
- **11:11 AM** **Everything is together on the branch `day/dec-31`.** Two players can go to bed together and the night passes, seen in two windows. A kitchen knife skins and butchers. The campfire finds a level spot on a steep bank by itself. 13 of the 18 things found this morning are fixed and seen in the game. Four more are built and not seen yet, and the deer that floats is the chat's. All 1,609 tests, the types and the build pass, also with the older way of drawing and on Low. The trader has her rules (days, swaps, what she remembers) on `wip/lane-2`, and nothing of her is in the game
- **10:57 AM** **What a new player trips over, first part:** the line at the bottom is two short lines now, the bed says what to do ("board up 2 broken windows"), the top line says "Dark in", a kitchen knife cuts a deer, you start with your face to the town, the campfire finds a level spot by itself. Built and tested, but not all seen in the game yet: two players going to sleep together. **The hand that picks things up** comes open, closes round the thing and brings it to you. The open field runs at 55 fps on the strong chip. All 1,609 tests, the types and the build pass
- **10:46 AM** **The fire axe hangs behind glass**, in memory of a firefighter: a wooden case with a helmet on top and a brass plate, "In memory, 1978". You break the glass with a hit, the dead hear it, and the case stays open and empty after. **The sawed-off has to be found:** three shells lie in a drawer near the start, the gun lies under the bar in the tavern. Tried with a fresh save (found it) and an old one (kept its gun, and its old generator still runs on gas). All 1,581 tests, the types and the build pass
- **10:33 AM** **Boards get weak.** The boards on your doors and windows turn gray after three days, are weak after a week and barely hold after two. One plank and three nails make all of them good again, and the hint says when it is time. An old save loads, and its boards count as new. The second player sees the same boards. All 1,564 tests, the types and the build pass
- **10:29 AM** **From here on three lanes at once**, each in a copy of its own, one game open at a time. Lane 1: the fire station and the sawed-off. Lane 2: boards get weak, then the trader. Lane 3: the list in FOUND.md and the polish. Whatever is finished is merged here one by one, with every test, the types and the build after each. The fire station stands: a hall, a kitchen, a meeting room, a generator that runs on propane, and tanks on backyard grills
- **9:17 AM** The game now saves itself: every two minutes, when you close the page, and when you quit. You come back where you stood, on the same floor, in the truck if you sat in it. Not in the middle of a horde: then you go on from sunset. Dying still takes you to your bed. One save takes 2 thousandths of a second. An old save from last night loads. In a room for two nothing is saved, as before, and your own game stays as you left it
- **8:58 AM** Played the first day from the start, alone and with two windows. 18 things written down in FOUND.md, worst first, with pictures. The worst: with two players you cannot sleep, and a deer you carry floats through you. Three named starts for testing (first evening, just before the horde, a base in week three), only in the copy we work on
- **8:17 AM** **Step 1: everything from last night runs together** on the branch `day/dec-31`: cooking, the two tables, the lock on the build menu, the gun and the hands, the deer pile, the menu keys, and the cooking for two. Types, build and all 1,381 tests pass. Played: cooking with the gun in hand and shooting in between, skinning a rabbit at a table and at a fire, four animals in the truck, and a save made in the live version, which opens with everything in its place.
- **12:05 AM** Two players: whoever sits in a parked car is really drawn in it. Looked at and measured in all eleven kinds of cars, and nobody sticks out of a roof or a door. Also played helping each other up at three distances: 45 seconds are enough for a friend within about 250 meters.

**Dec 30, 2026**

- **11:08 PM** The animals are the same for two players now: both see the same deer, one shot counts for both, and only one of you gets the meat. So are a dish on a fire, the fires of the town's camps, bait, dropped bags, what is marked out to build, sitting down and carrying a deer. A campfire one of you took away stayed for the other one; fixed. All 1,308 tests pass, and it was tried in two copies over the real relay, and once alone.
- **10:24 PM** **You can help each other up.** With a friend in the game you do not wake up at home at once: you lie there for 45 seconds, and G beside you gets you back up in four. A bad wound stays bad until one of you sees to it, with a bandage, medicine or a strip of cloth. The pretend player does it too. The new parked cars and the companion's small menu are in the same version. All 1,286 tests pass.
- **9:59 PM** **You can drive together.** One of you drives, the other gets in on the right side with G and rides along. You see each other in the truck, both hands on the wheel, and its doors, parts, load and parking place are the same for both. All 1,251 tests pass.
- **9:26 PM** Two players: what you build and put down is the same for both. Walls, doors, furniture with what is in it, storage boxes, bedrolls, campfires, planters and the generator, also for a friend who comes in later. Tried with two copies and over the relay: a door follows in a quarter of a second, 90 pieces at once are there in 2 seconds
- **9:00 PM** What one of you takes is gone for both now: branches, berries, plants, furniture, wrecks and car parts. A felled tree lies the same way in both games. Taking the same wardrobe apart at the same moment can no longer go wrong. All 1,205 tests pass.
- **8:51 PM** Two players share one town now: the same dead, the same doors, windows and boards, and the same drawers and pockets. One nails a board, the other sees and hears it. One shoots, both see it fall. A friend who comes in later finds the town as it is by then. Found and fixed on the way: a friend whose page was still loading would have missed doors and bodies. All 1,200 tests pass, and playing alone is as before (109 fps on Low).
- **6:40 PM** Chris played with a second person over the live site, the first real game for two. Seeing each other works. Zombies and boards were still separate.
- **7:41 PM** Every one of the dead has cloth and something that fits who they were. Your companion patches you up, or goes off to find something. The exhaust sound is gone. In a room both of you have the same trees and bushes.
- **8:09 PM** Bad wounds stay: hurt to under half, your health no longer comes back by itself until somebody patches you up. Medicine, or two pieces of cloth. 1,170 tests pass.
- **6:01 PM** The relay for two players is up. Tried over it: walking, shots, a dropped line, a third person, the host leaving. Fixed on the way: a short break in the Wi-Fi would have locked you out, and two who came in at the same moment stood inside each other.
- **5:27 PM** Two players see each other for the first time: two copies side by side, Nora on one screen and Wes on the other, on Main Street. The pretend player works too.
- **4:37 PM** **That was the day.** Everything that works is on the main version and live. What is half done is on its own branch, with a line in the tracker on what is missing. One last speed run with everything in it: 86 fps on Main Street and 61 in the Deep Woods, on Medium on the strong chip, the same as before the wild food came in.
- **4:33 PM** **Two small faults in the truck are fixed:** the needles on the dash move (speed, revs and how warm the engine is), and the road no longer shows through by your feet. The chat's wild food, recipe books and phone map came onto the main version at the same time. All 1,113 tests pass with everything together, and the live site was played once more: start, phone map, cooking and the truck, no errors. The start runs at 72 fps on Medium.
- **4:19 PM** **A gaming laptop starts on Medium now, not on High.** The game took its chip for a desktop card. At the old bridge, the first thing a new player sees, that is 62 fps instead of 42, with nearly the same picture. A faster laptop still goes up to High by itself, and what a player picked in Settings stays.
- **4:16 PM** **The handoff notes are written**, at the top of [PHASE_TRACKER.md](PHASE_TRACKER.md): what is new, what was left out, whether it got faster, and what to try first tonight. Before that, a last look at the live site in a clean browser: new game, pause, pack, phone, cooking, handing things to Wes, the pump, the rifle, the truck, Compatibility mode and Low all work, with no error. The new light in the woods costs nothing: 61 fps with and without it.
- **4:03 PM** **More light in the woods by day** is live. Deep under the trees the ground, the ferns and the trunks can be made out at noon, about three quarters brighter on the ground. Open land, dawn, dusk and night are as they were, and it costs no speed. Step 11 (your companion hands you things) is left out today, because another chat is working in that part of the code until 5:00 PM.
- **3:57 PM** The hunting rifle is live. Four rounds, a bolt your right hand works after each shot, sights that reach far, its own rounds and sounds. The first one lies with nine rounds in the chest of the abandoned camp south-east of town. Tried on deer at 40, 51 and 60 meters: one round each. All 1070 tests pass. Also measured: the small chip on Medium does 37 fps on Main Street and 19 in the deep woods, so Low is right for it. High on the small chip was left out, to have the time for the rifle.
- **3:30 PM** Medium and High are measured on the strong chip. Medium is the best of both: 88 fps on Main Street and 62 in the deep woods. High: 62 and 33. The game measures this itself while you walk and steps down when High is too slow. The new steps 9 to 12 from Chris are in the plan, and the hunting rifle has begun.
- **3:15 PM** The closing speed run on the small chip is done, seven stops, both ways of drawing. With everything new in it, the game is as fast or faster than this morning at every stop: 61 fps on average instead of 54, and the slow moments went from 24 to 30 fps. In the deep woods 51 instead of 43. In browsers without WebGPU 67 instead of 64. No errors.
- **2:52 PM** Three more fixes, live: on High graphics the farthest shadows no longer draw every tree near you as well (3 million triangles less in the deep woods, same picture), eight lamps in a room make it bright instead of white, and a storage box only offers itself when you look at it. All 1019 tests pass. Now the closing speed run.
- **2:38 PM** Small faults fixed and live: stumps have bark and rings instead of being plain dark cylinders, a tap of G just before an action ends counts, the arrow keys work on the page for a new game, nothing shines through the build menu, and the stripes in the haze behind the title are gone. Measured on the strong chip on High against this morning: Main Street 61 fps then, 62 now, and the worst moment is 29 instead of 13. The deep woods are slow in both, 30 and 31 fps. That is what I look into next.
- **2:15 PM** Step 7 is played through. The new companion: he walks along at your pace, strolls about the house, jokes when all is quiet, called out four of the dead around the truck and shot at them from the other side, and sits properly in the truck. One wall up and down with the build menu, everything given back. The start on the lowest setting runs at 60 to 72 fps on the small chip. Live since 1:57 and 2:15 PM: you fall where you are, you can nail a window shut with a body under it, the horde night has its own line, goals say which way, and the arrow keys reach the heroes on the first page.
- **1:50 PM** Played a horde night inside a boarded house: they tore the boards off a window and climbed in, and two waves were beaten with the pump and the pistol. A save made the way last night's game wrote it loads with everything in place. Fixed, not live yet: when you fell, the view jumped to where you had fallen the time before; the top line said get inside in the middle of the fight; the goal line now tells you which way to go for a hammer, a hatchet and ripe food; and a body you have already searched says so.
- **1:32 PM** Played a whole day and a night in the game. Dug up potatoes from a planter, planted again, cooked them on a campfire, ate, boiled water from a tap, made a storage box, slept, got woken at midnight. The dead came in by the one door I had left open and did not touch the boarded one, as they should. Wes went down in the fight and could be helped up. With the door shut I slept until morning. Fixed on the way: kitchens have food more often when you are hungry and carry none, the goals now name the tap and know what you already have, K opens the right page, what Wes says no longer covers the prompt, names on the map stay clear of the menu, the quit question can be read, bullet marks are finger-sized. The helper finished its list too (fishing, hunting, garden, trees, hot-wiring, driving, a controller) and fixed seven things, the worst a freeze when you cut up a fallen tree. 993 tests pass.
- **1:11 PM** The pump shotgun is in the game: five shells, loaded one at a time, first one in the sporting goods store. Fixed and live: cutting up a fallen tree froze the picture for good, bodies vanished too soon, a fallen log stopped you like a wall, a wanderer 20 meters outside kept you from sleeping behind shut doors, and a message filled the screen after you took over a house. In testing: a door can be shut while you look out through it, and Wes gets in when every door is boarded up.
- **12:45 PM** Played a new game from the title through the first night: searched and took over the first house, made a campfire, nailed boards, was woken twice, died and got the bag back. Nine faults found and fixed, not live yet: Wes stayed outside when the last door was boarded, bodies vanished before you could search them, several empty searches in a row, a log across the way stopped you like a wall, searching wanted you too close, and four small ones. The pump shotgun is finished and gets two small fixes first.
- **12:18 PM** Pictures to show somebody are in: the dead on Main Street, Nora, a furnished house at night, the truck, deep woods, the bakery. And [Real Places](REAL_PLACES.md): eight places in the game next to a photo of the real one. The biggest difference: real riverbanks are full of leafy trees, ours are nearly all firs.
- **12:07 PM** Three things went live: cooking with twelve recipes, the double barrel made over as a sawed-off, and rounder menus with one clear color for what is chosen. All 967 tests pass, and the game is as fast as before (68 to 84 fps on the small chip).
- **11:37 AM** Cooking tried in the game: camp stew, chili, fish, potatoes, tea and oats, on a campfire, a stove and a barrel. Take it off in time or it burns. Recipe cards turn up in kitchens. Also found and fixed on the live game: after the first pause, words like G to search stayed hidden.
- **11:08 AM** The new roads are on main: worn, cracked asphalt, edges that crumble into gravel, wheel tracks on the forest roads, slab sidewalks. They are also faster: Main Street went from 66 to 75 fps on the small chip, and from 75 to 85 with the older way of drawing.
- **10:39 AM** Weapon parts are live: 26 parts for the pistol, the shotgun, the knives and the hatchet, and a Weapons tab in the pause menu. 956 tests pass, and it is as fast as before
- **10:17 AM** Weapon parts work in the game: put on, aimed, fired, saved and loaded again. Fixed on the way: the butt pad hung in the wrong place, bluing also colored the wood, and three small faults of the tab
- **10:06 AM** Weapon parts: types, 946 tests and the build are good. Next come the pictures
- **10:06 AM** The speed version is live. All 14 places draw as before, at the same speed or a little better, and the first seconds of a game stop less than half as long
- **9:50 AM** Ten speed measurements thrown away: a test browser of mine was still open, so two games shared the chip. They are being measured again, and a run now refuses to start next to another game
- **9:50 AM** Started the picture folder: pictures from the game with captions, for each step of the day
- **9:41 AM** Weapon parts: fitted to the newest guns. Two of the 28 parts are taken out, because the shotgun is full length by now
- **9:41 AM** The first seconds of a game: the longest stop is down from 395 to 156 ms on a first visit, and from 375 to 127 ms later
- **9:41 AM** The speed run found a fault in my new version before it went live: on a slow chip, Continue could leave you on the title. Repeated three times, fixed, and checked three times
- **9:19 AM** Compared pictures in 14 places with the speed change on and off (night, flashlight, reloading, a falling tree, building, driving, doors, phone): equal to the pixel.
- **9:14 AM** Fixed those three. Longest stop on a first visit 395 ms before, 156 ms now. On a later visit 375 ms before, 127 ms now. All 925 tests pass.
- **9:03 AM** Found why the game stops after you pick a hero: it opened the sound at that moment, looked for ways around the town all at once, and got the big map ready while you were already playing.
- **9:01 AM** The speed change passed all 922 tests.
- **9:00 AM** Step 1 done. The speed test of the game as it is: 43 to 65 fps on the small graphics chip, woods slowest. The older way of drawing (WebGL) is 15 to 20% faster on that chip. All 14 results are in SPEED_LOG.md.
- **8:39 AM** Six unfinished pieces of work are on GitHub now, each on its own branch, so they are no longer only on one laptop. Started the big speed test.
- **8:34 AM** Started the seven hour plan.
