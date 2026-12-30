# Early Game Asset Audit

*Written Dec 29, 2026 by Claude Code for ChatGPT to review before any more Meshy credits are spent. Nothing was generated and no code was changed.*

*Update, same day: every item in the pack now has a picture, and the rooms are dressed with models we already had (steps 1 and 2 of section 11, task S.11). Eating, drinking and holding the flashlight followed (step 3, task H.1b), then the chest lid (step 4, task S.12). The tables below show how things stood before that.*

## The short answer

**The early game needs one new Meshy model: a female walker.** Every walker in the game uses one of two male bodies. Almost everything else exists already, and most of the work is connecting, slimming or animating what we have.

| What | How many |
|---|---|
| New Meshy models that are clearly needed | 1: a rigged female walker |
| Meshy retextures worth considering | 1: a third walker outfit on the existing male body |
| New models to decide on after a playtest | 1: a baseball bat (code can probably build it) |
| Finished models in the repo that no code loads and the early game could use | About 20, listed in section 8 |

**The biggest gap is movement, not models.** Eating, drinking, refueling, pulling a generator cord and holding a flashlight have no hand animation yet.

## How this was checked

- **Measured:** triangles, textures, size, bones and clips were read out of every `.glb` in `assets-inbox` and `game/public/assets`.
- **Looked at:** pictures were rendered of the inbox models and about 50 of the game's. House rooms and one shop were looked at in the running game.
- **Integrated** means code in `game/src` loads the file. A few files share a name with an unrelated word in the code, so the loading code itself was read.
- **Not checked:** the inbox walking and running clips were not played. FBX and Blender files were not opened. Vehicles, buildings and animals were measured but not looked at for this audit.

**Reading the tables**

- **Tris** is triangles. **Tex** is texture size. C is color, N is normal, MR is metal and roughness.
- **Priority:** **P1** is the loop we are testing now (scavenge, shut up a house, survive the night). **P2** is the next step after it. **Later** is not early game.
- **Verdict:** *Reuse* as it is, *Reskin* with a new texture, *Repair* means scale, slim or split it, *New* means it needs Meshy.

---

## 1. The new generator and fuel can

Both files are in `assets-originals/not-used/`. Neither is in the game.

| | Portable generator | Fuel can |
|---|---|---|
| **File** | `Meshy_AI_ud_generator_portable_01_20261229_texture.glb` | `Meshy_AI_ud_fuel_can_01_20261229_texture.glb` |
| **Untextured copy** | `..._generate.glb`, same shape | `..._generate.glb`, same shape |
| **Model** | 4,867 tris, one mesh, 5.2 MB | 1,578 tris, one mesh, 5.3 MB |
| **Texture** | 2048 C only | 2048 C only |
| **Quality** | Very good: frame, tank, engine, outlets and switch all read clearly. Worn, no visible brand | Very good: worn red metal, clear handle and cap |
| **Size in the file** | 0.95 x 0.75 x 0.67 m | 0.65 x 0.95 x 0.34 m |
| **Rigged, animated, integrated** | No, no, no | No, no, no |
| **Verdict** | **Repair.** No new model | **Repair.** No new model |
| **Priority** | **P2** | **P2**, together with the generator |

**What the generator needs**
- Scale it. About 0.75 m long suits a portable unit.
- Slim the file with `tools/assets/slim.py`, like the camp gear.
- It is one fused mesh, so nothing on it can move alone. The pull cord, switch and fuel cap need small separate parts. Code can draw a cord and handle over the model.
- States: off, starting, running, out of fuel, damaged, broken. Shaking, smoke and a small light can all be code.
- Hands: pull the cord, pour fuel, repair.
- Sounds: cord pull, failed start, running loop, sputter, stop. There are none.
- A solid shape, a place for the dead to stand and hit it, and a health value.

**What the fuel can needs**
- Scale it to about 0.47 m tall, half its size in the file.
- A carry pose and a pouring animation, a hotbar picture, and a fuel amount.
- It should replace `items/jerry_can.glb`, the simpler script-built can, which is not used.

