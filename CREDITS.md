# Credits

*Part 9 of the plan. The map of all parts is in [MASTER.md](MASTER.md).*

**Rule:** add the line in the same commit that adds the part. Save the license text in `licenses/`.

## In the game now

| Part | Made by | Source | License |
|---|---|---|---|
| Three.js, idb | three.js authors, Jake Archibald | npm | MIT, ISC |
| The land engine in `game/src/land`, from Valley Landscape (commit `e29335f`), by way of Open Most Days (commit `f514f8d`), changed by us for real land | mpsmith414 | github.com/mpsmith414/valley-landscape | MIT, `licenses/valley-landscape-LICENSE.txt` |
| Walking, from Island Survival by way of Least Concern and Open Most Days | Alexander Angelov | github.com/Chrisocal21/leastconcern | MIT, `licenses/island-survival-LICENSE.txt` |
| Ground and bark photos, outdoor sounds | Poly Haven, ambientCG, Joseph Sardin of BigSoundBank | Each file is listed in `game/public/assets/CREDITS.md` | CC0 |
| Shape of the land, rivers, aerial photo (used only to find the woods) | U.S. Geological Survey: 3DEP, 3DHP; NAIP by USDA | nationalmap.gov | Public domain |
| Roads | Traced by hand by Claude over the USGS aerial photo and land survey above (`tools/map/roads.py`) | this project | Ours, from public domain sources |
| Building outlines, simplified, with addresses removed | FEMA and Oak Ridge National Laboratory, USA Structures | gis-fema.hub.arcgis.com | CC BY 4.0. One government listing says public domain. Credited in the game. |
| Hands, `generic-hand` from WebXR Input Profiles, by way of Zombie Siege | Amazon | github.com/immersive-web/webxr-input-profiles | MIT, `licenses/hands-LICENSE.txt` |
| Worn building textures (`game/public/assets/buildings/textures`), threejs-worldgen (commit `625146f`), weathered for Open Most Days | AskAlice | github.com/AskAlice/threejs-worldgen | Apache 2.0, `licenses/threejs-worldgen-LICENSE.txt` |
| Building kit and worn material code, from Open Most Days | Probably Fine Studios | this studio | Ours |
| Roboto Condensed, the HUD's letters (`game/public/assets/fonts/roboto-condensed.woff2`, from npm `@fontsource-variable/roboto-condensed` 6.0.1, unchanged) | The Roboto Project Authors | github.com/googlefonts/roboto-classic | OFL 1.1, `licenses/roboto-condensed-OFL.txt` |
| The small model behind the round map, from Open Most Days (`game/src/map/model.ts`); energy numbers from Least Concern | Probably Fine Studios | this studio | Ours |
| `assets/items/`: medkit, bandage, bandage_cloth, water_bottle, flashlight, radio, batteries, bones, bowl, cloth, leather, fiber, rope, sticks, logs, tinder, sharp_stone, gear, arrows. `assets/tools/` except shovel and wrench. `assets/props/`: supply_case, tent, workbench_metal, toolbox. Cabins, cabana and dock in `assets/buildings/`. `assets/animals/wolf.glb`. All of `assets/people/` | Probably Fine Studios | Made by Chris with Meshy or ChatGPT for Least Concern, Open Most Days and Project Baja | Ours |
| `assets/items/`: circuit_board, copper_wire, scrap_metal, jerry_can, oil, spray_can, bulb, car_battery. `assets/tools/`: shovel, wrench. `assets/props/`: crate, drums, engine_block, floor_jack, grinder, tool_drawers, tire, fish_trap, camper_trailer, rv, van, hay_bale, concrete_barrier | Probably Fine Studios | Built by script for Least Concern and Project Baja | Ours |
| `assets/props/`: toolbox_metal, cardboard_box, hammer, bench_vice, boombox, desk_lamp, wall_clock, chair_lounge, measuring_tape, garden_gnome, potted_plant, dartboard, wet_floor_sign | Poly Haven | polyhaven.com, by way of the studio website | CC0 |
| Pistol, shotgun, gun handling, effects and generated gun sounds, from Zombie Siege | Probably Fine Studios | this studio | Ours |
| Camp gear: campfire, grate, tripod, pot, pan, bedroll, chest, table (`game/public/assets/props/*.glb`) | Probably Fine Studios | made by Chris with Meshy on a paid plan (confirmed Dec 28, 2026) | Ours, no credit needed |
| Hatchet, hunting knife, stone knife (`game/public/assets/weapons/*.glb`) | Probably Fine Studios | made by Chris with Meshy on a paid plan (confirmed Dec 28, 2026) | Ours, no credit needed |
| Corn, carrot, potato and their plants, planter box; and in `food/`: raw and cooked meat, jerky, stew, bluegill, pike, waterskin, drying rack. By way of Open Most Days and Least Concern. What is in `food/` is not used in the game yet. | Models created with Meshy (https://www.meshy.ai) by Probably Fine Studios | this studio | Ours. Open Most Days lists them as CC BY 4.0, so keep this credit |
| Deer, rabbit and boar (`game/public/assets/animals`), from Least Concern by way of Open Most Days | Models created with Meshy (https://www.meshy.ai) by Probably Fine Studios | this studio | Ours. Open Most Days lists them as CC BY 4.0, so keep this credit |
| Bear, "Realistic Animated Bear 3D Model". Changed for Open Most Days: 8 of its movements kept, one skin, blood taken off, smaller. | WildMesh 3D | sketchfab.com/3d-models/realistic-animated-bear-3d-model-bffc3c87d2d148ff8533e1cc8a11c9f1 | CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) |
| How the animals see, hear and behave (`game/src/animals`), from Least Concern and Open Most Days, on top of an idea in Popelyshche | Probably Fine Studios, maksimsonik07-max | this studio | MIT, `licenses/popelyshche-LICENSE.txt` |
| Berry seeds (`garden/seeds.glb`), from Least Concern. Not used yet. | Made by script with ChatGPT for Probably Fine Studios | this studio | Ours |
| Tomato, onion, lettuce and strawberry plants (`garden/tomato.bin`, `garden/greens.glb`), grown with WeedsJS (commit `0fb4aa2`), baked for Open Most Days. | maxliebscher | github.com/maxliebscher/WeedsJS | MIT, `licenses/weedsjs-LICENSE.txt` |
| Watering can (Watering Can Metal 01) and basket (Wicker Basket 01), slimmed for Open Most Days. The basket is not used yet. | Charles Nderitu, Kuutti Siitonen, Poly Haven | polyhaven.com/a/watering_can_metal_01, polyhaven.com/a/wicker_basket_01 | CC0 |
| Planting, picking and watering sounds (`garden/sounds/*.mp3`), from Project Flowerbed (commit `5d6e917`), renamed, not changed. | Meta Platforms, Inc. | github.com/meta-quest/ProjectFlowerbed | CC BY 4.0, `licenses/project-flowerbed-sounds-LICENSE.txt` |
| The player's body (`game/public/assets/players/man.glb`), two zombie bodies and all their moves (`game/public/assets/zombies/*.glb`) | Probably Fine Studios | made by Chris with Meshy on a paid plan (confirmed Dec 28, 2026) | Ours, no credit needed |

## Planned

Move a line up when the part goes in.

| Part | Made by | License |
|---|---|---|
| Rapier physics | Dimforge | Apache 2.0 |
| Bodies, guns and sounds from Drowned Shift | Margin Systems, and each artist named in its `ASSETS.md` | MIT, CC0 and CC BY 4.0 |
| Zombie walks and runs, 100STYLE | Ian Mason, Sebastian Starke, Taku Komura | CC BY 4.0 |
| Zombie bodies, MakeHuman | MakeHuman Community | CC0 |
| The open door rule, and seeing and hearing | maksimsonik07-max, Popelyshche | MIT |
| Horde rules | Goga Alex-Andrei, Dead Tide | MIT |
| Cable rules | Yose Guardian | MIT |
| Turret orders | Djordje Pavlovic, threejs-tower-defense | MIT |
| Crowd steering | Jacob Berry, flowfield-playground | MIT |
| Reload rules | BridgeMind, Dead Signal | MIT |
| Building photos | Poly Haven and ambientCG | CC0 |
| Benches, chest, tools and scrap | Recorded as created with Meshy by Probably Fine Studios | Recorded as CC BY 4.0 in prior credits; verify applicable terms before use |

## Approved concept art (documentation only)

| Part | Made by | Source / rights record |
|---|---|---|
| HUD V1 and 2037 world reference | Probably Fine Studios, generated with ChatGPT | Original approved concept; [provenance](licenses/PFS-CHATGPT-CONCEPT_ART_PROVENANCE.md) |
| Standard Walker and Base Male Civilian concept references | Probably Fine Studios, generated with ChatGPT | Original approved character concepts; [provenance](licenses/PFS-CHATGPT-CONCEPT_ART_PROVENANCE.md) |

The research handoff does not import or license any third-party assets. Existing runtime character model credits remain unchanged.

## Weapon prototype art reviews (documentation only)

| Part | Made by | Source / rights record |
|---|---|---|
| V1–V7 digital game-art review gallery, including original material study | PFS / ChatGPT; Quaternius base model | [Quaternius Animated Guns Pack provenance](licenses/QUATERNIUS-ANIMATED-GUNS-PROVENANCE.md); publisher declares CC0 for June 2018 pack |

No raw pack or derived editable model was introduced into runtime. The gallery is art history, not production weapon assets; hosted review images are compressed copies of private original reviews.
