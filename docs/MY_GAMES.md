# My Games: What Chris Has Already Built

*Goes with [PARTS_LIST.md](PARTS_LIST.md), which has the license rules and the commits. The map of all parts is in [MASTER.md](../MASTER.md).*

Chris, Dec 28, 2026: use most of it, and combine everything his games have learned into this one. **Look here before building anything new.**

Claude read these files on Dec 28, 2026. None of the parts under "Ready to bring over" has been run in this game. Being listed is not a go-ahead: each part waits for its task.

## Already in this game

| From | What |
|---|---|
| Open Most Days | Land, sky, plants, animals, garden and food models |
| Least Concern | Walking, jumping and crouching |
| Zombie Siege | Pistol, shotgun, hands, reloads, melee and bullet rules |
| Chris's Meshy models | Two zombies, the man, camp gear, hatchet and knives |

## Ready to bring over

| What | Best copy | Where | Notes |
|---|---|---|---|
| **The El Cajon** | Open Most Days | `game/src/farm/carModel.ts` | Built in code. **In our game now** (`game/src/car/`), without the lettering. Same Three.js version as ours, and about a tenth of the triangles of the Salvage Road original. |
| **Doors, hood, tailgate** | Open Most Days | `game/src/farm/driving.ts`, `car.ts` | You look at a part and click. Each door is separate, and so is the steering wheel. |
| Cargo in the bed | Open Most Days | `game/src/farm/cargo.ts`, `cargoView.ts` | Places in the bed, saved, nothing lost or doubled |
| **Driving physics** | Project Baja | `viewer/bug_viewer/src/rigid.js`, `suspension.js`, `drivetrain.js`, `handling.js`, `vehiclePhysics.js` | **In our game now** (`game/src/car/drive.ts`), rewritten in TypeScript for our land. Left out: rolling over, engine heat, tire pressure. The engine sound came from `audio.js`. |
| Outside view, wheelspin, dust | Project Baja | `viewer/bug_viewer/src/DriveWorld.jsx`, `wheelSpin.js`, `dust.js` | **In our game now** (`game/src/car/outside.ts`, `spin.ts`, `dust.ts`). Left there: tire tracks (`ruts.js`) |
| Picking the right controller, and shaking on rough ground | Project Baja | `viewer/bug_viewer/src/game/gamepad.js` | **In our game now** (`game/src/player/pad.ts`) |
| Rusty El Cajon, and parts that come off | Project Baja | `viewer/bug_viewer/src/cajon/` | The wrecked look. Written for an older Three.js. |
| Fuel, wear, flat tires, getting stuck | Project Baja | `wear.js`, `tirePressure.js`, `bogDown.js`, `src/rules/fuel.js` | Later |
| Energy | Least Concern | `game/src/core/actions.ts` | About 3 minutes of running, 7 to get it back |
| Compass rules | Project Baja | `src/game/compass.js` | Has tests |
| Small model of the real map | Open Most Days | `game/src/map/model.ts`, `map.ts` | The land, trees, roads and roofs in 3D |
| Fishing | Open Most Days | `game/src/farm/fishing.ts` | Parked by Chris, Dec 28, 2026 |
| Smoking and butchering | Open Most Days | `smoking.ts`, `butchering.ts` | |
| Crafting and recipes | Least Concern | `game/src/survival/crafting.ts` | |
| Snap building and damage | Least Concern | `game/src/building/` | The base for the maze |
| Fast row building | Peace | `src/main.js`, `src/catalog.js` | |
| Rain | Least Concern | `game/src/world/weather.ts` | Parked by Chris |
| Zombie routes, waves | Zombie Siege | `src/game/navigation.ts`, `waves.ts` | Phase 0 and 1 |
| Playing together, and reviving | Zombie Siege | `src/net`, `server`, `src/game/downed.ts` | H.4 |
| Power that trips a breaker | Project Baja | `src/game/powerRules.js` | Phase 4 |
| The radio | Supplyline | `src/audio/radio.ts` | Music made live by code |

## Models already copied here (Dec 28, 2026)

Pictures: [first batch, 80](art-reference/assets/ud_assets_pulled_01.jpg) and [second batch, 124](art-reference/assets/ud_assets_pulled_02.jpg). They are in `game/public/assets/`, slimmed and ready. A model costs no frame rate until something in the game loads it.

