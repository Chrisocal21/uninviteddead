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

## Street pictures (`textures/street/`)

Made by `tools/assets/streets.py` from the photos below: `<name>.jpg` (red how light, green and blue the relief) and `<name>_m.jpg` (gray: height, or what lies loose).

| Name | Used for | Source asset | URL | Licence | Date |
| --- | --- | --- | --- | --- | --- |
| `grain` | old asphalt, close up | ambientCG, Asphalt 031 (`Asphalt031`) | https://ambientcg.com/view?id=Asphalt031 | CC0 | 2026-12-29 |
| `crackle` | alligator cracks and broken road edges | ambientCG, Asphalt 021 (`Asphalt021`) | https://ambientcg.com/view?id=Asphalt021 | CC0 | 2026-12-29 |
| `pebbles` | shoulders and gravel roads | Poly Haven, Gravel (`gravel`), Dimitrios Savva | https://polyhaven.com/a/gravel | CC0 | 2026-12-29 |
| `wear` | patches, cracks and holes along a street (drawn in code, with worn lanes from the photo) | ambientCG, Road 015 C (`Road015C`) | https://ambientcg.com/view?id=Road015C | CC0 | 2026-12-29 |

## Bark textures (`textures/bark/`)

| Name | Used for | Source asset | URL | Licence | Date |
| --- | --- | --- | --- | --- | --- |
| `pine` | pine trunks | Poly Haven, Pine Bark (`pine_bark`) | https://polyhaven.com/a/pine_bark | CC0 | 2026-10-08 |
| `spruce` | spruce and generic trunks | Poly Haven, Bark Brown 02 (`bark_brown_02`) | https://polyhaven.com/a/bark_brown_02 | CC0 | 2026-10-08 |

Birch bark, and all leaf, needle and fern cards, are painted in code (`src/plants/cards.ts`).

## Tires (`props/things.bin`, on the same sheets as the other things)

The stack, the single tires, the wheel and the rim are ours, made by `tools/assets/made.py`. Two photos went into them:

| Name | Used for | Source asset | URL | Licence | Date |
| --- | --- | --- | --- | --- | --- |
| `tires`, `tire`, `tire_up`, `wheel` | the dirt on the rubber | Poly Haven, `old_tyre` | https://polyhaven.com/a/old_tyre | CC0 | 2026-12-29 |
| `wheel`, `rim` | the rusty steel | Poly Haven, `rusted_wheel_rim_01` by John Hutcheson | https://polyhaven.com/a/rusted_wheel_rim_01 | CC0 | 2026-12-29 |

The letters on the rubber are made up (a tire size and general words, no brand), drawn with Anton and Bebas Neue (SIL Open Font License 1.1, listed below; the font files are not in the game or in this repository).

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

## Things in rooms and streets (`props/things.bin`, pictures `props1` to `props23` in `buildings/photos/`)