**Scope note:** the plan puts the generator in the later trap maze (tasks 0.5 and 1.4), fuel in 6.3 and power in Phase 4. Chris moved the maze to far late game. Bringing a simple generator forward, for light in your own house, would be a new decision for him.

**Before either goes in the repo:** add their source to the inbox notes, as was done for the others. Chris should confirm they came from his paid Meshy plan.

---

## 2. The two V4 protagonists

In `assets-originals/in-the-game/UNINVITED_DEAD_V4_PROTAGONISTS/`. **Both are already in the game.** The names are stand-ins.

| | Her (Nora) | Him (Wes) |
|---|---|---|
| **Inbox file** | `ud_female_01.glb` | `ud_male_01.glb` |
| **Game file** | `players/her.glb` | `players/him.glb` |
| **Model** | 13,989 tris, one mesh | 15,797 tris, one mesh |
| **Texture** | 2048 C in the inbox, 1024 C in the game | The same |
| **Look** | Olive raincoat, flannel shirt, glasses | Work vest, hoodie, ball cap |
| **Rig** | 52 bones, fingers included | 52 bones, the same names |
| **Clips supplied** | Walking (1.0 s), Running (0.6 s), each in its own file | The same |
| **Integrated** | Yes: playable, companion, and on the character page | Yes, the same |
| **Verdict** | **Reuse** | **Reuse** |
| **Priority** | **P1** | **P1** |

**How they move today:** in code, not from clips. `player/figure.ts` works out the legs, crouch, crawl, arms, search and bandage poses. The supplied walk and run clips are not used.

**Missing**
- Idle life: shifting weight, looking around, breathing.
- Eating, drinking, hammering, carrying, refueling and talking, as others see them.
- Finger poses. The bones are there.
- Coats, hats and glasses are part of the body, so clothes you find cannot be shown.
- The first-person arms use one shared sleeve. Each hero should have their own.

**Do not remake them.** Hair shine and sleeves can be done with texture and code. The bodies were made with a finger rig on request, so they should take new clips well, but that has not been tested.

---

## 3. The dead and other bodies

| Asset | Path | Model and texture | Rig and clips | In the game | Verdict | Priority |
|---|---|---|---|---|---|---|
| Walker 1, plaid shirt | inbox `zombie1.glb`, `ud_zombie_walker_male_01*.glb`; game `zombies/walker.glb` | Good. 7,062 tris, 2048 C, 1024 in the game | 28 bones. Walk and run | **Yes** | Reuse | **P1** |
| Walker 2, mustard shirt | inbox `ud_zombie_male_02.glb`; game `zombies/walker2.glb` | Good. 7,353 tris, 2048 C, 1024 in the game | 28 bones, no clips of its own | **Yes** | Reuse | **P1** |
| Shared moves | inbox `ud_male_moves_01.glb`; game `zombies/moves.glb` | Clips only in the game | Idle, Zombie_Walk, Zombie_Run, Attack, Hit. The inbox file also has Death_Back and Death_Front | **Yes**, five of seven. Falling is done by physics | Reuse | **P1** |
| Civilian, green shirt | inbox `ud_civilian_male_01.glb`; game `players/man.glb` | Good. 7,353 tris, 2048 C | 28 bones. Separate files for idle, hit, punch, walk, two runs, two falls | Loader's default file; the heroes replaced him on screen | **Reskin** as walker 3 | **P1** |
| **Female walker** | None | None | None | No | **New** | **P1** |
| Raider | `people/raider.glb` | More stylized than the rest. 14,364 tris, 1024 C | 22 bones. Idle, walk, run, attack, hit, death | No | Restyle before use | Later |
| Farmhand | `people/farmhand.glb` | Good. 10,505 tris, 1024 C | 28 bones. Walk, run, idle, sit, plant, pick, hoe, water, wipe brow | No | **Reuse its clips.** Best source of work moves we have | P2 |
| Fisherman | `people/fisherman.glb` | Good. 12,358 tris, 1024 C | 52 bones. Walk, run, idle, talk, listen | No | Reuse his talk and listen clips for the heroes or a trader | P2 |
| Hiker, mechanic, road worker, shopkeeper, clerk, butcher, smoker, two men, one woman | `people/*.glb` | Good. About 18,000 tris each | Only 13 bones. Idle, talk, some walk | No | Fine standing still, such as a trader. Not as walkers | Later |

