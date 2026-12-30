# Asset credits

The models are listed in the main [CREDITS.md](../../../CREDITS.md). The ground, bark and sound files are listed here. All of these are **CC0** (public domain); credit is given as thanks, not obligation.
Files were downloaded on 2026-10-08, then resized and re-encoded with `tools/resize.py` (2k at JPEG quality 82, 1k at 85; roughness as one grey channel). The planar ground diffuse maps (meadow, forest, moss, sand, mud) were also evened out with `--flatten`, which removes their large light and dark blotches so the repeat does not show from a distance; ambientCG sets were taken from their 2K-JPG zips (Color, NormalGL, Roughness).

## Ground textures (`textures/ground/`)

Each set is `<name>_{diff,nor_gl,rough}_{2k,1k}.jpg` (diffuse, OpenGL-style normal, roughness).

| Name | Used for | Source asset | URL | Licence | Date |
| --- | --- | --- | --- | --- | --- |
| `meadow` | meadow ground | ambientCG, Grass 004 (`Grass004`) | https://ambientcg.com/view?id=Grass004 | CC0 | 2026-10-08 |
| `forest` | forest floor (moss, needles, litter) | Poly Haven, Forest Leaves 02 (`forest_leaves_02`) | https://polyhaven.com/a/forest_leaves_02 | CC0 | 2026-10-08 |
| `granite` | rock and cliffs (pale lichen-flecked stone) | ambientCG, Rock 046 S (`Rock046S`) | https://ambientcg.com/view?id=Rock046S | CC0 | 2026-10-08 |
| `moss` | moss on rock tops and damp forest | ambientCG, Moss 002 (`Moss002`) | https://ambientcg.com/view?id=Moss002 | CC0 | 2026-10-08 |
| `sand` | lake beach | Poly Haven, Coast Sand 01 (`coast_sand_01`) | https://polyhaven.com/a/coast_sand_01 | CC0 | 2026-10-08 |
| `mud` | wet shore | Poly Haven, Brown Mud 02 (`brown_mud_02`) | https://polyhaven.com/a/brown_mud_02 | CC0 | 2026-10-08 |

## Bark textures (`textures/bark/`)

| Name | Used for | Source asset | URL | Licence | Date |
| --- | --- | --- | --- | --- | --- |
| `pine` | pine trunks | Poly Haven, Pine Bark (`pine_bark`) | https://polyhaven.com/a/pine_bark | CC0 | 2026-10-08 |
| `spruce` | spruce and generic trunks | Poly Haven, Bark Brown 02 (`bark_brown_02`) | https://polyhaven.com/a/bark_brown_02 | CC0 | 2026-10-08 |

Birch bark, and all leaf, needle and fern cards, are painted in code (`src/plants/cards.ts`).

## Building photos (`buildings/photos/`)

Made by `tools/assets/walls.py`: the color picture (`<name>.webp`), and relief with roughness in one file (`<name>.jpg`). Large blotches were evened out and most paintable ones turned gray, because the game paints them. Downloaded at 1k.

