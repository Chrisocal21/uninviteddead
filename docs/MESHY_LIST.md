# Making models for Uninvited Dead

> **Updated production rule (Dec 29, 2026):** [Free-first asset and animation handoff](handoffs/UD_FREE_FIRST_ASSET_ANIMATION_HANDOFF.md) takes priority for future sourcing. Audit what we own, find approved free assets, then quote and seek approval for any necessary Meshy generation. This list is a historical queue, not blanket spending authorization.

For ChatGPT, making models with Meshy and Blender. Written Dec 29, 2026. Chris's credits reset on Dec 31.

Almost everything in this game can be opened, turned, lifted or taken. A good-looking model that is one solid lump is no use to us. The sink cabinet, toilet and bathtub you made are the right kind of model. Make everything below the same way, and read the rules first.

## The rules

**Moving parts**

1. Everything that moves in real life is its own object: every door, drawer, lid, knob, handle, cap, lever, latch, cord, switch, magazine.
2. Each moving part has its origin exactly on its hinge, or on the line it slides or turns about. Closed means rotation 0, position as built, scale 1.
3. Each part is a closed shape with a real back and thickness. Nothing disappears when it is seen from behind.
4. Behind every door, drawer and lid there is a real empty space with walls and a floor. A drawer is a box, not a front.
5. Doors and drawers have a small gap round them and can move the whole way without cutting into anything.
6. Names are lower case and say what and where: `body`, `door_left`, `door_right`, `drawer_1` (top one first), `lid`, `cap`, `handle`, `knob_1`, `cord`.

**Anchor points**

Follow your own standard, now in [ASSET_ANCHORS.md](ASSET_ANCHORS.md): empty nodes called `anchor_<purpose>`, -Z forward, +Y up, on the moving part when they belong to it. The bathtub is the model to copy. Three things the game needs that are easy to forget:

- `anchor_storage_1`, `_2`... on each shelf and in each drawer, where found things lie
- `anchor_light`, `anchor_smoke`, `anchor_spout_outlet` where light, smoke or water comes out
- On guns, `anchor_muzzle` and `anchor_shell`: the front of the barrel, and where the empty case comes out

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

The sink, toilet and bathtub cost 16 credits each, and 1,428 were left after the bathtub. Check the real balance before each one.

| | What | Size (wide, high, deep) | Parts that move |
|---|---|---|---|
| 1 | Refrigerator, cream, 1980s | 0.7 x 1.7 x 0.7 | `door_fridge`, `door_freezer`, `drawer_1`. Shelves inside |
| 2 | Portable generator | about 0.6 x 0.45 x 0.45 | `cord` (its handle pulls out), `cap`, `switch`, `choke`. `anchor_smoke` at the exhaust, `anchor_grip` on the cord handle |
| 3 | Stove | 0.6 x 0.92 x 0.66 | `door_oven`, `knob_1` to `knob_5`, `rack`. Four burners |
| 4 | Dresser | 1.2 x 0.85 x 0.55 | `drawer_1` to `drawer_6` |
| 5 | Bathroom cabinet | 0.75 x 0.85 x 0.42 | `door_left`, `door_right`. One shelf |
| 6 | Medicine cabinet for the wall | 0.45 x 0.6 x 0.14 | `door` with a mirror. Two shelves |
| 7 | Desk | 1.5 x 0.76 x 0.7 | `drawer_1` to `drawer_4` |
| 8 | Nightstand | 0.45 x 0.56 x 0.44 | `drawer_1`, `door` |
| 9 | Metal workbench | 1.87 x 0.95 x 0.7 | `drawer_1` to `drawer_4`, `vice_jaw`, `vice_handle` |
| 10 | Toolbox | 0.5 x 0.28 x 0.24 | `lid`, `tray` (lifts out), `latch_1`, `latch_2`, `handle` |
| 11 | Military supply case | 0.8 x 0.4 x 0.45 | `lid`, `latch_1`, `latch_2` |
| 12 | Metal gun locker | 0.5 x 1.5 x 0.4 | `door`, `handle`. Rack and shelf inside |
| 13 | Cooler | 0.6 x 0.38 x 0.35 | `lid`, `handle` |
| 14 | Wood stove, cast iron | 0.6 x 0.75 x 0.5 | `door`, `damper`. `anchor_light` in the firebox, `anchor_smoke` at the pipe |
| 15 | Tackle box | 0.4 x 0.2 x 0.22 | `lid`, `tray_1`, `tray_2` |
| 16 | Cooking pot | 0.34 across | `lid`, `handle` (swings) |
| 17 | House door in its frame | 0.9 x 2.05 | `door`, `knob`, `bolt`. Hinge on the left |
| 18 | Double bed | 1.4 x 1.1 x 2.05 | None. `anchor_recline`, `anchor_recline_head`, `anchor_recline_feet`, `anchor_exit` |
| 19 | Tree stump, axe cut | 0.8 x 0.6 | None |

**A phone (H.32). Not needed: the game makes its own.** Only if Chris wants a worn one with a picture on it. 0.072 x 0.148 x 0.010, about 1,000 triangles. Paste this:

```
Make one reference picture, then a Meshy model from it.

A worn, ordinary smartphone from about 2015 in a scuffed dark gray rubber case. Our own plain design: no logo, no brand, no text, no icons. The screen is off, flat, black glass, with one thin crack across a lower corner and a few fingerprints. One small camera lens and one small round flash on the back. One round button below the screen, a charging slot in the bottom edge, two buttons on the side. Dust and pocket wear on the corners. No hand, no cable, no stand.

Picture: front and back side by side, straight on, flat even light, no shadows, plain light gray background, sharp from edge to edge.

Model: GLB, metres, Y up. The phone stands upright, 0.072 wide, 0.148 high, 0.010 deep. The screen looks to +Z. Origin in the very middle. About 1,000 triangles. One material and one 1024 texture with color, roughness, metal and normal maps.
Separate objects: "body" and "screen". The screen is one flat rectangle with its own material and its picture area filling the whole square of its texture, because the game draws on it.
Empty nodes: "anchor_grip" at the middle of the back, "anchor_light" at the flash, "anchor_lens" at the camera, "anchor_plug" at the charging slot.
```

**Guns last, and only if Chris says yes.** A pistol, a double barrel shotgun, a bolt action rifle and a revolver, each our own design and not a copy of a real make. Everything that moves is separate: `slide`, `magazine`, `trigger`, `hammer`, `bolt`, `cylinder`, `barrels`. Add `anchor_grip_main`, `anchor_grip_offhand`, `anchor_muzzle` and `anchor_shell`.

## People, zombies and moves

- **Body:** T-pose, one mesh, about 7,000 triangles, 1.7 to 1.8 m, facing +Z, feet on the floor. Hair and clothes close to the body.
- **Bones:** always the same set as the female walker: 52 bones with `mixamorig:` names. Then every move works on every body.
- **Moves:** in place, at the origin, at 30 frames a second. Loops must end where they start.
- **One file for moves,** each clip named after what it is. Do not send the same body again for each move.
- **Not needed:** screaming, sword, archery, dancing, flying kicks.

**Moves we are short of:** only the ten in [ANIMATIONS.md](ANIMATIONS.md), with the text to paste. We own 63 clips already.

### Nora's new head (Dec 29, 2026)

Her body and clothes came out well, her face did not (gray eyes, broken glasses, hair in spikes). So only a new head is needed. A head on its own gets far more detail than a whole person. Attach her approved pictures, `ud_female_01_tpose.png` and `ud_duo_v4.png` from the originals. She is our own character: no pictures of real people go in.

```
The attached pictures show Nora, an original character for my survival game. Her body and clothes are done. The last 3D version lost her face, so I need a new HEAD only.

STEP 1: PICTURES
Make 3 separate square pictures of her head and neck, as large as you can. Same woman in all three: exact front, three-quarter, exact side.
- An original woman in her early thirties. She must not look like any real or famous person.
- Naturally pretty, warm and easy to like, someone who has been living rough at the end of the world. Soft oval face, high cheekbones, big almond-shaped dark brown eyes, full soft dark brows, small straight nose, full natural lips.
- Warm light olive skin with real pores, a few faint freckles, a light smudge of dirt on one cheek. No heavy makeup.
- Calm and kind, the start of a smile, mouth closed. Eyes open and looking straight ahead. No frown, no lines between the brows.
- Long, thick, wavy, very dark brown hair, parted in the middle, pulled back into a loose low ponytail. Hair in full smooth shapes, no thin flying strands. Both ears and the whole hairline can be seen.
- NO glasses, NO earrings, NO hat. I add those myself.
- Bare neck, nothing below the collarbones.
- Even, soft light from the front, no hard shadows, plain light gray background, no text.
Realistic, not cartoon, not a painting. Show me the 3 pictures and wait until I say OK.

STEP 2: MESHY, only after I say OK
Use multi-image to 3D with the 3 pictures (if that is not possible, image to 3D with the front one).
- Newest model, realistic, not low poly.
- As many triangles as it allows, up to 300,000. Remesh OFF.
- Texture ON at the biggest size it offers, with PBR maps.
- The eyes must be clear: white, dark brown iris, black pupil.
- No rig, no animation.
- Tell me the credits before you spend them. One generation only.

STEP 3
Show me the finished head from the front, the side and the back, close up. If the eyes are gray or the face is smeared, tell me instead of calling it done.
Then give me the GLB, named ud_female_01_head_v2.glb.
```

## What we have, sorted

**Good as they are, with parts that move:** sink cabinet, toilet, bathtub, storage chest, hydraulic jack, table saw, tube bender, tool drawers, garage shutters, and the wheels and tailgates of the trucks.

**One solid lump that should have parts. Make again or cut:** refrigerator, stove, dresser, bathroom cabinet, nightstand, desk, metal workbench, both toolboxes, supply case, electronics bench, generator, cooking pot, medkit, radio, boombox, flashlight, tent, hunting rifle.

**One piece is right. Do not make again:** knives, hatchets, axes, hammer, spears, shovel, bows, fishing rod, frying pan, bowl, water bottle, all food and fish, logs, sticks, rope, cloth, bandages, bedroll, campfire, grate, tripod, chairs, stool, sofa, armchair, tables, bookshelf, storage shelves, rocks, plants, tarps, barriers, and both heroes.

**Fuel can:** the game has one already with its cap separate, so the new one does not need work.
