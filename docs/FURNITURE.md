# Furniture: what stands in the houses, and how to replace it

Chris, Dec 29, 2026: everything placed in the houses must be easy to replace. Round 1 is what Claude can make or find for free. Round 2 is ChatGPT's. Round 3 is Meshy's.

## How to replace one

1. Make the new model as a `.glb` and put it in `assets-inbox/`.
2. Claude runs it through `tools/assets/furniture.py`, which sets its size, turns it the right way and makes it light enough.
3. It goes into `game/public/assets/furniture/` under its slot name, in place of the old file.

Every house in the game then has the new one. No house has to be laid out again, and old saves still work. The list the game reads is `game/src/world/furniture.ts`.

## The list

Sizes are across, high and deep, in metres.

| Slot (file name) | What it is | Size | Now | Who can do better |
|---|---|---|---|---|
| `sofa` | Couch | 2.1 x 0.86 x 0.8 | Poly Haven | Round 2 or 3: plainer, more worn |
| `armchair` | Armchair | 0.75 x 0.93 x 0.85 | Poly Haven | Good for now |
| `coffee_table` | Coffee table | 1.0 x 0.42 x 0.5 | Poly Haven | Good for now |
| `tv` | Old TV on a low table | 1.1 x 1.0 x 0.45 | Poly Haven | Good for now |
| `bookshelf` | Bookshelf with books | 1.1 x 1.85 x 0.36 | Poly Haven, books made here | Good for now |
| `bed` | Double bed, made up | 1.4 x 1.1 x 2.05 | Made here from simple shapes | **Yes** |
| `nightstand` | Nightstand | 0.45 x 0.56 x 0.44 | Poly Haven | Good for now |
| `dresser` | Dresser | 1.2 x 0.85 x 0.55 | Poly Haven | Good for now |
| `table` | Kitchen table | 1.2 x 0.76 x 0.75 | Poly Haven | Good for now |
| `chair` | Kitchen chair | 0.43 x 0.92 x 0.48 | Poly Haven | Good for now |
| `stool` | Stool | 0.38 x 0.45 x 0.38 | Poly Haven | Good for now |
| `stove` | Stove | 0.6 x 0.92 x 0.66 | Poly Haven | Good for now |
| `fridge` | Fridge | 0.7 x 1.7 x 0.7 | Ours, very plain | **Yes** |
| `counter` | Sink cabinet | 1.8 x 0.92 x 0.62 | Ours, from Meshy. Doors and tap move | Done |
| `cabinet` | Bathroom cabinet | 0.75 x 0.85 x 0.42 | Poly Haven | Good for now |
| `tub` | Bathtub | 1.6 x 0.56 x 0.72 | Boxes drawn by code | **Yes, first** |
| `toilet` | Toilet | 0.42 x 0.71 x 0.64 | Ours, from Meshy. Lid, seat, handle and tank cover move | Done |
| `desk` | Desk | 1.5 x 0.76 x 0.7 | Poly Haven | Good for now |
| `rack` | Storage shelves with boxes | 1.0 x 1.95 x 0.42 | Poly Haven, boxes made here | Good for now |

`tub` has no file yet. When it gets its file, its line in `furniture.ts` changes from `'code'` to `'ours'`. A test fails if a file and the list do not match.

**Parts that move:** list them in `MOVES` in `furniture.ts` by the name they have in the file. `furniture.py` joins everything into one piece, so a model with moving parts goes through `tools/zombie/shrink.py body` instead. The rules for making such models are in [MESHY_LIST.md](MESHY_LIST.md).

Small things (lamps, radio, clock, plant, boxes) already have one file each in `game/public/assets/props/`. Rugs, curtains and pictures on the walls are still drawn by code.

## Prompt to paste into ChatGPT, then Meshy

Put the thing and its size from the list in the two places in brackets.

> Realistic game prop: [a cast iron bathtub with worn white enamel, rust round the drain and old chrome taps]. From a small-town house in rural Washington State, 1980s to 1990s, lived in for years and then left empty for a few weeks. Worn and dusty, not destroyed. No blood. No brand names, logos or readable text. One single object, nothing else in the scene, no floor under it. Real size [1.6 m wide, 0.56 m high, 0.72 m deep]. The back is flat so it can stand against a wall, and the front faces the camera. Solid, simple shapes, no thin loose parts. Physically based textures: color, roughness, metal and normal. Even, neutral light with no shadows painted into the texture. For a browser game: under 5,000 triangles, one texture set at 1024 px.

## Survival things that are stand-ins (Dec 29, 2026)

Paste the prompt below into ChatGPT, then Meshy, with one line from the list in the brackets.

> Realistic game prop: [thing]. Rural Washington State, 1980s to 1990s, used for years, worn but whole. No brand names, logos or readable text. One single object, nothing else in the scene, no floor under it. Real size [size]. Clean shape with few triangles, one texture set, plain grey background, even light.

- **Fishing rod:** no need, `tools/fishing_rod.glb` is here already and only has to be put in
- **Trout:** a freshly caught rainbow trout, whole, lying straight, wet silver and pink side with dark spots. 0.35 m long
- **Bottle:** no need, `items/water_bottle.glb` will do
- **Log:** no need, `items/logs.glb` is here already
- **Stump:** a Douglas fir stump cut with an axe, rough pale top, bark and a few roots. 0.6 m high, 0.8 m wide
