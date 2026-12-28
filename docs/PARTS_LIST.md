# The Parts List

*Part 7 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

**Prior Forge research, recorded Dec 28, 2026:** the listed repos, licenses and files were reportedly opened. **Nothing here was run.** ChatGPT reviewed the planning document, not those repositories or licenses. Every source and individual asset must be independently verified at the referenced commit before copying it, and the public-repo asset audit begins in task 0.1.

Being listed is not permission to install. Take a part only when a task asks for it.

## 1. Chris's own games

Look here first. All at `github.com/Chrisocal21/`.

| ID | Part | Where | For | Phase |
|---|---|---|---|---|
| C1 | **The base game** | `leastconcern`, the `game` folder | Walking, snap building, damage and repair, crafting, benches, chests, day and night, saving, F9 | 0 |
| C2 | **The route brain** | `zombiesiege`: `src/game/navigation.ts` | Half-meter grid, three routes, no corner cutting | 0 |
| C3 | **Hands** | `zombiesiege`: `public/models/left-hand.glb`, `right-hand.glb`, `src/render/hand.ts`, `handRig.ts`, `handSockets.ts` | Hands with fingers that grip. The model is MIT from Amazon, so ship `hands-LICENSE.md`. | 1 |
| C4 | Weapon and hit rules | `zombiesiege`: `src/game/weapons.ts`, `hitscan.ts`, `melee.ts` | Shooting, ammo, swings that do not go through walls | 1 |
| C5 | Melee weapons | `zombiesiege`: `src/render/meleeWeapons.ts` | Machete and spiked bat, built in code | 1 |
| C6 | Waves | `zombiesiege`: `src/game/waves.ts`, `src/config.ts` | Spawning, how many at once, who comes when | 1 |
| C7 | What they see and hear | `leastconcern`: `game/src/enemies/senses.ts` | Stragglers. It began as Popelyshche's idea, so credit both. | 6 |
| C8 | **The land** | `open-most-days`: `game/src/land`, `game/src/world/plan.ts` | The valley, sky, weather, plants, color grade | 5 |
| C9 | **Aged farm and town buildings** | `open-most-days`: `game/public/assets/buildings/farm.glb` and `textures` | Farmhouse, barn, silo, machine shed, coop, diner, fire station, supermarket, five houses. Already worn. No insides. | 5 |
| C10 | Sprinkler | `open-most-days`: `game/src/farm/sprinklerView.ts` | The sprinkler trap | 4 |
| C11 | Harvester and grain truck | `open-most-days`: `game/public/assets/machines/` | Corn header trap, and wrecks | 7 |
| C12 | **The breaker** | `projectbaja`: `viewer/bug_viewer/src/game/powerRules.js` | Too much draw trips the panel. Has tests. | 4 |
| C13 | Garage junk | `projectbaja`: `viewer/bug_viewer/public/models/`, the `JUNK_` and `MAT_` files | Drums, fuel can, crate, engine block, planks, scrap. Built by our own script, `tools/build_small_models.py`. Cut the triangles. | 3 |
| C14 | Loot rolls | `salvageroad`: `src/rules/loot.ts`, `src/data/containers.ts` | What is in a drawer, a car, a shelf | 5 |
| C15 | Rust recipe | `salvageroad`: `src/render/rust.ts` | Numbers only. The code is for the older renderer. | 3 |
| C16 | **Fast building** | `peace`: `src/main.js`, `src/catalog.js` | Row building, nudge, copy and stamp, undo. Railings, barn doors, stairs. | 3 |
| C17 | The El Cajon | `salvageroad`: `src/render/elCajon.ts`, `src/rules/driving.ts` | Chris's own truck. Open Most Days already has it driving, so look there first. | 8 |
| C18 | The radio | `supplyline`: `src/audio/radio.ts` | The radio in the house. Music is made live by code; verify the source license and original musical material before reuse. | 6 |
| C19 | Room codes | `zombiesiege`: `src/net`, `src/client/coop.ts`, `server` | Later | Later |

### Models Chris already made

In `leastconcern`, `game/public/assets/models/`. Recorded as made with Meshy; no new Meshy credits are approved. Open Most Days records these assets as CC BY 4.0. Verify the actual terms and source for each asset before copying it; do not infer redistribution rights or relicense it from a previous credits entry. Use the verified attribution in the new credits file.

`pieces/`: workbench, electronics bench, chest, bedroll, radio, campfire. `props/`: scrap metal, copper wire, circuit board, batteries, medkit, supply case, logs, rope, cloth. `tools/`: axes, knives, pickaxes.

### Leave these behind

| What | Why |
|---|---|
| **Zombie Siege's zombies, houses, city, cargo props, ambulance, police car, trees, AK and pump shotgun** | Its own list says "unconfirmed". Many were bought from a store. They cannot go in a public repo. |
| Zombie Siege's Glock with arms | Store license. Not for a public repo. |
| Shipping container in Zombie Siege and Salvage Road | Source unknown |
| Project Baja's ground textures | Mostly from Unity store packs |
| Least Concern's `assets-library` folder | Too big, and mixed |

## 2. Free games from other people