| Name | Used for | Source asset | URL | Licence | Date |
| --- | --- | --- | --- | --- | --- |
| `brick` | brick walls and chimneys | Poly Haven, `red_brick` | https://polyhaven.com/a/red_brick | CC0 | 2026-12-29 |
| `paintbrick` | painted brick walls | Poly Haven, `painted_worn_brick` | https://polyhaven.com/a/painted_worn_brick | CC0 | 2026-12-29 |
| `concrete` | concrete walls, foundations | Poly Haven, `concrete_wall_007` | https://polyhaven.com/a/concrete_wall_007 | CC0 | 2026-12-29 |
| `stucco` | plaster walls | Poly Haven, `white_plaster_02` | https://polyhaven.com/a/white_plaster_02 | CC0 | 2026-12-29 |
| `siding` | clapboard walls | ambientCG, `WoodSiding009` | https://ambientcg.com/view?id=WoodSiding009 | CC0 | 2026-12-29 |
| `cedar` | cedar walls | Poly Haven, `weathered_brown_planks` | https://polyhaven.com/a/weathered_brown_planks | CC0 | 2026-12-29 |
| `shakes` | shingled walls | ambientCG, `WoodSiding011` | https://ambientcg.com/view?id=WoodSiding011 | CC0 | 2026-12-29 |
| `planks` | board walls, floors, sheds | Poly Haven, `brown_planks_03` | https://polyhaven.com/a/brown_planks_03 | CC0 | 2026-12-29 |
| `boards` | painted boards, doors | Poly Haven, `distressed_painted_planks` | https://polyhaven.com/a/distressed_painted_planks | CC0 | 2026-12-29 |
| `tin` | rusty corrugated sheds | Poly Haven, `worn_corrugated_iron` | https://polyhaven.com/a/worn_corrugated_iron | CC0 | 2026-12-29 |
| `steel` | corrugated steel sides | ambientCG, `CorrugatedSteel003` | https://ambientcg.com/view?id=CorrugatedSteel003 | CC0 | 2026-12-29 |
| `block` | concrete block walls | ambientCG, `PaintedBricks003` | https://ambientcg.com/view?id=PaintedBricks003 | CC0 | 2026-12-29 |
| `stone` | stone fronts | Poly Haven, `white_sandstone_bricks` | https://polyhaven.com/a/white_sandstone_bricks | CC0 | 2026-12-29 |
| `seam` | sheet metal roofs | Poly Haven, `box_profile_metal_sheet` | https://polyhaven.com/a/box_profile_metal_sheet | CC0 | 2026-12-29 |
| `shutter` | rolling doors | Poly Haven, `rusty_metal_shutter` | https://polyhaven.com/a/rusty_metal_shutter | CC0 | 2026-12-29 |
| `shingles` | asphalt shingle roofs | ambientCG, `RoofingTiles003` | https://ambientcg.com/view?id=RoofingTiles003 | CC0 | 2026-12-29 |
| `shingle` | wood shake roofs | Poly Haven, `roof_slates_02` | https://polyhaven.com/a/roof_slates_02 | CC0 | 2026-12-29 |
| `bitumen` | flat roofs | Poly Haven, `bitumen` | https://polyhaven.com/a/bitumen | CC0 | 2026-12-29 |
| `paint` | painted trim, frames and doors | ambientCG, `PaintedWood009C` | https://ambientcg.com/view?id=PaintedWood009C | CC0 | 2026-12-29 |
| `wood` | bare wood, furniture made in code | ambientCG, `Wood049` | https://ambientcg.com/view?id=Wood049 | CC0 | 2026-12-29 |
| `plywood` | plywood over windows | Poly Haven, `plywood` | https://polyhaven.com/a/plywood | CC0 | 2026-12-29 |
| `plain` | inside plaster | ambientCG, `PaintedPlaster017` | https://ambientcg.com/view?id=PaintedPlaster017 | CC0 | 2026-12-29 |
| `panel` | wood paneling, stained doors | Poly Haven, `japanese_cedar_planks` | https://polyhaven.com/a/japanese_cedar_planks | CC0 | 2026-12-29 |
| `floor` | wood floors | Poly Haven, `wood_floor_worn` | https://polyhaven.com/a/wood_floor_worn | CC0 | 2026-12-29 |
| `checker` | checkered tile floors | Poly Haven, `floor_tiles_06` | https://polyhaven.com/a/floor_tiles_06 | CC0 | 2026-12-29 |
| `tile` | wall tiles, shop fronts | ambientCG, `Tiles038` | https://ambientcg.com/view?id=Tiles038 | CC0 | 2026-12-29 |
| `lino` | old linoleum | Poly Haven, `old_linoleum_flooring_01` | https://polyhaven.com/a/old_linoleum_flooring_01 | CC0 | 2026-12-29 |
| `carpet` | carpet | ambientCG, `Carpet016` | https://ambientcg.com/view?id=Carpet016 | CC0 | 2026-12-29 |
| `ceiling` | office ceilings | ambientCG, `OfficeCeiling001` | https://ambientcg.com/view?id=OfficeCeiling001 | CC0 | 2026-12-29 |
| `cloth` | awnings and cloth | Poly Haven, `rough_linen` | https://polyhaven.com/a/rough_linen | CC0 | 2026-12-29 |
| `leather` | leather seats | Poly Haven, `leather_white` | https://polyhaven.com/a/leather_white | CC0 | 2026-12-29 |

`weather.jpg` (dirt, streaks and moss) is made by the same script from noise. `signs1` to `signs4`, `boards_`, `papers` and `paper1` to `paper3` are painted by `tools/assets/signs.py`: every shop, name and poster on them is made up. The letters were drawn with these fonts from Google Fonts. The font files themselves are not in the game or in this repository.

- SIL Open Font License 1.1: Alfa Slab One, Oleo Script, Rye, Limelight, Stint Ultra Expanded, Sancreek, Graduate, Lobster Two, Vast Shadow, Bowlby One SC, Changa One, Anton, Carter One, Ranchers, Abril Fatface, Fugaz One, Chango, Bebas Neue, Caveat Brush, Kalam
- Apache License 2.0: Permanent Marker, Special Elite

## Things in rooms and streets (`props/things.bin`, `buildings/photos/props1` to `props23`)

Made by `tools/assets/props.py`: every thing thinned out and set to its true size, all shapes in one file, all pictures on 23 shared sheets (color `.webp`, relief with roughness `.jpg`). 61 models from Poly Haven, all CC0, fetched 2026-12-29 at 1k, each on its own page at `https://polyhaven.com/a/<name>`:

`BarberShopChair_01`, `barrel_stove`, `bleach_bottle`, `book_encyclopedia_set_01`, `can_rusted`, `CashRegister_01`, `ceiling_fan`, `compost_bags`, `dining_chair_02`, `drill_press_01`, `exterior_aircon_unit`, `fancy_picture_frame_01`, `fire_hydrant`, `GreenChair_01`, `hand_truck`, `hanging_industrial_lamp`, `long_life_food`, `mantel_clock_01`, `medical_box`, `metal_office_desk`, `metal_stool_01`, `metal_tool_chest`, `metal_trash_can`, `modern_arm_chair_01`, `modern_ceiling_lamp_01`, `mounted_fluorescent_lights`, `ornate_mirror_01`, `outdoor_table_chair_set_01`, `painted_wooden_bench`, `painted_wooden_cabinet`, `painted_wooden_chair_01`, `planter_box_01`, `planter_box_03`, `plastic_broom`, `plastic_crate_02`, `pot_enamel_01`, `propane_tank`, `Rockingchair_01`, `round_wooden_table_01`, `SchoolChair_01`, `SchoolDesk_01`, `small_wooden_table_01`, `spray_paint_bottles`, `standing_chalkboard_01`, `steel_frame_shelves_01`, `steel_frame_shelves_03`, `street_lamp_01`, `television_02`, `tool_cart`, `trashbag`, `utility_box_01`, `vintage_cabinet_01`, `vintage_microwave`, `vintage_oil_lamp`, `wheelchair_01`, `wicker_basket_01`, `wine_bottles_01`, `wooden_bookshelf_worn`, `wooden_crate_01`, `WoodenTable_01`, `worn_metal_rack`

The potted plant, lounge chair, cardboard box, drums, desk lamp, boombox, wall clock, dartboard, toolbox and vice on the same sheets are the models in `props/` that the game already had (see the main `CREDITS.md`).

The tires, the wheel and the rim are ours, made by `tools/assets/made.py`. Two photos went into them:

| Name | Used for | Source asset | URL | Licence | Date |
| --- | --- | --- | --- | --- | --- |
| `tires`, `tire`, `tire_up`, `wheel` | the dirt on the rubber | Poly Haven, `old_tyre` | https://polyhaven.com/a/old_tyre | CC0 | 2026-12-29 |
| `wheel`, `rim` | the rusty steel | Poly Haven, `rusted_wheel_rim_01` by John Hutcheson | https://polyhaven.com/a/rusted_wheel_rim_01 | CC0 | 2026-12-29 |

The letters on the rubber are made up (a tire size and general words, no brand), drawn with Anton and Bebas Neue (SIL Open Font License 1.1, listed above; the font files are not in the game or in this repository).

## Ambient sound (`audio/`)

Every recording is by Joseph Sardin on BigSoundBank (La Sonothèque), released under **CC0 1.0** ("CC0 (public domain): Free and
royalty-free" on each sound's page; licence: https://bigsoundbank.com/licenses.html). Each was taken from the site's MP3 (320 kbps),
then cut to a seamless loop (the last 3–4 s crossfaded over the start), mixed to mono, high-passed at 40 Hz, levelled to about
-20 dBFS RMS (peaks kept under -1 dBFS) and encoded as OGG Vorbis (quality 3, 44.1 kHz). Any file missing at runtime is
synthesised instead (`src/audio/soundscape.ts`).

| File | Used for | Source sound (seconds used) | URL | Author | Licence | Date |
| --- | --- | --- | --- | --- | --- | --- |
| `wind.ogg` | wind | Wind, #0595 (22–70 s) | https://bigsoundbank.com/wind-s0595.html | Joseph Sardin | CC0 | 2026-10-09 |
| `birds.ogg` | daytime birdsong | Forest #4, #2749 (101–150 s) | https://bigsoundbank.com/forest-4-s2749.html | Joseph Sardin | CC0 | 2026-10-09 |
| `night.ogg` | night crickets | Campaign at Night #4, #1880 (101–149 s) | https://bigsoundbank.com/campaign-at-night-4-s1880.html | Joseph Sardin | CC0 | 2026-10-09 |
| `owl.ogg` | the owl's call at night | Tawny Owl #1, #1763 (0–7.5 s) | https://bigsoundbank.com/tawny-owl-1-s1763.html | Joseph Sardin | CC0 | 2026-10-09 |
| `lake.ogg` | water lapping at the lake | Pontoon, marina, #1444 (28–63 s; also low-passed at 7 kHz) | https://bigsoundbank.com/pontoon-marina-s1444.html | Joseph Sardin | CC0 | 2026-10-09 |
| `river.ogg` | the river | Small Stream #4, #1354 (55–103 s) | https://bigsoundbank.com/small-stream-4-s1354.html | Joseph Sardin | CC0 | 2026-10-09 |
| `forest.ogg` | leaves rustling in the forest | Wind in the Trees, #0904 (62–110 s) | https://bigsoundbank.com/forest-wind-in-the-trees-s0904.html | Joseph Sardin | CC0 | 2026-10-09 |