**Walker movement still missing:** beating on a door or window (it reuses Attack), climbing through a window, getting up, crawling, and more than one shamble and attack. `gait.ts` already gives each one its own limp in code, which hides much of the repetition.

**Why the female walker is worth credits**
- Two male bodies fill the whole horde, so everyone sees the repetition.
- The one spare woman, `woman_white_shirt.glb`, has 13 bones and 18,000 tris. She cannot use the shared moves without a new rig.
- Reskinning the female hero would put her face on the dead.

**Match the existing walkers:** about 7,000 tris, T-pose, one 2048 texture, the same 28 bone names. Then all five moves should work with no new clips. Everyday clothes, no logos, no gore.

---

## 4. Weapons and tools

### In your hands now

| Asset | Path | Quality | Animated | Verdict | Priority |
|---|---|---|---|---|---|
| Pistol | `weapons/pistol.glb`, made by `tools/assets/guns.py` | Good | Yes: slide, trigger, magazine, reload, bash | Reuse | **P1** |
| Shotgun | `weapons/shotgun.glb`, the same script | Good | Yes: loading shells, firing | Reuse | **P1** |
| Hatchet | inbox `ud_weapon_hatchet.glb`; game `weapons/hatchet.glb` | Very good. 3,450 tris, 1024 C | Swings, in code | Reuse | **P1** |
| Hunting knife | inbox `ud_weapon_hunting_knife.glb`; game `weapons/hunting_knife.glb` | Very good. 2,382 tris, 1024 C | Swings, in code | Reuse | **P1** |
| Stone knife | inbox `ud_weapon_stone_knife.glb`; game `weapons/stone_knife.glb` | Very good. 2,413 tris, 1024 C | Swings, in code | Reuse | **P1** |
| Hands | `hands/left-hand.glb`, `right-hand.glb` | Plain shape, 2,314 tris, no texture. Gloves and sleeves painted in code | 25 bones each, posed in code | **Repair.** Chris has parked better hands | P2 |
| Hammer | `props/hammer.glb` | Good. 678 tris, 256 | Hammering boards, in code | Reuse. Could also become a weapon | **P1** |

### Here, but not in your hands

| Asset | Path | Quality | What it needs | Verdict | Priority |
|---|---|---|---|---|---|
| Flashlight | `items/flashlight.glb` | Good. 1,254 tris, 512 C | The light works; the model is never shown. A left-hand hold and a glowing lens. Decide what happens with two-handed guns | Reuse | **P1** |
| Wood spear | inbox `ud_weapon_wood_spear.glb`; `tools/spear_wood.glb` | Very good. 1,230 tris | A two-handed hold and a stab | Reuse | P2 |
| Hunting rifle | inbox `ud_weapon_rifle_hunting_slim.glb`; `weapons/hunting_rifle.glb` | Good. 5,998 tris, 1024 C, N, MR | One fused mesh: the bolt must be split off. Reload, scope, sounds | Repair | P2 |
| Handgun | inbox `ud_weapon_handgun_slim.glb` | Good. 5,000 tris, 1024 C, N, MR | One fused mesh, so the slide and magazine cannot move. **It closely resembles a real make**, which our rules do not allow | Do not use as it is | None |
| Heavy rifle | inbox `ud_weapon_rifle_heavy_slim.glb` | Good. 6,998 tris, 1024 C, N, MR | One fused mesh. Same worry about a real make. Too strong for early on | Do not use as it is | Later |
| Stone hatchet | inbox `ud_weapon_stone_hatchet_fbx.zip`; `tools/axe_stone.glb` | Game file: 3,329 tris, 1024 C | Probably the same model; not compared. The swing exists already | Reuse the game file | P2 |
| Pickaxes, bows, arrows, torch, fishing rod, fishing spear | `tools/`, `items/` | Good, 1024 C | Each needs its own system and motion first | Reuse later | Later |
| Shovel, wrench | `tools/shovel.glb`, `wrench.glb` | Simple, script-built, no texture | The wrench is an open wrench, not the pipe wrench the loot list names | Shovel: reuse. Pipe wrench: see below | P2 |
| Six low-poly guns | inbox `Animated FPS Guns - Jun 2018` | Flat style that does not match. FBX and Blender only | **Stay local.** Used as study material so far | Study only | None |