| ID | Part | Where | For | Phase |
|---|---|---|---|---|
| Z1 | **Realistic zombies** | Drowned Shift: `public/zombies/bodies.glb`, `clips.bin`, `clips.json`, `rig.json` | Six bodies at three levels of detail, and 28 moves: limps, runs, falls, crawls, swings. Needs a converter, see Part 6. | 2 |
| Z2 | **Guns with weight** | Drowned Shift: `public/weapons/`, `src/player/spring.ts` | Pump, lever rifle, pistol, machete. **Most need credit.** See its `ASSETS.md`. | 1 |
| Z3 | Hits on the real body | Drowned Shift: `src/zombies/hits.ts` | Head, arm and leg hits | 2 |
| Z4 | Gun sounds | Drowned Shift: `public/sound/guns.bin` | CC0 recordings | 1 |
| D1 | **The night siege** | Dead Tide: `src/siege.js`, `SIEGE_BALANCE` and `SIEGE_MIX` in `src/items.js` | Warning, landing spots, how hordes grow, who joins when | 1, 6 |
| D2 | Traps and turrets | Dead Tide: `src/building.js`, `src/projectiles.js` | Gates and walls that snap, wall upgrades, how turrets pick and shoot | 1 |
| R1 | **The open door rule** | Popelyshche: `js/world.js` | Two maps, open first, break second | 0 |
| R2 | Bigger pathfinding | navcat: `examples/src/example-fps-dynamic-navmesh.ts` | Backup, for more than one floor | Later |
| R3 | Crowds on one map | flowfield-playground: `src/field.ts`, `src/crowd.ts` | Smooth steering and not stacking up. 370 lines, no drawing code. | 0 |
| P1 | **Cables** | Yose Guardian: `client/src/systems/power.js` | What is connected to what. No drawing code. | 4 |
| T1 | Turret orders | threejs-tower-defense: `src/systems/CombatSystem.ts`, `TowerManager.ts` | First, nearest, strongest, weakest | 1 |
| F1 | Reload and ammo | Dead Signal: `src/weapons/WeaponState.ts` | Clean reload rules | 1 |
| X1 | The crowd | Three.js r186: `examples/webgpu_skinning_instancing_individual.html` | Drawing the horde | 0 |

## 3. Where they come from

| Name | Repo | Commit | License |
|---|---|---|---|
| Least Concern | github.com/Chrisocal21/leastconcern | `f1d23b3` | Ours, on top of Island Survival (MIT) |
| Zombie Siege | github.com/Chrisocal21/zombiesiege | `49e0ecf` | Code ours. Hands MIT, Amazon. Most models off limits. |
| Open Most Days | github.com/Chrisocal21/open-most-days | `b05f0e9` | Ours, plus the credits in its `CREDITS.md` |
| Salvage Road | github.com/Chrisocal21/salvageroad | `18193a4` | Ours |
| Project Baja | github.com/Chrisocal21/projectbaja | `2b138dd` | Ours, with the exceptions above |
| Peace | github.com/Chrisocal21/peace | `ec149ae` | Ours |
| Supplyline | github.com/Chrisocal21/supplyline | `df65272` | Ours |
| Drowned Shift | https://github.com/marginsystems/drowned-shift | `b43f7c4` | Code MIT. Every asset is listed in `ASSETS.md`, some CC BY 4.0. |
| Dead Tide | https://github.com/alexgoga213/Dead-Tide | `74a7a6a` | Code MIT. We do not need its models. |
| Popelyshche | https://github.com/maksimsonik07-max/popelyshche | `53cb243` | MIT |
| Yose Guardian | https://github.com/parkjg0284-cloud/yose-guardian | `d84a87a` | MIT |
| navcat | https://github.com/isaac-mason/navcat | `94ec6fb` | MIT |
| flowfield-playground | https://github.com/Lazarus74834/flowfield-playground | `afff64e` | MIT |
| threejs-tower-defense | https://github.com/djpav/threejs-tower-defense | `dcb33e1` | MIT |
| Dead Signal | https://github.com/bridge-mind/claude-opus-5.5-zombies-game | `9805c3e` | MIT |
| Three.js | https://github.com/mrdoob/three.js, tag r186 | | MIT |

## 4. Do not use

| Repo | Why |
|---|---|
| Anything claiming to be The Front's code | Not public. A leak or a fake. |
| chj8839/zombie-base-defense, radderic/Threejs-Tower-Game, noahmbrown2-pixel/apocalypse-shooter-game | No license listed |
| Phi1ow/kino-der-toten, lotsacookie/codz | Built on someone else's game |

## 5. What we build ourselves

- The doormat and its line
- Patience, and the Contractor
- Every trap model. The rules can be borrowed. The farm junk look is ours.
- The generator and the panel
- Insides for the buildings
- The neighbors' clothes

## 6. License rules

| License | Use it? |
|---|---|
| CC0 | Yes. We credit anyway. |
| MIT, BSD | Yes. Keep the license text and the name. |
| Apache 2.0 | Yes. Same, and note which files we changed. |
| CC BY | Yes, with credit in the game |
| Meshy models Chris made | Only after verifying the asset's applicable creation and redistribution terms; use the verified attribution |
| Non-commercial | Ask Chris first. Mark it FREE ONLY. |
| GPL, AGPL | No |
| Store licenses such as Fab or CGTrader | No. This repo is public. |
| No license, or nobody knows | No |

Plain-language guide, not legal advice.
