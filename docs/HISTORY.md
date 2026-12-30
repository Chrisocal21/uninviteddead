# History

*Part 10 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

| Date | What happened |
|---|---|
| Dec 28, 2026 | Chris asked for an open world zombie tower defense like The Front. No public code for The Front was found. Open door rule, something in the base, and every fifth night were settled. |
| Dec 28, 2026 | Searched GitHub for first-person shooters, zombies and tower defense. Found Drowned Shift, Dead Tide and Yose Guardian. |
| Dec 28, 2026 | Scanned Chris's own repos. Found the route brain, the breaker, the land and the aged buildings. Found that most Zombie Siege models cannot be used. |
| Dec 28, 2026 | Tested the open door rule in a small simulation. Two maps work. One map does not. |
| Dec 28, 2026 | Initial working title was Wipe Your Feet. Keep that phrase on the in-world doormat. The earlier preliminary search was for that former name, not the new name. |
| Dec 28, 2026 | Chris selected **Uninvited Dead** as the working title. Tagline: The neighbors are coming over. Final name availability is not verified (task 9.3). |
| Dec 28, 2026 | ChatGPT completed the document-only planning review and incorporated five corrections. No code, performance tests, source audits, title searches or license checks were performed in this review. |
| Dec 28, 2026 | The first walkable square of Concrete, WA was built from public map data. Then the woods were replanted as Northwest forest, and collision was fixed for roads, buildings, bridges, trees and logs. |
| Dec 28, 2026 | Roads redone from the aerial photo and land survey, buildings lined up with them, lane lines added. Census road data is no longer used. |
| Dec 28, 2026 | Town built on the real outlines with worn textures, sidewalks and one shop to go into. Pistol, double barrel shotgun, hands and gun sounds brought over from Zombie Siege. `assets-inbox/` added for Chris to drop files in. Rain put off. |
| Dec 28, 2026 | Chris made a zombie in Meshy. He is in the town: he wanders, hunts by sight and sound, and can be shot. |
| Dec 28, 2026 | Chris made a reusable man in Meshy with seven moves, and a second zombie from him. Both zombies share those moves in the game. |
| Dec 28, 2026 | Gun handling and movement built: bash, lean, crawl, climb, recoil, and a settings screen for every key. |
| Dec 28, 2026 | Bodies fall as dead weight with human joints, and zombies shamble on a bad leg instead of striding. |
| Dec 28, 2026 | The body other players will see was built, with a double to try it on. Zombies can be searched, and there is a pack for what they carry. |
| Dec 28, 2026 | Hands and arms redone with a motion for each thing you do. The guns now use only the rounds you carry. |
| Dec 28, 2026 | Loading bar added, sized by how long each step really takes. Chris moved the map back to the front. |
| Dec 28, 2026 | Six more buildings to go into: three homes, a diner, a clinic and a workshop, with furniture to search. Percentages added to the phase tracker. |
| Dec 28, 2026 | Street clutter: abandoned cars, bins, dumpsters, fences, mailboxes, power poles and more, placed by rules and drawn in code. |
| Dec 28, 2026 | Cars can be searched. Chris's new models were named and listed in assets-inbox; none is in the game yet. |
| Dec 28, 2026 | Six abandoned camps in the woods, with Chris's camp gear and chests to search. |
| Dec 28, 2026 | Hatchet, hunting knife and stone knife can be held and swung. Chris's weapon art handoff added to the docs; it replaces the Meshy pistol prompt. |
| Dec 28, 2026 | Growing food: planter boxes in three back yards, seven crops, seeds in loot, and food that heals a little. |
| Dec 28, 2026 | Deer, rabbits, boar and a bear, and the survival loop: hunger, thirst, hunting, cooking, sleeping, and worse nights. |
| Dec 28, 2026 | Bedrolls made from branches and fiber, which are where you save and wake up. The game now keeps your progress. |
| Dec 28, 2026 | Saving merged. Fishing parked; the approved HUD is next. Chris's own games listed in MY_GAMES.md for reuse. |
| Dec 28, 2026 | HUD V1 built on the branch `hud`: compass, vitals with energy, five-slot hotbar, round map of the real land, and a task drawn from real needs. Waiting for Chris to see it in the game. |
| Dec 28, 2026 | 80 models brought over from Chris's other games: medical, survival items, tools, props, cabins, people and a wolf. Only the medkit, bandage and water bottle show in the game so far, in the hotbar. |
| Dec 28, 2026 | Chris approved the HUD, and it was merged with the first 80 models. |
| Dec 28, 2026 | Home and pause menus built in the HUD's look on the branch `menus`, and 124 more models brought over as placeholders for ChatGPT to improve. Waiting for Chris to see the menus. |
| Dec 28, 2026 | Menus redone after Chris saw them: a slow film from high over the land, a worn letterpress title, no hands. He asked for a tagline that feels more like zombie survival; Claude put in "They know where you live." and it waits for his yes. |
| Dec 28, 2026 | Chris approved the menus and they were merged. |
| Dec 28, 2026 | The El Cajon came over from Open Most Days on the branch `el-cajon`: doors, hood and tailgate open, the bed carries crates, cases, packs, bedrolls and whole animals, and it is all saved. Chris's logo went on the title, pause and Credits pages. Waiting for Chris to see it. |
| Dec 28, 2026 | The El Cajon and the logo were merged. On the branch `sun-and-sky`: the clear sky and soft sun of Open Most Days, and three trucks parked around the map instead of one beside you. Waiting for Chris to see it. |
| Dec 28, 2026 | The sun, sky and three trucks were merged. On the branch `driving`: hot-wiring, driving from Project Baja, a glovebox and a weight limit for the truck. Chris also asked for a countdown to the horde, a more natural run, and a trailer for a future DLC; none is started. |
| Dec 28, 2026 | Hot-wiring and driving were merged. On the branch `run-and-countdown`: a run with one hand showing at a time, a countdown to nightfall, and the dead tumbling when the truck hits them. Chris asked for bolt-on vehicle parts and a workbench on the truck; the plan and art prompts are in TRUCK_PARTS.md. |
| Dec 28, 2026 | The run, countdown and truck hits were merged. On the branch `vehicle-parts`: a vehicle menu with front, hood and roof slots, and four parts. Chris asked for a map with expansion areas, a test companion, controller play and hidden traders; the notes and order are in WHATS_NEXT.md. |
| Dec 28, 2026 | The vehicle menu was merged. On the branch `companion`: one test companion who follows, waits, comes back, fights as told and rides in the truck. Chris asked about an outside view while driving, and a companion who drives to a marker while he shoots from the window; both are planned. |
| Dec 28, 2026 | The companion was merged. On the branch `outside-view`: the truck from behind, wheels that spin and lock, and dust, all from Project Baja, and a driver at the wheel. |
| Dec 28, 2026 | The outside view was merged. On the branch `controller`: the whole game and its menus with an Xbox or PlayStation controller. Chris's graphics plan was saved as GRAPHICS.md and added as Phase G; none of it is built. |
| Dec 28, 2026 | The controller was merged. On the branch `quick-keys`: the driving controls moved from the middle of the screen to a short list over the health bar. |
| Dec 28, 2026 | The short list of driving controls was merged. The questions and ideas were checked against the code, and Chris said yes to adding them: Phase S, taking over a house, is new. On the branch `self-tuning`: the game picks and measures its own graphics (G.1). |
| Dec 28, 2026 | G.1 was merged. On the branch `pause-tabs`: the pause menu uses the whole window, with tabs for the map, pack, companion, settings and controls, and a Test tab for trying things quickly. |
| Dec 28, 2026 | The pause menu with tabs and the test tools were merged. On the branch `doors`: front and back doors that open and shut, for you and the companion. Chris asked for a companion who does real work, a menu you hold a button for, meat by the part and recipes: planned in COMPANION_AND_FOOD.md. |
| Dec 28, 2026 | Doors were merged. On the branch `companion-menu`: hold a button on the companion, or from anywhere, for a menu of orders on the left. |
| Dec 28, 2026 | The companion's hold menu was merged. On the branch `big-map`: the map fills the window, with a view of the whole Skagit valley and where the game could grow. |
| Dec 28, 2026 | Research on the whole valley written up in LAND.md, and a story brief for ChatGPT in STORY_BRIEF.md. Chris wants a survivor camp on Fidalgo Island and a tool to trace the town (M.7). |
| Dec 28, 2026 | The big map, the land research and the story brief were merged. On the branch `tracing`: a page to put every building outline right by hand over the aerial photo. |
| Dec 28, 2026 | The tracing page was merged. On the branch `companion-pack`: the companion has a pack of their own, seen side by side with yours, and fights with the blade you give them. |
| Dec 28, 2026 | The companion's pack was merged. On the branch `companion-trips`: they search what is near, or go out alone for some game hours and bring back what they found. |
| Dec 28, 2026 | The game has two heroes now: you pick one, and the other is your companion, who never dies. Chris sent both bodies, and they are in the game on the branch `heroes`. He also asked for a test menu that drops things into the world (H.22). |
| Dec 28, 2026 | Chris found the hot-wiring puzzle overkill. On the branch `hotwire`: tap L2 and R2 (A and D) in turn, fast, until it starts, with your hands on the wires in the truck. |
| Dec 28, 2026 | Hot-wiring now shows loose wires in both hands and a knife (Chris). On the branch `map-3d`: a 3D map of the whole territory, with the closed roads into the areas still to come. |
| Dec 28, 2026 | The heroes, loot trips, new hot-wiring and 3D map were merged. On the branch `roadblocks`: all 14 roads off the land are closed with barriers and signs. |
| Dec 28, 2026 | Roadblocks merged. Chris put the companion on the back burner to finish the loop. On the branch `break-in`: boards, breaking in, nights that can go wrong, and a horde every fifth night. |
| Dec 28, 2026 | Chris said yes to the bag that stays where you fell, and asked for difficulty at the start of each playthrough. Both are on the branch `difficulty`. |
| Dec 28, 2026 | Difficulty and the loop merged into `main`, not live yet: Vercel's deploy limit was reached, so from now on only `main` is published. On the branch `home-base`: a house of your own, with storage. |
| Dec 28, 2026 | `home-base` merged, and Vercel took it: the live site has everything up to there. On the branch `campfire`: a campfire you build, the first real light at night, and cans on a string. |
| Dec 28, 2026 | `campfire` merged. On the branch `flashlight`: a flashlight on F. |
| Dec 29, 2026 | `flashlight` merged. On the branch `headlights`: headlights that come on in the dark, and brake lights. |
| Dec 29, 2026 | `headlights` merged. On the branch `muzzle-flash`: shots light up what is in front of you. |
| Dec 29, 2026 | `muzzle-flash` merged. On the branch `asset-audit`: an audit of every early-game model for ChatGPT to review, before more Meshy credits are spent. |
| Dec 29, 2026 | `asset-audit` merged. On the branch `pictures-and-rooms`: a picture for everything in the pack, and rooms dressed with models we already had. |
| Dec 29, 2026 | `pictures-and-rooms` merged. On the branch `hands-eat-drink-light`: you see what you eat and drink, and the flashlight is in your hand. |
| Dec 29, 2026 | `hands-eat-drink-light` merged. On the branch `chest-lid`: camp chests open and show what is inside. Chris's two animation test files were tried on the game's bodies. |
| Dec 29, 2026 | `chest-lid` merged. Chris does not want the walkers' scream. Stopped for the night with nothing half done. |
| Dec 29, 2026 | On the branch `beat-and-climb`: the dead beat on doors and drag themselves in at windows, and the big map is ready as soon as you open it. |
| Dec 29, 2026 | `beat-and-climb` merged. On the branch `rockport`: a second real place, and the road to it. Chris wants fishing, hunting and one trader for each town in the new areas. |
| Dec 29, 2026 | `rockport` merged. Chris: one building kit for the player and the whole town, and some buildings permanent for missions. On the branch `build-kit`: the kit, and one real house made of it. |
| Dec 29, 2026 | `build-kit` merged. On the branch `dead-vs-builds`: the dead beat on what you build, climb in, take the stairs, and bring down what a wall held up. Chris's list for the mod menu, pack, storage boxes and companion menu is in the tracker (H.24 to H.27). |
| Dec 29, 2026 | `dead-vs-builds` merged. On the branch `mod-menu`: the Test tab is the Mods tab, with check boxes for god mode, fly mode and three more. |
| Dec 29, 2026 | `mod-menu` merged. On the branch `pack-on-tab`: Tab opens and closes the pack, you can use things from it, and N and T belong to the mod menu. |
| Dec 29, 2026 | `pack-on-tab` merged. On the branch `storage-boxes`: boxes you make and place, with a label you write on, both sides shown, and four ways to sort. |
| Dec 29, 2026 | `storage-boxes` merged. On the branch `mate-menu`: a full page for the companion, they loot what they kill and can be sent for one thing, and the game goes full screen. |
| Dec 29, 2026 | `mate-menu` merged. On the branch `town-kit`: 21 town houses made of the kit, with rooms and furniture, one file for each piece so it can be replaced (Chris: ChatGPT does round 2, Meshy round 3). A look back at the start and the end in `LOOK_BACK.md`. |
| Dec 29, 2026 | `town-kit` merged. Chris: finish the core loop of survival first, everything else later. On the branch `core-loop`: river water and boiling, fishing, berries, cutting down trees, planks, bandages, stew, and goals to play for. |
| Dec 29, 2026 | `core-loop` merged. Chris wants the menus and the work polished: building, cooking, crafting, boxes, fishing, hunting (H.30). On the branch `build-feel`: a build menu, the wheel turns, snapping on and off, dragging whole rows, and blueprints your companion builds. |
| Dec 29, 2026 | `build-feel` merged. On the branch `cooking`: the fixes from Claude Duet joined in, and the rules for the recipe book. Lists for Duet and for Meshy. |
| Dec 29, 2026 | Chris could not find building, crafting or Mods on the live site. Crafting got its own tab with pictures (K), the build menu opens without a hammer, Mods shows for everybody until release, and the keys for these are along the bottom of the screen. Menu look brief written for ChatGPT. |
| Dec 29, 2026 | `cooking` merged, with Claude Duet's count of the supplies. On the branch `new-assets`: Chris's new sink, toilet, bathtub, generator, gas can and trout, all of them usable, and two more zombies. Rules for models with moving parts and anchors written for ChatGPT. Finished models leave `assets-inbox` for `assets-originals`. All moves counted and put in one library that every body can wear; ten are still missing. |
| Dec 29, 2026 | Free assets first, and fighting before menus (Chris). On the branch `melee-moves`: six free CC0 blows for the whole body, new swings in your own view, hits that stick, a shove, a block and a kick, and wrists that bend like wrists. The bought pistol bash was rejected and is not in the game. |
| Dec 29, 2026 | A new refrigerator (Chris, Meshy): its door, freezer and drawer open, and the food in it stands on the shelves. The ten missing moves: companions sit by the fire, get up properly and point; the dead eat what you leave lying. The trader's body is ready. |
| Dec 29, 2026 | New hands in your own view: painted leather gloves, and an arm in one piece from cuff to shoulder (Chris asked for one that is connected properly). The first trader, in the clinic, goes to Claude Duet. |
| Dec 29, 2026 | Knives are held blade down from now on (Chris), with new swings. The old grip is for cutting up an animal, which now takes a moment. A phone that calls nobody goes into the plan (H.32). |
| Dec 29, 2026 | Hands that do things (Chris: "I need actions"): a move of the left hand for everything you do, the same on bodies and the companion, and an anchor on every item so it is held the way a person would. Big and floppy things stay out of the hand. All branches went into `main`, and work happens there from now on. |
| Dec 29, 2026 | A phone in the game (Chris, after the one in Open Most Days): camera, photos, notes, map and weather, no service ever, and a battery you charge at a truck or a generator. |
| Dec 29, 2026 | Streets like the real ones (Chris): graded roads, real curbs, sidewalks round the corners, clean bridge joints, and roofs at their surveyed height, in both towns. Codex started it and ran out of usage; Claude Code finished it. New rule: one tool in a folder at a time. |
| Dec 29, 2026 | Buildings that look real, stage 1 (Chris: "give more time with the buildings"): photo textures, daylight in rooms, real glass, and Main Street cut into its 18 real shops at their surveyed heights, with made-up names. |
| Dec 29, 2026 | A new pistol and a new double barrel shotgun, and hands that fit them (Chris: "the weapons and how they react, aim, the hands holding the weapons"). |
| Dec 29, 2026 | Research on traders and the best survival and open world games (Chris): [BEST_SURVIVOR_GAME.md](BEST_SURVIVOR_GAME.md). The suggestions are in the tracker and the ideas file, none of them approved yet. |
| Dec 29, 2026 | Real tires (Chris: "tires look terrible"), and the drive between the two towns shown from above on real aerial photos (Codex). |
| Dec 30, 2026 | First part of the speed work: what is the same for everything goes to the graphics chip once a pass. Nora's looks set aside for now (Chris). |
| Dec 30, 2026 | Played from the title screen to the first horde and on to Rockport, and fixed what stood out: the flame, the berries, the marker at the road out of town, and what the game says about wood and goals. The pause menu has a new look (Codex and Claude). Chris wrote the next list: it is at the top of the tracker. |
| Dec 30, 2026 | Nora has her real face: the head Chris made, fitted to her body, with glasses, earrings, a ponytail and eyes that blink and look at you. |
| Dec 30, 2026 | The game runs in browsers without WebGPU, and the world has its new look: low cloud, smoke and haze, duller colors, darker nights, and weather that drifts from day to day (Chris: "make this place less bright because a zombie outbreak happened"). |
| Dec 30, 2026 | Loading is about 40% shorter: on a laptop with a small graphics chip a first visit went from 58 to 35 seconds and a later one from 32 to 20. Each shader is written once, the woods are planted four times as fast with every plant in the same place, both towns stay in the browser, and the big map is drawn after the title is up. Trees far away are twice as sharp on Low and Medium. |
| Dec 30, 2026 | The 16 shops on Main Street are open, from the barber to the theatre, each with its own fittings, goods and posters, so Concrete has 23 buildings to go into. The older rooms have wallpaper, tiles, moldings and real furniture. |
| Dec 30, 2026 | Building has its second big part: 14 pieces drawn anew, 16 wall materials with paint and finishes for the inside, a menu that shows the real thing, changing a piece where it stands, and undo. Shadows start right where they should, in the whole game. |
| Dec 30, 2026 | A house becomes a home: 89 things to place, from beds and wardrobes to stoves, rugs, pictures and fences. They snap to walls, tables and each other, move with all that is in them, and give their parts back. Lamps light the room at night, electric ones off your generator. A comfortable room makes you rested. |
| Dec 30, 2026 | Your companion is a helper you can lean on: hold J for a ring of orders, have them keep a distance on the lookout or cover your back, and hear them call out what comes from behind. They gather wood, logs, fiber and stones and bring them to you, go out for a kind of thing, mend what is broken, and tell you what they would do next. Their page has half of what was on it. |
| Dec 30, 2026 | Nearly everything in the towns comes apart for parts: furniture, shelves, stoves, televisions, fences, dumpsters, and cars in three goes. Hold the use key with the right tool, and it is gone for good. Your companion can do it for you. |
| Dec 30, 2026 | Less work for every computer: the walls of a town throw one shadow together, all its glass is one piece, and far trucks throw none. A street takes about 270 drawings a frame where it took 450, and looks the same. |
| Dec 30, 2026 | The bridges are old concrete now, with a balustrade that has lost a bar here and there, tar in the cracks, worn lines, girders and piers. The one you start at was a flat grey slab. |
| Dec 30, 2026 | The game no longer stops for half a second when you first take out your phone or open the build menu. All notes brought up to date, with a "Start here" at the top of the phase tracker. |
| Dec 30, 2026 | The roads are old roads now: grey, cracked and patched asphalt that crumbles into gravel at the edges, two wheel tracks on the forest roads, and sidewalks laid in slabs. Main Street runs about 9 fps faster on a small graphics chip than with the old ones. |
| Dec 30, 2026 | Cooking is real cooking: twelve recipes over a campfire, a wood stove or a fire barrel. You see the food in the pot or pan go from raw to done to burnt, and a good meal does something for you for hours. Half the recipes are on cards in people's kitchens. Also fixed: the prompts ("G to search") stayed hidden for the rest of the game after the first pause. |
| Dec 30, 2026 | The double barrel is a sawed-off now: short barrels, a sawn grip, worn wood, and hands that close round it. Terrible past the length of a room. |
| Dec 30, 2026 | Rounder, calmer menus: one soft corner everywhere, no boxes inside boxes, more room, and amber always means the one that is chosen. The build book no longer shines through behind the pack. |