### Named in the loot, with no model

| Item | Best answer |
|---|---|
| Baseball bat | Simple round shape: build it in code. Meshy only if that looks wrong |
| Kitchen knife | Reshape in code, starting from `tools/knife_iron.glb`, which is probably a second copy of the hunting knife |
| Pipe wrench | Low priority. Rename it "Wrench" and the model we have fits |
| Screwdriver | Build in code. It is seen for a moment at most |
| Old revolver, target pistol | They cannot be fired today. Decide if they should be before making art |

---

## 5. Camp and house gear

All of these came from Meshy and are **very good**: 700 to 2,200 tris, one 2048 C texture in the inbox, slimmed to 512 in the game. None has bones and none needs them. Each inbox file marked `_unscaled` is a spare copy. The bedroll has no scaled copy, so the game sizes it.

| Asset | Inbox path | Game path | In the game | Still missing | Verdict | Priority |
|---|---|---|---|---|---|---|
| Bedroll | `ud_prop_bedroll.glb` | `props/bedroll.glb` | **Yes:** camps, your own, the truck bed | A rolled-up version. A hotbar picture | Reuse | **P1** |
| Campfire | `ud_prop_campfire.glb` | `props/campfire.glb` | **Yes:** camps and built by you | Burned-out look | Reuse | **P1** |
| Grate | `ud_prop_campfire_grate.glb` | `props/campfire_grate.glb` | **Yes**, old camps | Nothing | Reuse | **P1** |
| Pot | `ud_prop_cooking_pot.glb` | `props/cooking_pot.glb` | **Yes**, old camps | Water and stew inside, steam. `food/stew.glb` may fit | Reuse | P2 |
| Tripod | `ud_prop_cooking_tripod.glb` | `props/cooking_tripod.glb` | **Yes**, old camps | Nothing | Reuse | P2 |
| Frying pan | `ud_prop_frying_pan.glb` | `props/frying_pan.glb` | **Yes**, old camps | Meat in the pan | Reuse | P2 |
| Storage chest | `ud_prop_storage_chest.glb` | `props/storage_chest.glb` | **Yes**, old camps | The lid was part of the mesh. Split Dec 29, 2026, and it opens now. You cannot place one yourself yet | Repair | **P1** |
| Log table | `ud_prop_table_rustic.glb` | `props/table_rustic.glb` | **Yes**, old camps | Nothing | Reuse | P2 |
| Metal workbench | `ud_prop_workbench_metal.glb` | `props/workbench_metal.glb` | No | Place it in the workshop or your house. A use animation and a crafting list | Reuse | P2 |
| Lodge | `ud_building_frontier_lodge.glb` | None | No | 5.9 million tris and 182 MB. Needs a full rebuild, and has no inside | Leave it | Later |

`props/workbench_rustic.glb` and `props/electronics_bench.glb` have the same triangle counts as the table and the metal bench. They are probably second copies.

---

## 6. Things you carry

"Picture" means the small one on the hotbar and Pack page.