61 free models from Poly Haven (CC0, https://polyhaven.com/license), thinned out and packed into one file by `tools/assets/props.py`. 12 more were already in the game and are listed in `CREDITS.md`: `bench_vice`, `boombox`, `cardboard_box`, `chair_lounge`, `dartboard`, `desk_lamp`, `drum_blue`, `drum_green`, `potted_plant`, `tire_stack`, `toolbox_metal`, `wall_clock`.
The labels, boxes, book backs and posters on `goods1` and `goods2` are painted by `tools/assets/goods.py`, with the same fonts as the signs: every name on them is made up.

| Thing | Model | URL | Author | Licence | Date |
| --- | --- | --- | --- | --- | --- |
| `barber_chair` | Barber Shop Chair 01 | https://polyhaven.com/a/BarberShopChair_01 | Fernando Quinn | CC0 | 2026-12-29 |
| `barrel_stove` | Barrel Stove | https://polyhaven.com/a/barrel_stove | MP | CC0 | 2026-12-29 |
| `bleach` | Bleach Bottle | https://polyhaven.com/a/bleach_bottle | James Ray Cock | CC0 | 2026-12-29 |
| `books_row` | Book Encyclopedia Set 01 | https://polyhaven.com/a/book_encyclopedia_set_01 | John Malcolm | CC0 | 2026-12-29 |
| `can_rusty` | Can Rusted | https://polyhaven.com/a/can_rusted | Rahul Chaudhary | CC0 | 2026-12-29 |
| `register` | Cash Register 01 | https://polyhaven.com/a/CashRegister_01 | Joe Seabuhr | CC0 | 2026-12-29 |
| `fan` | Ceiling Fan | https://polyhaven.com/a/ceiling_fan | Ulan Cabanilla | CC0 | 2026-12-29 |
| `sacks`, `sack` | Compost Bags | https://polyhaven.com/a/compost_bags | James Ray Cock | CC0 | 2026-12-29 |
| `chair_dining` | Dining Chair 02 | https://polyhaven.com/a/dining_chair_02 | James Ray Cock | CC0 | 2026-12-29 |
| `drill_press` | Drill Press 01 | https://polyhaven.com/a/drill_press_01 | Viktor | CC0 | 2026-12-29 |
| `aircon` | Exterior Aircon Unit | https://polyhaven.com/a/exterior_aircon_unit | Monsta3D | CC0 | 2026-12-29 |
| `frame` | Fancy Picture Frame 01 | https://polyhaven.com/a/fancy_picture_frame_01 | Rob Tuytel, Rico Cilliers | CC0 | 2026-12-29 |
| `hydrant` | Fire Hydrant | https://polyhaven.com/a/fire_hydrant | Gonçalo Felício | CC0 | 2026-12-29 |
| `chair_green` | Green Chair 01 | https://polyhaven.com/a/GreenChair_01 | Kirill Sannikov | CC0 | 2026-12-29 |
| `hand_truck` | Hand Truck | https://polyhaven.com/a/hand_truck | Mutanzom3D | CC0 | 2026-12-29 |
| `lamp_shop` | Hanging Industrial Lamp | https://polyhaven.com/a/hanging_industrial_lamp | Kuutti Siitonen | CC0 | 2026-12-29 |
| `tin_milk`, `tin_tomatoes`, `tin_beans`, `tin_sardines` | Long Life Food | https://polyhaven.com/a/long_life_food | Mia Pecina Zorko | CC0 | 2026-12-29 |
| `mantel_clock` | Mantel Clock 01 | https://polyhaven.com/a/mantel_clock_01 | Yann Kervran, Rico Cilliers | CC0 | 2026-12-29 |
| `medical_box` | Medical Box | https://polyhaven.com/a/medical_box | Ulan Cabanilla | CC0 | 2026-12-29 |
| `desk_office` | Metal Office Desk | https://polyhaven.com/a/metal_office_desk | Ulan Cabanilla | CC0 | 2026-12-29 |
| `stool_metal` | Metal Stool 01 | https://polyhaven.com/a/metal_stool_01 | Ulan Cabanilla | CC0 | 2026-12-29 |
| `tool_chest` | Metal Tool Chest | https://polyhaven.com/a/metal_tool_chest | Yann Kervran, John Hutcheson | CC0 | 2026-12-29 |
| `trash_can` | Metal Trash Can | https://polyhaven.com/a/metal_trash_can | GurJas Studios | CC0 | 2026-12-29 |
| `armchair_modern` | Modern Arm Chair 01 | https://polyhaven.com/a/modern_arm_chair_01 | Vibrant Nordic | CC0 | 2026-12-29 |
| `lamp_globe` | Modern Ceiling Lamp 01 | https://polyhaven.com/a/modern_ceiling_lamp_01 | James Ray Cock | CC0 | 2026-12-29 |
| `tubes` | Mounted Fluorescent Lights | https://polyhaven.com/a/mounted_fluorescent_lights | Ulan Cabanilla | CC0 | 2026-12-29 |
| `mirror` | Ornate Mirror 01 | https://polyhaven.com/a/ornate_mirror_01 | James Ray Cock | CC0 | 2026-12-29 |
| `chair_garden`, `table_garden` | Outdoor Table Chair Set 01 | https://polyhaven.com/a/outdoor_table_chair_set_01 | James Ray Cock | CC0 | 2026-12-29 |
| `bench_painted` | Painted Wooden Bench | https://polyhaven.com/a/painted_wooden_bench | Kirill Sannikov | CC0 | 2026-12-29 |
| `cabinet_painted` | Painted Wooden Cabinet | https://polyhaven.com/a/painted_wooden_cabinet | Kirill Sannikov | CC0 | 2026-12-29 |
| `chair_painted` | Painted Wooden Chair 01 | https://polyhaven.com/a/painted_wooden_chair_01 | Kuutti Siitonen | CC0 | 2026-12-29 |
| `planter_low` | Planter Box 01 | https://polyhaven.com/a/planter_box_01 | James Ray Cock | CC0 | 2026-12-29 |
| `planter_tall` | Planter Box 03 | https://polyhaven.com/a/planter_box_03 | James Ray Cock | CC0 | 2026-12-29 |
| `broom` | Plastic Broom | https://polyhaven.com/a/plastic_broom | L | CC0 | 2026-12-29 |
| `crate_fold` | Plastic Crate 02 | https://polyhaven.com/a/plastic_crate_02 | Fabi_G | CC0 | 2026-12-29 |
| `pot` | Pot Enamel 01 | https://polyhaven.com/a/pot_enamel_01 | Kuutti Siitonen | CC0 | 2026-12-29 |
| `propane` | Propane Tank | https://polyhaven.com/a/propane_tank | Slinc | CC0 | 2026-12-29 |
| `rocker` | Rockingchair 01 | https://polyhaven.com/a/Rockingchair_01 | Jorge Camacho | CC0 | 2026-12-29 |
| `table_round` | Round Wooden Table 01 | https://polyhaven.com/a/round_wooden_table_01 | Ulan Cabanilla | CC0 | 2026-12-29 |
| `chair_school` | School Chair 01 | https://polyhaven.com/a/SchoolChair_01 | Ethan Place | CC0 | 2026-12-29 |
| `desk_school` | School Desk 01 | https://polyhaven.com/a/SchoolDesk_01 | Ethan Place | CC0 | 2026-12-29 |
| `table_small` | Small Wooden Table 01 | https://polyhaven.com/a/small_wooden_table_01 | Ulan Cabanilla | CC0 | 2026-12-29 |
| `spray_can` | Spray Paint Bottles | https://polyhaven.com/a/spray_paint_bottles | James Ray Cock | CC0 | 2026-12-29 |
| `chalkboard` | Standing Chalkboard 01 | https://polyhaven.com/a/standing_chalkboard_01 | ParzivalCG | CC0 | 2026-12-29 |
| `shelves_steel` | Steel Frame Shelves 01 | https://polyhaven.com/a/steel_frame_shelves_01 | James Ray Cock | CC0 | 2026-12-29 |
| `shelves_bins` | Steel Frame Shelves 03 | https://polyhaven.com/a/steel_frame_shelves_03 | Ulan Cabanilla | CC0 | 2026-12-29 |
| `lamp_post` | Street Lamp 01 | https://polyhaven.com/a/street_lamp_01 | Josh Dean | CC0 | 2026-12-29 |
| `tv_old` | Television 02 | https://polyhaven.com/a/television_02 | Benny Weimer | CC0 | 2026-12-29 |
| `tool_cart` | Tool Cart | https://polyhaven.com/a/tool_cart | Savva Zakharov | CC0 | 2026-12-29 |
| `trash_bag` | Trashbag | https://polyhaven.com/a/trashbag | Benny Weimer | CC0 | 2026-12-29 |
| `utility_box` | Utility Box 01 | https://polyhaven.com/a/utility_box_01 | James Ray Cock | CC0 | 2026-12-29 |
| `cabinet_old` | Vintage Cabinet 01 | https://polyhaven.com/a/vintage_cabinet_01 | Rico Cilliers | CC0 | 2026-12-29 |
| `microwave` | Vintage Microwave | https://polyhaven.com/a/vintage_microwave | Adam Nekola | CC0 | 2026-12-29 |
| `oil_lamp` | Vintage Oil Lamp | https://polyhaven.com/a/vintage_oil_lamp | Monsta3D | CC0 | 2026-12-29 |
| `wheelchair` | Wheelchair 01 | https://polyhaven.com/a/wheelchair_01 | Garreth Dean | CC0 | 2026-12-29 |
| `basket` | Wicker Basket 01 | https://polyhaven.com/a/wicker_basket_01 | Kuutti Siitonen | CC0 | 2026-12-29 |
| `wine_a`, `wine_b`, `wine_c`, `wine_d` | Wine Bottles 01 | https://polyhaven.com/a/wine_bottles_01 | Rico Cilliers, Jurita Burger | CC0 | 2026-12-29 |
| `bookshelf` | Wooden Bookshelf Worn | https://polyhaven.com/a/wooden_bookshelf_worn | Ulan Cabanilla | CC0 | 2026-12-29 |
| `crate_wood` | Wooden Crate 01 | https://polyhaven.com/a/wooden_crate_01 | James Ray Cock | CC0 | 2026-12-29 |
| `table_long` | Wooden Table 01 | https://polyhaven.com/a/WoodenTable_01 | Ethan Place | CC0 | 2026-12-29 |
| `rack` | Worn Metal Rack | https://polyhaven.com/a/worn_metal_rack | Luca B | CC0 | 2026-12-29 |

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

### To try out (`audio/try/`)

Not in the game yet: Chris picks from them in the mod menu (`docs/TRY_OUT.md`). Taken from the sound collection of Blanket (https://github.com/rafaelmardojai/blanket, edited there by Porrumentzio
where marked *), then cut to a seamless loop, high-passed at 40 Hz and levelled to -20 dBFS RMS by `tools/assets/try_sounds.py`. Each license was read on the sound's own page on 2026-12-31.

| File | Source sound | URL | Author | Licence |
| --- | --- | --- | --- | --- |
| `rain_rec.ogg` | rain ambience * | https://freesound.org/people/alex36917/sounds/524605/ | alex36917 | CC BY 4.0 (changed: cut, levelled) |
| `wind_field.ogg` | Wind blowing in a field in Texas, USA * | https://freesound.org/people/felix.blume/sounds/217506/ | felix.blume | CC0 |
| `stream.ogg` | stream2.wav | https://freesound.org/people/gluckose/sounds/333987/ | gluckose | CC0 |
| `crickets.ogg` | Crickets Chirping At Night | https://soundbible.com/2083-Crickets-Chirping-At-Night.html | Lisa Redfern | Public domain |
