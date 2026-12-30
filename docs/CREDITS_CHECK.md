# Credits Check

*Written Dec 29, 2026 by Claude (Duet job 2), on the branch `claude/credits-check`, made from `cooking`. Nothing was deleted, moved or changed. Only this file is new.*

*Update, same day: Chris confirmed the 20 files in section 1 came from Project Baja. `CREDITS.md` now has a line for them and names every file in section 2. Section 3 is still open.*

## The short answer

**20 files in `game/public/assets/` have no line in `CREDITS.md` at all.** All 20 came in with the second batch of 124 models from Chris's games (commit `ec18a10`, Dec 28). Their own file data says they were built by script, like Project Baja's other props, so they are most likely ours. Nobody has written that down yet.

| What | Files |
|---|---|
| Checked | 353 (every file in `game/public/assets/` except the two `CREDITS.md` notes) |
| Named, or plainly covered by a line, with a source and a license | 288 |
| Covered only by a word like "yard junk" or "car parts", not by name | 45 (section 2) |
| **No line at all** | **20 (section 1)** |

Next to the gaps, section 3 lists credit lines that exist but are thin: a missing license file, a vague source, or words that do not match the file.

## How this was checked

- Every file was matched by name or by folder against `CREDITS.md`, `game/public/assets/CREDITS.md` and `game/public/assets/buildings/CREDITS.md`.
- For each `.glb`, the tool that wrote it and any author or license note inside it were read. Example: the vehicles carry a note naming Quaternius and Kenney; the bear carries WildMesh 3D and CC BY 4.0.
- The commit that added each file was looked up.
- **Not checked:** the original files in Chris's other games, and the source web pages. A file built "by script" could still be a copy of something else. Only Chris can say for sure.

## 1. No line in CREDITS.md

All added in `ec18a10`. "Built by script" means the file has named parts (Frame, Feet, Motor and so on), no pictures, and was written by trimesh or Blender, the same as Project Baja's credited script props.

| File | What the file shows | Most likely from |
|---|---|---|
| `props/entry_arch.glb` | Base, beam, pillar. Built by script | Project Baja |
| `props/flag.glb` | Flag and pole. Built by script | Project Baja |
| `props/truss_gantry.glb` | Has a banner part. Built by script | Project Baja. Check the banner has no lettering |
| `props/traction_boards.glb` | Rails, ribs, cleats. Built by script | Project Baja |
| `props/compressor_old.glb` | Tank, feet, motor plate. Built by script | Project Baja |
| `props/grinder_old.glb` | Base, motor, spindle. Built by script | Project Baja |
| `props/grinder_station.glb` | Frame, feet, stretchers. Built by script | Project Baja |
| `props/table_saw.glb` | Frame, feet, stretchers. Built by script | Project Baja |
| `props/tube_bender.glb` | Base, pedestal, die plate. Built by script | Project Baja |
| `props/welder_cart.glb` | Frame, feet, stretchers. Built by script | Project Baja |
| `props/welder_tarped.glb` | Case, wheels, panel. Built by script | Project Baja |
| `props/sawhorses.glb` | Beams, legs, ties. Built by script | Project Baja |
| `props/picnic_table.glb` | Metal and wood. Built by script | Project Baja |
| `props/planks.glb` | Three planks. Built by script | Project Baja or this game |
| `props/cans.glb` | Tins, rims, paper bands. Built by script | Project Baja |
| `props/newspapers.glb` | Bundles. Built by script | Project Baja |
| `props/brush_pile.glb` | Branches and twigs. Built by script | Project Baja |
| `props/fridge.glb` | Cabinet, doors, pulls. Built by script. Not the same file as `furniture/fridge.glb`, which is credited | Project Baja |
| `props/workbench_rustic.glb` | One mesh with a picture, like a Meshy model. The early game audit thinks it is a second copy of `table_rustic` | Chris's Meshy models |
| `props/electronics_bench.glb` | One mesh with a picture, like a Meshy model. The audit thinks it is a second copy of `workbench_metal` | Chris's Meshy models |