| Item | Model we have | Picture | Verdict | Priority |
|---|---|---|---|---|
| Water bottle | `items/water_bottle.glb`, good | Yes | Reuse. Needs a drinking animation | **P1** |
| First aid kit | `items/medkit.glb`, good | Yes | Reuse | **P1** |
| Bandage | `items/bandage_cloth.glb`, good | Yes | Reuse. The motion exists | **P1** |
| Painkillers | Built in code | Yes | Reuse. The motion exists | **P1** |
| Beans, soda, beer, empty can | Built in code | Yes | Reuse. Needs eating and drinking animations | **P1** |
| Candy bar, crackers | Built in code | Yes | Reuse | **P1** |
| Jerky, cooked meat | `food/jerky.glb`, `food/steak.glb`, good | Yes | Reuse | **P1** |
| **Raw meat** | `food/meat.glb`, good | **No** | Reuse: connect it | **P1** |
| **Branches** | `items/sticks.glb`, very good | **No** | Reuse: connect it | **P1** |
| **Plant fiber** | `items/fiber.glb`, very good | **No** | Reuse: connect it | **P1** |
| **Bedroll** | `props/bedroll.glb` | **No** | Reuse: connect it | **P1** |
| **Pistol rounds, shotgun shells** | None | **No** | Build in code | **P1** |
| Planks | `props/planks.glb`, simple | Yes | Reuse | **P1** |
| Nails | `props/nuts_and_bolts.glb`: shows bolts in a box | Yes | Build a pile of nails in code | P2 |
| Vegetables | `food/` and `garden/`, or built in code | Yes | Reuse | P2 |
| Seven kinds of seeds | `garden/seeds.glb` | **No** | One seed packet in code, in seven colors | P2 |
| Six pieces of clothing | None | **No** | Flat icons. No 3D until clothes can be worn | Later |
| Four truck parts | Built in code: `car/partsView.ts` | **No** | Take the picture from the model we have | P2 |
| Your dropped bag | Built in code: `camp/bagView.ts` | Not needed | Reuse | **P1** |

---

## 7. What the game builds in code

These have no file. All are in the game.

| What | Where | Quality | Missing | Verdict | Priority |
|---|---|---|---|---|---|
| Sofa, bed, dresser, cupboards, stove, fridge, tub, toilet, shelves, desks, stools, TV | `world/rooms.ts` | Fair to good: plain boxes in a worn texture that match the buildings | Doors and drawers do not open. **Rooms look empty** | Reuse, and dress the rooms with section 8 | **P1** |
| Doors, frames, glass, boards | `world/doorsView.ts`, `waysView.ts` | Good | They swing, break and board up already | Reuse | **P1** |
| Old cars, bins, dumpsters, bags, pallets, benches, fences, mailboxes, poles, paper | `world/junk.ts` | Taking them apart: works since Dec 30 | None. What you take apart is gone, and a car comes apart in three goes | Reuse | Done |
| Road closures, signs, barriers | `world/closuresView.ts`, `roadblock.ts` | Not looked at this time | Nothing | Reuse | Done |
| Flames, smoke, muzzle flash, bullet marks | `world/campsite.ts`, `gun/effects.ts` | Good | Generator smoke | Reuse | **P1** |
| Cans on a string | `camp/campingView.ts` | Good | Nothing | Reuse | **P1** |
| The El Cajon | `car/carModel.ts` | Very good. Doors, hood, tailgate, wheels, lights | Nothing early | Reuse | **P1** |
| Truck parts, crates, cans and packs in the bed | `car/partsView.ts`, `bedView.ts` | Not looked at this time | Nothing early | Reuse | P2 |
| Land, trees, grass, rocks, water, sky | `land/` | Good | Nothing early | Reuse | Done |

---

## 8. In the repo, not used, and useful early

**These cost no credits.** Paths are under `game/public/assets/`.

| Use | Files |
|---|---|
| **Dress the rooms** | `props/cardboard_box`, `chair_lounge`, `desk_lamp`, `wall_clock`, `potted_plant`, `boombox`, `newspapers`, `dartboard` |
| **Dress sheds and the workshop** | `props/workbench_wood`, `workbench_metal`, `shelf_metal`, `tool_drawers`, `toolbox_metal`, `bench_vice`, `drum_blue`, `drum_green`, `sawhorses`, `tire_stack` |
| **Better loot containers** | `props/supply_case` (very good), `toolbox_metal` |
| **Camping** | `props/tent` (very good), `props/tarp` |
| **Crafting materials** | `items/rope`, `cloth`, `scrap_metal`, `leather`, `hide`, `tinder`, `sharp_stone` |
| **Power, if it comes forward** | `items/batteries`, `car_battery`, `copper_wire`, `circuit_board`, `bulb` |
| **Radio** | `items/radio`, a handheld one |
| **Cooking** | `food/stew`, `drying-rack`, `waterskin` |

Most of these have one mesh and one 512 or 1024 texture. The script-built ones have flat colors and no texture, so they look plainer up close. `chair_lounge`, `cardboard_box` and `desk_lamp` run 2,900 to 5,800 tris, which is heavy if many are placed.

