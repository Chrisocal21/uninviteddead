# Credits

*Part 9 of the plan. The map of all parts is in [MASTER.md](MASTER.md).*

**Rule:** add the line in the same commit that adds the part. Save the license text in `licenses/`.

## In the game now

| Part | Made by | Source | License |
|---|---|---|---|
| The logo and tab icon (`game/public/assets/logo.webp`, `icon.png`), sent by Chris, edges cleaned here | Probably Fine Studios | this project | Ours |
| The El Cajon (`game/src/car/carModel.ts`), built in code for Salvage Road, redrawn for Open Most Days | Probably Fine Studios | github.com/Chrisocal21/open-most-days | Ours |
| Three.js, idb | three.js authors, Jake Archibald | npm | MIT, ISC |
| The land engine in `game/src/land`, from Valley Landscape (commit `e29335f`), by way of Open Most Days (commit `f514f8d`), changed by us for real land | mpsmith414 | github.com/mpsmith414/valley-landscape | MIT, `licenses/valley-landscape-LICENSE.txt` |
| Walking, from Island Survival by way of Least Concern and Open Most Days | Alexander Angelov | github.com/Chrisocal21/leastconcern | MIT, `licenses/island-survival-LICENSE.txt` |
| Ground, street and bark photos, outdoor sounds | Poly Haven, ambientCG, Joseph Sardin of BigSoundBank | Each file is listed in `game/public/assets/CREDITS.md` | CC0 |
| Rain: drops, splashes, and the rain and wind made by code (`game/src/vendor/allweather/`) | Max Liebscher and the AllWeatherJS contributors | [github.com/maxliebscher/AllWeatherJS](https://github.com/maxliebscher/AllWeatherJS), `licenses/allweatherjs-LICENSE.txt` | MIT |
| Shape of the land, rivers, aerial photo (used only to find the woods). Concrete's map files: `game/public/assets/map/` land.dat, level.dat, far.dat, water.dat, woods.dat | U.S. Geological Survey: 3DEP, 3DHP; NAIP by USDA | nationalmap.gov | Public domain |
| Roads | Traced by hand by Claude over the USGS aerial photo and land survey above (`tools/map/roads.py`) | this project | Ours, from public domain sources |
| Building outlines, simplified, with addresses removed | FEMA and Oak Ridge National Laboratory, USA Structures | gis-fema.hub.arcgis.com | CC BY 4.0. One government listing says public domain. Credited in the game. |
| Hands, `generic-hand` from WebXR Input Profiles, by way of Zombie Siege | Amazon | github.com/immersive-web/webxr-input-profiles | MIT, `licenses/hands-LICENSE.txt` |
| Leather gloves on those hands (`game/public/assets/hands/glove_*.webp`), painted by `tools/assets/glove.py` | Made by Claude for this project | this project | Ours |
| Worn building textures (`game/public/assets/buildings/textures`), threejs-worldgen (commit `625146f`), weathered for Open Most Days | AskAlice | github.com/AskAlice/threejs-worldgen | Apache 2.0, `licenses/threejs-worldgen-LICENSE.txt` |
| Building kit and worn material code, from Open Most Days | Probably Fine Studios | this studio | Ours |
| Roboto Condensed, the HUD's letters (`game/public/assets/fonts/roboto-condensed.woff2`, from npm `@fontsource-variable/roboto-condensed` 6.0.1, unchanged) | The Roboto Project Authors | github.com/googlefonts/roboto-classic | OFL 1.1, `licenses/roboto-condensed-OFL.txt` |
| IM Fell Double Pica, the title's letters (`game/public/assets/fonts/im-fell-double-pica.woff2`, from npm `@fontsource/im-fell-double-pica` 6.0.0, unchanged) | Igino Marini | iginomarini.com/fell | OFL 1.1, `licenses/im-fell-double-pica-OFL.txt` |
| The small model behind the round map, from Open Most Days (`game/src/map/model.ts`); energy numbers from Least Concern | Probably Fine Studios | this studio | Ours |
| `assets/items/`: medkit, bandage, bandage_cloth, water_bottle, flashlight, radio, batteries, bones, bowl, cloth, leather, fiber, rope, sticks, logs, tinder, sharp_stone, gear, arrows. `assets/tools/` except shovel, wrench, air_chuck, air_pump, buffer, sprayer and tire_gauge. `assets/props/`: supply_case, tent, workbench_metal, toolbox. Cabins, cabana and dock in `assets/buildings/`. `assets/animals/wolf.glb`. All of `assets/people/` | Probably Fine Studios | Made by Chris with Meshy or ChatGPT for Least Concern, Open Most Days and Project Baja | Ours |
| `assets/items/`: circuit_board, copper_wire, scrap_metal, jerry_can, oil, spray_can, bulb, car_battery. `assets/tools/`: shovel, wrench. `assets/props/`: crate, drums, engine_block, floor_jack, grinder, tool_drawers, tire, fish_trap, camper_trailer, rv, van, hay_bale, concrete_barrier | Probably Fine Studios | Built by script for Least Concern and Project Baja | Ours |
| `assets/props/`: toolbox_metal, cardboard_box, hammer, bench_vice, boombox, desk_lamp, wall_clock, chair_lounge, measuring_tape, garden_gnome, potted_plant, dartboard, wet_floor_sign | Poly Haven | polyhaven.com, by way of the studio website | CC0 |
| Second batch, from Open Most Days: `assets/vehicles/` pickups named by worker, van, sedan, trucks, trailers, cart, seeder, harvester and boat | Probably Fine Studios. Pickup cabs, wheels and the skiff hull adapted from Quaternius; sedan and van bodies and wheel hubs adapted from Kenney's Car Kit; mesh builder from threejs-worldgen by AskAlice | poly.pizza/m/qn4grQgHm8, poly.pizza/m/5UEl54KsuC, kenney.nl/assets/car-kit | Ours, CC0 (`licenses/quaternius-pickup-CC0.txt`), Apache 2.0 for the mesh builder |
| `assets/buildings/farm_set.glb`: 13 farm and town buildings, from Open Most Days. Not used yet. Changed there: interiors removed, triangles cut, textures aged | AskAlice, threejs-worldgen (commit `625146f`) | github.com/AskAlice/threejs-worldgen | Apache 2.0, `licenses/threejs-worldgen-LICENSE.txt` |
| Second batch, from Project Baja, made by script: storefronts, houses, office_block, lookout_tower, garage_row, bleachers, restroom, picnic_shelter; road signs, fence, guardrail, lights, canopies, shop benches and racks, yard junk; engine and car parts; semi_truck, wreck_step_van, wreck_pickup. By file: `props/` road_arrow_board, road_chevron_sign, chain_fence, guardrail, light_pole, light_pole_tall, canopy, canopy_long, workbench_wood, welding_table, shelf_metal, steel_rack, lumber_rack, scrap_pile, tire_stack, steel_tubes, nuts_and_bolts; `items/` engine_air_filter, engine_alternator, engine_carburetor, engine_coil, engine_distributor, engine_exhaust, engine_fan_belt, engine_oil_filter, engine_spark_plugs, engine_starter, car_bull_bar, car_light_bar, car_roof_rack, wipers, tire_plug_kit; `tools/` air_chuck, air_pump, buffer, sprayer, tire_gauge | Probably Fine Studios with ChatGPT and Claude | this studio | Ours |
| Second batch, Chris's Meshy models, from Project Baja, Least Concern and Open Most Days: `vehicles/` pickup_blue_rust, pickup_blue_lifted, pickup_brown_rust, tow_truck_gold, tow_truck_white, tractor, plow; `people/` mechanic, man_gray_shirt, road_worker, shopkeeper, hiker, woman_white_shirt, man_white_shirt; chicken, flounder, garden plot and plants, benches, tarp, axe_iron, knife_iron, spear_fishing, hide, lodge_pavilion, arms_sleeves, hunting_rifle | Probably Fine Studios | this studio | Ours |
| `assets/props/`: entry_arch, flag, truss_gantry, traction_boards, compressor_old, grinder_old, grinder_station, table_saw, tube_bender, welder_cart, welder_tarped, sawhorses, picnic_table, planks, cans, newspapers, brush_pile, fridge, workbench_rustic, electronics_bench. From Project Baja (confirmed by Chris, Dec 29, 2026). All but the last two built by script; those two look like second copies of `table_rustic` and `workbench_metal` | Probably Fine Studios | this studio | Ours |
| `assets/nature/`: boulder, rock, stone, oak, pine, shrub, received for Least Concern and not used there | Probably Fine Studios with ChatGPT | this studio | Ours, going by Least Concern's notes |
| Gun handling, effects and generated gun sounds, from Zombie Siege | Probably Fine Studios | this studio | Ours |
| Pistol, sawed-off, pump shotgun and hunting rifle (`game/public/assets/weapons/pistol.glb`, `shotgun.glb`, `pump.glb`, `rifle.glb`) | this studio | own design, made in code by `tools/assets/guns.py` | Ours |
| Camp gear: campfire, grate, tripod, pot, pan, bedroll, chest, table (`game/public/assets/props/*.glb`) | Probably Fine Studios | made by Chris with Meshy on a paid plan (confirmed Dec 28, 2026) | Ours, no credit needed |
| Rain barrel (`game/public/assets/props/rain_barrel.glb`) | Probably Fine Studios | made by Chris with Meshy on a paid plan, Jan 1, 2027 | Ours, no credit needed |
| Hatchet, hunting knife, stone knife (`game/public/assets/weapons/*.glb`) | Probably Fine Studios | made by Chris with Meshy on a paid plan (confirmed Dec 28, 2026) | Ours, no credit needed |
| Fire axe (`game/public/assets/weapons/fire_axe.glb`), and the sign of the fire hall | Probably Fine Studios | our own hatchet, reshaped by `tools/assets/fire_axe.py`; the sign painted by `tools/assets/signs.py` | Ours, no credit needed |
| Corn, carrot, potato and their plants, planter box; and in `food/`: raw and cooked meat, jerky, stew, bluegill, pike, waterskin, drying rack; `garden/roots.glb` holds the carrot and potato. By way of Open Most Days and Least Concern. What is in `food/` is not used in the game yet. | Models created with Meshy (https://www.meshy.ai) by Probably Fine Studios | this studio | Ours. Open Most Days lists them as CC BY 4.0, so keep this credit |
| Deer, rabbit and boar (`game/public/assets/animals`), from Least Concern by way of Open Most Days | Models created with Meshy (https://www.meshy.ai) by Probably Fine Studios | this studio | Ours. Open Most Days lists them as CC BY 4.0, so keep this credit |
| Bear, "Realistic Animated Bear 3D Model". Changed for Open Most Days: 8 of its movements kept, one skin, blood taken off, smaller. | WildMesh 3D | sketchfab.com/3d-models/realistic-animated-bear-3d-model-bffc3c87d2d148ff8533e1cc8a11c9f1 | CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) |
| How the animals see, hear and behave (`game/src/animals`), from Least Concern and Open Most Days, on top of an idea in Popelyshche | Probably Fine Studios, maksimsonik07-max | this studio | MIT, `licenses/popelyshche-LICENSE.txt` |
| Berry seeds (`garden/seeds.glb`), from Least Concern. Not used yet. | Made by script with ChatGPT for Probably Fine Studios | this studio | Ours |
| Tomato, onion, lettuce and strawberry plants (`garden/tomato.bin`, `garden/greens.glb`), grown with WeedsJS (commit `0fb4aa2`), baked for Open Most Days. | maxliebscher | github.com/maxliebscher/WeedsJS | MIT, `licenses/weedsjs-LICENSE.txt` |
| Watering can (Watering Can Metal 01) and basket (Wicker Basket 01), slimmed for Open Most Days. The basket is not used yet. | Charles Nderitu, Kuutti Siitonen, Poly Haven | polyhaven.com/a/watering_can_metal_01, polyhaven.com/a/wicker_basket_01 | CC0 |
| Planting, picking and watering sounds (`garden/sounds/*.mp3`), from Project Flowerbed (commit `5d6e917`), renamed, not changed. | Meta Platforms, Inc. | github.com/meta-quest/ProjectFlowerbed | CC BY 4.0, `licenses/project-flowerbed-sounds-LICENSE.txt` |
| Refrigerator (`game/public/assets/furniture/fridge.glb`), with its doors, drawer and 14 anchors; pictures made smaller by `tools/assets/lighter.py` | Probably Fine Studios | made by Chris with Meshy on a paid plan, Dec 29, 2026, task `01a2c407-8f98-761b-8a77-5cc7a0c85614`; the source is kept off the repo | Ours, no credit needed |
| Sink cabinet, toilet, bathtub, generator, fuel can, rainbow trout (`game/public/assets/furniture/counter.glb`, `toilet.glb`, `tub.glb`, `props/generator.glb`, `items/fuel_can.glb`, `food/trout.glb`) | Probably Fine Studios | made by Chris with Meshy on a paid plan, Dec 28 and 29, 2026. Moving parts of the sink, toilet and tub cut in Blender | Ours, no credit needed |
| Two more zombie bodies and the catching-breath move (`zombies/walker3.glb`, `walker4.glb`, `moves.glb`) | Probably Fine Studios | made by Chris with Meshy on a paid plan; fitted to the shared bones by `tools/zombie/fit.py` | Ours, no credit needed |
| The deer leg, the ribs and the skinned rabbit (`game/public/assets/food/deer_leg.glb`, `deer_ribs.glb`, `skinned_rabbit.glb`) | Probably Fine Studios | made by Chris with Meshy on a paid plan, Jan 1, 2027; made smaller and given their grip points by `tools/assets/meat_parts.py` | Ours, no credit needed |
| The rabbit pelt (`game/public/assets/food/rabbit_pelt.glb`) | Probably Fine Studios | built in Blender from Chris's own ChatGPT picture, Jan 1, 2027; made smaller by `tools/assets/meat_parts.py` | Ours, no credit needed |
| The trader (`game/public/assets/people/trader.glb`) and ten of the shared moves (`animations/source/humanoid_52/ten_moves.glb`) | Probably Fine Studios | made by Chris with Meshy on a paid plan, Dec 29, 2026, trader task `01a2c3ee-ada2-71e3-b1a0-fb650c5f85ef`; pictures made smaller by `tools/assets/lighter.py`. Checksums of the moves are in `animations/registry.json` | Ours, no credit needed |
| The shared moves of all people (`game/public/assets/animations/humanoid.glb`) and the clips they are made from (`animations/source`) | Probably Fine Studios | made by Chris with Meshy on a paid plan; the raider's and the mechanic's six and four came with those two bodies. Task numbers are in `animations/registry.json`; baked by `tools/assets/moves.py` | Ours, no credit needed |
| Seven of the shared moves: jab, cross, chop, hack, cut, cut_back, block (`game/public/assets/animations/source/quaternius_65`) | Quaternius | [Universal Animation Library](https://quaternius.itch.io/universal-animation-library) and [Library 2](https://quaternius.itch.io/universal-animation-library-2), Standard, fetched Dec 29, 2026. Only the clips, no model. Checksums in `animations/registry.json` | CC0 1.0, `LICENSE.txt` beside them |
| Raider with its six moves (`game/public/assets/people/raider.glb`), from Least Concern | Probably Fine Studios with ChatGPT | this studio, by Least Concern's own credits | Ours |
| The two heroes (`game/public/assets/players/her.glb`, `him.glb`, and their pictures; her head from Dec 30, 2026, Meshy tasks `01a2c600-f474-774c-ab66-9d91846d6b40` and `01a2c601-bbc4-7463-819f-ce4263f23f6d`, from his own drawings of a made-up person), an earlier body (`man.glb`), two zombie bodies and all their moves (`game/public/assets/zombies/*.glb`) | Probably Fine Studios | made by Chris with Meshy on a paid plan (confirmed Dec 28, 2026) | Ours, no credit needed |
| Furniture (`game/public/assets/furniture/*.glb`, except bed and fridge), fetched Dec 29, 2026, made lighter and set to size by `tools/assets/furniture.py`; the books and boxes on the shelves are ours | Poly Haven | polyhaven.com/a/sofa_03, polyhaven.com/a/modern_arm_chair_01, polyhaven.com/a/painted_wooden_nightstand, polyhaven.com/a/vintage_wooden_drawer_01, polyhaven.com/a/electric_stove, polyhaven.com/a/painted_wooden_cabinet, polyhaven.com/a/wooden_table_02, polyhaven.com/a/painted_wooden_chair_01, polyhaven.com/a/small_wooden_table_01, polyhaven.com/a/metal_office_desk, polyhaven.com/a/wooden_stool_01, polyhaven.com/a/WoodenTable_01, polyhaven.com/a/Television_01, polyhaven.com/a/wooden_bookshelf_worn, polyhaven.com/a/steel_frame_shelves_01 | CC0 |
| `furniture/bed.glb`, made by script | Probably Fine Studios | this studio | Ours |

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
| Building photos: 31 walls, roofs, floors and cloths (`game/public/assets/buildings/photos/`) | Poly Haven and ambientCG | Each one is listed in `game/public/assets/CREDITS.md` | CC0 |
| Things in rooms and streets: 61 models packed into `game/public/assets/props/things.bin` | Poly Haven (one row for each model and author) | Listed in `game/public/assets/CREDITS.md` | CC0 |
| Labels, boxes, books and posters in the shops (`goods1`, `goods2`), painted by `tools/assets/goods.py` | Made by Claude for this project, with the same free fonts | `game/public/assets/CREDITS.md` | Ours |
| Shop signs, posters and wallpaper in the same folder, painted by `tools/assets/signs.py` | Made by Claude for this project, with letters from 22 free fonts | Fonts listed in `game/public/assets/CREDITS.md` | Ours. Fonts OFL 1.1 and Apache 2.0, font files not included |
| Main Street's shops: where each one ends, its height and its roof (`game/src/world/concrete.ts`) | U.S. Geological Survey, 3DEP laser survey, 2016 | nationalmap.gov | Public domain |
| Tires, wheel and rim (`tires`, `tire`, `tire_up`, `wheel` and `rim` in `game/public/assets/props/things.bin`), made by `tools/assets/made.py` | Made by Claude for this project, with the dirt of Poly Haven's `old_tyre` and the rust of `rusted_wheel_rim_01` (John Hutcheson) | polyhaven.com/a/old_tyre, polyhaven.com/a/rusted_wheel_rim_01 | Ours, with CC0 photos |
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

The streets, alleys, hangars and ball fields added on Jan 1, 2027 (`game/src/world/groundwork.ts`) were placed by hand after the USGS aerial photo, with street names and lines from US Census TIGER. Both public domain.

The valley map (`game/public/assets/map/region.webp`, `region.dat`, `near.webp`), made Dec 28, 2026 by `tools/map/region.py`: land from the USGS 3D Elevation Program, the river from USGS 3DHP, highways from US Census TIGER. All public domain.

The six towns compared when the place was picked (`docs/map/pnw_candidates.jpg`), made Dec 28, 2026: land from the USGS 3D Elevation Program, roads from US Census TIGER. Both public domain.

The SR 20 travel flyover (`tools/map/drive.py`, `game/public/assets/map/sr20.webp`, `game/src/travel/sr20.json`) follows U.S. Census TIGER/Line highway centerlines over USDA NAIP aerial photography, served by the Microsoft Planetary Computer with a USGS National Map fallback. Both datasets are public domain.

Rockport (`game/public/assets/map/rockport/`, `game/src/world/rockport.json`), made Dec 29, 2026 by `tools/map/fetch.py` and `bake.py`: land from the USGS 3D Elevation Program, rivers from USGS 3DHP, woods from USGS/USDA NAIP aerial photos, all public domain. Streets traced by hand from those. Building outlines from FEMA and Oak Ridge National Laboratory, USA Structures, CC BY 4.0, simplified.

The roof and bridge heights for Concrete and Rockport (`game/src/world/survey-heights.json`), and the houses at the western edge (`game/src/world/homes.ts`), were estimated by `tools/map/measure.py` and `tools/map/homes.py` from the public-domain Western Washington 2016 USGS 3DEP point clouds, distributed by [NOAA Digital Coast](https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/laz/geoid18/6331/index.html).

## Photos of the real places (documentation only)

Used on [Real Places](docs/REAL_PLACES.md), next to pictures from the game. They are in `docs/pictures/places/` and never go into the game. Each keeps its own license.

| File | Made by | Source | License |
|---|---|---|---|
| `old-bridge-real.jpg` | Steven Pavlov, Nadine Pavlov | [Henry Thompson Bridge in Concrete, WA.jpg](https://commons.wikimedia.org/wiki/File:Henry_Thompson_Bridge_in_Concrete,_WA.jpg), Wikimedia Commons, Oct 10, 2009 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0). Made smaller |
| `main-street-real.jpg` | Joe Mabel | [Concrete, WA - Concrete Theatre and other nearby buildings, looking east 01.jpg](https://commons.wikimedia.org/wiki/File:Concrete,_WA_-_Concrete_Theatre_and_other_nearby_buildings,_looking_east_01.jpg), Wikimedia Commons, May 3, 2015 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0). Made smaller |
| `theatre-real.jpg` | Joe Mabel | [Concrete, WA - Concrete Theatre 01.jpg](https://commons.wikimedia.org/wiki/File:Concrete,_WA_-_Concrete_Theatre_01.jpg), Wikimedia Commons, May 3, 2015 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0). Made smaller |
| `the-river-real.jpg` | Joe Mabel | [Baker River Bridge 17 - view downstream.jpg](https://commons.wikimedia.org/wiki/File:Baker_River_Bridge_17_-_view_downstream.jpg), Wikimedia Commons, Aug 29, 2020 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0). Made smaller |
| `big-river-real.jpg` | Joe Mabel | [Looking up Skagit River from Washington SR 530.jpg](https://commons.wikimedia.org/wiki/File:Looking_up_Skagit_River_from_Washington_SR_530.jpg), Wikimedia Commons, May 3, 2015 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0). Made smaller |
| `rockport-bridge-real.jpg` | Joe Mabel | [Approaching Washington State Route 530 Skagit River Bridge from upstream 01.jpg](https://commons.wikimedia.org/wiki/File:Approaching_Washington_State_Route_530_Skagit_River_Bridge_from_upstream_01.jpg), Wikimedia Commons, Jan 7, 2025 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0). Made smaller |
| `rockport-highway-real.jpg` | Joe Mabel | [Washington SR 530 meets SR 20.jpg](https://commons.wikimedia.org/wiki/File:Washington_SR_530_meets_SR_20.jpg), Wikimedia Commons, May 3, 2015 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0). Made smaller |
| `old-forest-real.jpg` | Mary-Lynn from Taos, NM, United States | [Green (2745211060).jpg](https://commons.wikimedia.org/wiki/File:Green_%282745211060%29.jpg), Wikimedia Commons, Aug 7, 2008 | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0). Made smaller |