**To close this:** Chris says where each came from. Then one line in `CREDITS.md` covers them, for example "`assets/props/`: entry_arch, flag, ... built by script for Project Baja. Probably Fine Studios. Ours."

## 2. Covered only by a group word

These fit a line in `CREDITS.md`, but the line names a kind of thing, not the file. They are probably fine. Adding the file names would let anyone check them.

| Files | The line that covers them |
|---|---|
| `props/road_arrow_board`, `road_chevron_sign`, `chain_fence`, `guardrail`, `light_pole`, `light_pole_tall`, `canopy`, `canopy_long` | Project Baja script batch: "road signs, fence, guardrail, lights, canopies" |
| `props/workbench_wood`, `welding_table`, `shelf_metal`, `steel_rack`, `lumber_rack` | Same batch: "shop benches and racks" |
| `props/scrap_pile`, `tire_stack`, `steel_tubes`, `nuts_and_bolts` | Same batch: "yard junk" |
| `items/engine_` (10 files), `car_bull_bar`, `car_light_bar`, `car_roof_rack`, `wipers`, `tire_plug_kit` | Same batch: "engine and car parts" |
| `tools/air_chuck`, `air_pump`, `buffer`, `sprayer`, `tire_gauge` | "`assets/tools/` except shovel and wrench", made with Meshy or ChatGPT. That line was written before these five came in. Their file data says built by script, like the Project Baja batch. The license, ours, is the same either way, but the line says the wrong way they were made |
| `garden/roots.glb` | Holds the carrot and potato. Most likely made from the credited Meshy carrot and potato, but the file is not named |
| `map/far.dat`, `land.dat`, `level.dat`, `water.dat`, `woods.dat` | "Shape of the land, rivers, aerial photo", USGS, public domain. Made by `tools/map/bake.py`. Rockport's copies are named in the credits, these are not |
| `map/region.dat`, `map/near.webp` | The valley map line names only `region.webp`. `tools/map/region.py` makes all three from the same public domain sources |

## 3. Credited, but the paperwork is thin

| Part | What is thin |
|---|---|
| Bear (`animals/bear.glb`), CC BY 4.0 | Source and license are named. The license text is not in `licenses/`, which Part 3 asks for |
| Vehicles from Open Most Days | The files say `farm-cart`, `seeder` and `harvester` use Kenney's Car Kit tractor, and `delivery-truck` its delivery truck. The line names only Kenney's sedan and van. No Kenney license file in `licenses/` |
| Poly Haven props (`props/` toolbox_metal, cardboard_box, hammer, bench_vice, boombox, desk_lamp, wall_clock, chair_lounge, measuring_tape, garden_gnome, potted_plant, dartboard, wet_floor_sign) | Source is "polyhaven.com, by way of the studio website", with no page for each. The furniture line shows the better way: one link each. The names inside the files (for example `cross_pein_hammer`, `metal_toolbox`, `WetFloorSign_01`) point to the pages. Not checked: this session could not reach Poly Haven |
| CC0 sources: Poly Haven, ambientCG, BigSoundBank, Kenney | No license text in `licenses/`. CC0 does not ask for it, but Part 3 says to save it |
| Meshy models | Some lines say "paid plan, confirmed Dec 28". Others (the first batch of items, tools and people; the second batch of Meshy vehicles, people and props; the animals and food from Open Most Days) do not say which plan. Open Most Days lists some as CC BY 4.0, and those lines keep the Meshy credit. For the rest it is not written down |
| `nature/` | "Ours, going by Least Concern's notes". Not checked further |
| Last row of "Planned" | Says "verify applicable terms before use" for benches, chest, tools and scrap. The chest and tools are now in the game, under the paid plan line. That row can probably go |

Everything else matched: fonts, logo and icon, ground and bark textures, sounds, building textures (all 15), furniture (all 16), hands, garden, food, weapons, heroes, zombies, animals, the camp gear and the vehicles, each with a source and a license.