**Animals:** deer, rabbit, boar and bear are in the game. The first three have only walk and run, so grazing and falling come from code. `wolf` (walk and run) and `chicken` (no bones, 18,812 tris) are not used. Not needed early.

**Leave for later**
- **All 25 files in the vehicles folder.** None is needed early. `pickup_blue_*`, `pickup_brown_rust` and both tow trucks are 42,000 to 60,000 tris, too heavy without slimming. Two simple wrecks, `wreck_pickup` and `wreck_step_van`, could dress a road sooner.
- **The buildings folder.** No insides. The game builds its own.
- **Engine parts, shop machines, stadium lights, bleachers, canopies, fish.**
- **`hands/arms_sleeves.glb`.** Good looking, but 10,000 tris with no bones, so it cannot hold anything.

---

## 9. Missing movement, in order

| # | Movement | Who sees it | How | Priority |
|---|---|---|---|---|
| 1 | Eating and drinking | You | Code: the hand brings the item up, like the pills motion | **P1** |
| 2 | Holding the flashlight | You, others | Code: a left-hand pose | **P1** |
| 3 | Beating on doors and windows | You | Code, or one clip shared by all walkers | **P1** |
| 4 | Climbing through a window | You | Code first | **P1** |
| 5 | Chest lid opening | You | Split the lid, then code | **P1** |
| 6 | Hero idle | Everyone near the companion | Try the civilian's Idle clip first | P2 |
| 7 | Hammering, as others see it | Others | Code | P2 |
| 8 | Pulling the cord, pouring fuel, repairing | You | Code, with the generator | P2 |
| 9 | A second shamble, a second attack, getting up | You | A Meshy clip batch, only if a playtest shows the need | P2 |
| 10 | Garden and gathering work | Others | Farmhand clips. Bone names must be checked first | P2 |

**Every first-person motion has to be made in code.** Meshy clips move whole bodies, not the two loose hands you see.

---

## 10. What to spend credits on

Prices are from the note in the protagonist folder: geometry 5, texture 10, rig check 1, rig 5. **They are estimates. Check the current price first.**

| Order | What | Why | About |
|---|---|---|---|
| 1 | **Female walker**, textured and rigged | The only clear hole | 21 credits |
| 2 | **Walker 3**, a new texture on the civilian body | A third body for less. The last retexture lost its bones and was repaired by moving the texture onto the rigged file, so plan for that | 10 credits |

**Total if both are approved: about 31 credits. Nothing else should be generated yet.**

**Do not generate:** another generator, fuel can, hero, campfire, bedroll, chest, table, workbench, knife, hatchet, spear, flashlight, bottle, medkit, tent or radio. We have good ones.

---

## 11. The order I would work in

1. **Connect what we have:** pictures for raw meat, branches, fiber and the bedroll, and new code-built ones for rounds and shells.
2. **Dress the house rooms** from section 8, measuring the speed before and after.
3. **Hands:** eating, drinking and holding the flashlight.
4. **Split the chest lid** so storage opens.
5. **Female walker**, then walker 3.
6. **Generator and fuel can**, once Chris decides they belong in the early game.

---

## 12. Questions for ChatGPT and Chris

1. **Chris:** should a simple generator come into the early game, for light in your own house, or wait for the trap maze?
2. **Chris:** are the female walker and walker 3 approved, at about 31 credits?
3. **ChatGPT:** can you write the female walker prompt to match `ud_zombie_male_02`, with the same bones, scale and mood?
4. **ChatGPT:** is there anything here marked *Reuse* that you would reject on looks?
5. **Both:** should the old revolver and target pistol become real guns, or leave the loot?

## Housekeeping, for when Chris says so

- `ud_zombie_male_01_no_bones_copy.glb` and `ud_zombie_male_01_run_and_walk_copy.glb` are exact copies of `zombie1.2.glb` and `zombie1.glb`.
- The two lodge files take about 313 MB of the 641 MB in `assets-inbox`.
- `WHAT_IS_WHAT.md` in the inbox does not list the generator, the fuel can, the three slimmed guns or `ud_male_moves_01.glb`.