| Folder | What |
|---|---|
| `items/` | First aid kit, bandages, water bottle, flashlight, radio, batteries, rope, cloth, leather, scrap, wire, circuit board, jerry can, car battery and more |
| `tools/` | Bows, fishing rod, pickaxes, stone axe, spear, torch, shovel, wrench |
| `props/` | Tent, supply case, workbench, crates, drums, tires, toolboxes, RV, camper, van, house things |
| `buildings/` | Two cabins, a cabana, a dock |
| `people/` | Raider, farmhand, fisherman, clerk, butcher, smoker. About 10 to 18 thousand triangles each, so only a few at once. |
| `animals/` | Wolf, chicken |

Second batch:

| Folder | What | Triangles |
|---|---|---|
| `vehicles/` | Pickups, sedan, van, trucks, trailers, farm cart, seeder, harvester, boat | 500 to 7,000 each: ready |
| `vehicles/` | Three rusty or lifted pickups and two tow trucks, with wheels of their own | **42,000 to 60,000 each: cut down before use** |
| `vehicles/` | Tractor | 24,000: cut down before use |
| `people/` | Mechanic, road worker, shopkeeper, hiker, woman, two men. They stand, walk and talk. | 18,000 each |
| `buildings/` | Eight plain storefronts and houses, tower, garages, bleachers, restroom, shelter, pavilion | Low |
| `buildings/farm_set.glb` | Barns, silo, coop, farmhouse and town buildings in one file | **169,000 and 10 MB: split it before use** |
| `nature/` | Boulder, rock, stone, oak, pine, shrub | The pine is 21,000: too heavy for a forest |
| `props/`, `tools/`, `items/` | Shop benches and racks, road signs, fence, yard junk, engine and car parts | Low |
| `hands/`, `weapons/` | Bare arms with sleeves (no bones yet), hunting rifle | 10,000 and 6,000 |

**For ChatGPT:** these are placeholders. Keep the file name, the size in metres and the part names, so a better one drops straight in.

`tools/assets/slim.py` cuts a very heavy Meshy model down with Blender.

**Left where they are:** Zombie Siege's medical bag, crates, barrels, container, houses and cars (bought on CGTrader, or no known source); everything in Supplyline for Unity (Asset Store packs); vehicles that are plainly a real make (the Beetles, the jeep and the 4x4), sponsor-covered race trucks and buggies, and the dark pickup with a badge on its grille. Project Baja's dirt bike, old blue pickup, dumpster, truck tires, plant and tree packs (no known source). The man in overalls (a brand-like label). The pistol and the heavy rifle have lettering or maker-like marks, so they stay in `assets-inbox/`. Quaternius's nature pack is free but too cartoon-like.

## Looked at, nothing planned from them yet

Back in the Day (walk-in rec room), Castle, Nova Saga, Ourcade (`artcade`), Gridlock, Supplyline for Unity. The other folders next to this one are apps and websites, going by their names and files. Tell Claude if one of them is a game.

## Two things to watch

- **This repo is public.** Free to play is not the same as free to share: some models in the other games were bought or have no known source (Zombie Siege's cars, city and zombies; Project Baja's Nissan, trophy truck and ground textures). Those stay out. Chris's own code and Meshy models are fine.
- **The El Cajon must keep a made-up name and no badges.** No real brands.

## Clean and worn, both kept (Chris, Dec 31, 2026, 11:36 AM)

**Chris:** "I want to save old, like clean assets versus worn down assets. Because I want to make these assets be usable in different games."

1. **Nothing clean is ever overwritten.** Every thing exists the way it was in 2019. The 18 years are a layer on top of it.
2. **One number does it: `age`, from 0 (new) to 1 (eighteen years).** Rust, moss, dirt, what is bent and what is missing all follow from it, always the same for the same thing. So one fence is every fence, from new to fallen down. **Built on Dec 31, 2026:** `game/src/world/age.ts`. It says how old every building is and what it tells: kept, quiet, grown over, fallen, or left behind by people. In the copy we work on, `?age=0` shows the clean town and `?age=1` the old one.
3. **A model that is a file** (`.glb`) keeps its clean file. When a worn one is needed as a file of its own, it gets the same name with `-worn` at the end, and never takes the place of the first.
4. **Later: a small tool that writes both out as `.glb`,** clean and worn, with name, size and license, so another game can load them. Not today. First the world has to look right.
5. **Only what may go into another game goes on that shelf:** made in our own code, made by Chris, or CC0. The rest stays here. [CREDITS](../game/public/assets/CREDITS.md) says which is which.

**The same number is good for this game, too:** where you live, `age` can go down again. You scrub, mend and paint, and the house slowly turns back into the clean one.

