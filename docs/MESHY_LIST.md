# Making models for Uninvited Dead

For ChatGPT, making models with Meshy and Blender. Written Dec 29, 2026. Chris's credits reset on Dec 31.

Almost everything in this game can be opened, turned, lifted or taken. A good-looking model that is one solid lump is no use to us. The sink cabinet and the toilet you made are the right kind of model. Make everything below the same way, and read the rules first.

## The rules

**Moving parts**

1. Everything that moves in real life is its own object: every door, drawer, lid, knob, handle, cap, lever, latch, cord, switch, magazine.
2. Each moving part has its origin exactly on its hinge, or on the line it slides or turns about. Closed means rotation 0, position as built, scale 1.
3. Each part is a closed shape with a real back and thickness. Nothing disappears when it is seen from behind.
4. Behind every door, drawer and lid there is a real empty space with walls and a floor. A drawer is a box, not a front.
5. Doors and drawers have a small gap round them and can move the whole way without cutting into anything.
6. Names are lower case and say what and where: `body`, `door_left`, `door_right`, `drawer_1` (top one first), `lid`, `cap`, `handle`, `knob_1`, `cord`.

**Anchor points**

Add empty objects, with no mesh, where the game has to attach something. Leave out the ones that make no sense for the thing.

| Name | Where it goes |
|---|---|
| `anchor_loot_1`, `_2`... | On each shelf or drawer floor, where found things lie. Inside a drawer, make it a child of that drawer |
| `anchor_hand_right`, `anchor_hand_left` | Where the palm holds it. -Z points the way the thing points, +Y is up |
| `anchor_use` | The spot you look at to use it |
| `anchor_light` | Where light comes from |
| `anchor_water`, `anchor_smoke` | Where water, steam or smoke comes out |
| `anchor_muzzle`, `anchor_shell` | Guns: the front of the barrel, and where the empty case comes out |

**Shape and size**

1. GLB, metres, Y up. The front looks to +Z and the back is flat at -Z.
2. The origin of the whole model is on the floor, in the middle.
3. Real size, exactly as in the list. All scale and rotation applied.
4. Triangles: about 3,000 for furniture, 1,500 for small things, 5,000 for a gun. Spend them on the outline.

**Picture (texture)**

1. One material and one 2048 texture for the whole model. Ask Meshy for the PBR maps (roughness, metal, normal) as well as color.
2. **No shadows painted in.** On the toilet, the shadow of the seat and lid is painted on the tank and shows when they are down. Use flat light in the reference picture, and check the surfaces behind moving parts.
3. The insides need a texture too: bare wood, dusty enamel, dark metal.
4. Glass is its own object, called `glass`, with its own material.
5. Worn, dusty and used, but whole. The place is a small town in Washington State and the things are from the 1980s and 1990s.
6. No brand names, logos, readable text, gore, neon or science fiction.

**How to get there**

1. Make two pictures: closed, and with everything open. Let Chris approve both.
2. Send Meshy the open one. That gives you real insides and parts that are easier to separate.
3. Cut the parts, set the hinges and close it in Blender. That costs no credits.
4. If a thing needs only a cut or a new hinge, do not generate it again.
5. Look at it from the front, back and inside, both closed and fully open, before saying it is done.

**What to hand over**

One folder in `assets-inbox` named after the model, with:

- The finished `.glb`, and Meshy's original
- A closed picture and an open picture
- `ASSET_HANDOFF.md`: the size, the triangles, each part with its axis, how far it moves and which way, each anchor, the prompt, the date, the plan and the credits used

No zip copies, spare sizes or FBX.

## What to make, in this order

The toilet and the sink cost 16 credits each, and 1,444 were left after the toilet. Check the real balance before each one.

| | What | Size (wide, high, deep) | Parts that move |
|---|---|---|---|
| 1 | Refrigerator, cream, 1980s | 0.7 x 1.7 x 0.7 | `door_fridge`, `door_freezer`, `drawer_1`. Shelves inside |
| 2 | Portable generator | about 0.6 x 0.45 x 0.45 | `cord` (its handle pulls out), `cap`, `switch`, `choke`. `anchor_smoke` at the exhaust, `anchor_use` at the cord |
| 3 | Stove | 0.6 x 0.92 x 0.66 | `door_oven`, `knob_1` to `knob_5`, `rack`. Four burners |
| 4 | Dresser | 1.2 x 0.85 x 0.55 | `drawer_1` to `drawer_6` |
| 5 | Bathroom cabinet | 0.75 x 0.85 x 0.42 | `door_left`, `door_right`. One shelf |
| 6 | Medicine cabinet for the wall | 0.45 x 0.6 x 0.14 | `door` with a mirror. Two shelves |
| 7 | Bathtub, old enamel | 1.6 x 0.56 x 0.72 | `tap_hot`, `tap_cold`, `plug` |
| 8 | Desk | 1.5 x 0.76 x 0.7 | `drawer_1` to `drawer_4` |
| 9 | Nightstand | 0.45 x 0.56 x 0.44 | `drawer_1`, `door` |
| 10 | Metal workbench | 1.87 x 0.95 x 0.7 | `drawer_1` to `drawer_4`, `vice_jaw`, `vice_handle` |
| 11 | Toolbox | 0.5 x 0.28 x 0.24 | `lid`, `tray` (lifts out), `latch_1`, `latch_2`, `handle` |
| 12 | Military supply case | 0.8 x 0.4 x 0.45 | `lid`, `latch_1`, `latch_2` |
| 13 | Metal gun locker | 0.5 x 1.5 x 0.4 | `door`, `handle`. Rack and shelf inside |
| 14 | Cooler | 0.6 x 0.38 x 0.35 | `lid`, `handle` |
| 15 | Wood stove, cast iron | 0.6 x 0.75 x 0.5 | `door`, `damper`. `anchor_light` in the firebox, `anchor_smoke` at the pipe |
| 16 | Tackle box | 0.4 x 0.2 x 0.22 | `lid`, `tray_1`, `tray_2` |
| 17 | Cooking pot | 0.34 across | `lid`, `handle` (swings) |
| 18 | House door in its frame | 0.9 x 2.05 | `door`, `knob`, `bolt`. Hinge on the left |
| 19 | Double bed | 1.4 x 1.1 x 2.05 | None. `anchor_use` at the pillow |
| 20 | Tree stump, axe cut | 0.8 x 0.6 | None |

**Guns last, and only if Chris says yes.** A pistol, a double barrel shotgun, a bolt action rifle and a revolver, each our own design and not a copy of a real make. Everything that moves is separate: `slide`, `magazine`, `trigger`, `hammer`, `bolt`, `cylinder`, `barrels`. Add both hand anchors, `anchor_muzzle` and `anchor_shell`.

## People, zombies and moves

- **Body:** T-pose, one mesh, about 7,000 triangles, 1.7 to 1.8 m, facing +Z, feet on the floor. Hair and clothes close to the body.
- **Bones:** always the same set as the female walker: 52 bones with `mixamorig:` names. Then every move works on every body.
- **Moves:** in place, at the origin, at 30 frames a second. Loops must end where they start.
- **One file for moves,** each clip named after what it is. Do not send the same body again for each move.
- **Not needed:** screaming, sword, archery, dancing, flying kicks.

Moves we are short of:

| For | Moves |
|---|---|
| The heroes and other people | Hammering a wall, sawing, searching a cupboard, kneeling to search, picking something up, cooking over a fire, eating, drinking, sitting by a fire, sleeping, warming hands, bandaging an arm, helping somebody up, opening a door, dragging something heavy |
| Zombies | Beating on a door with both fists, pushing on a door, reaching through a gap, climbing over a sill, crawling, getting up off the floor, kneeling and feeding, tripping |

## What we have, sorted

**Good as they are, with parts that move:** sink cabinet, toilet, storage chest, hydraulic jack, table saw, tube bender, tool drawers, garage shutters, and the wheels and tailgates of the trucks.

**One solid lump that should have parts. Make again or cut:** refrigerator, stove, dresser, bathroom cabinet, nightstand, desk, metal workbench, both toolboxes, supply case, electronics bench, generator, cooking pot, medkit, radio, boombox, flashlight, tent, hunting rifle.

**One piece is right. Do not make again:** knives, hatchets, axes, hammer, spears, shovel, bows, fishing rod, frying pan, bowl, water bottle, all food and fish, logs, sticks, rope, cloth, bandages, bedroll, campfire, grate, tripod, chairs, stool, sofa, armchair, tables, bookshelf, storage shelves, rocks, plants, tarps, barriers, and both heroes.

**Fuel can:** the game has one already with its cap separate, so the new one does not need work.
