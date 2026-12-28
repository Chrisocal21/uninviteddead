# UNINVITED DEAD — Character Art and Animation Handoff
December 28, 2026 — art-only record

## Approved concepts
- [Civilian base](../art-reference/characters/ud_civilian_male_01.png): adult male, average proportions, symmetrical A-pose, short hair, closed mouth and tired neutral expression, fitted long-sleeve work shirt, straight-leg pants, ankle boots, no props or brand marks.
- [Standard Walker](../art-reference/characters/ud_zombie_walker_male_01.png): grounded small-town adult neighbor, dusty aged clothing and skin, no cartoon or glowing eyes. Reuse humanoid rigging and source materials where appropriate.

Authoring names and reported session measurements:
| Item | Record |
|---|---|
| Standard walker | Meshy rigged source, 7,062 triangles, 28 Mixamo-style bones |
| `ud_civilian_male_01.glb` | Meshy rigged source, 7,353 triangles, 28 Mixamo-style bones, 2K material intent |
| `ud_zombie_male_02.glb` | Retextured civilian: pale gray-green skin, sunken cloudy eyes, faded mustard shirt, brown canvas pants, dark boots, no gore or logos |
| `ud_male_moves_01.glb` | Combined animation authoring export, seven in-place actions |

The retexture service removed the skeleton during the operation; the resulting material image was transferred onto the original rigged GLB instead of rerigging. UV correspondence was checked in the earlier session. The base geometry and skeleton naming were preserved in the authoring result. Original files remain in private intake/saved files, not duplicated in the runtime folder here.

## Animation vocabulary and playback intent
| Clip | Approximate delivered duration | Intent |
|---|---:|---|
| Idle | 4 seconds | loop |
| Zombie_Walk | 4.1 seconds | loop |
| Zombie_Run | 0.7 seconds | loop |
| Attack | 1.0 second | one-shot |
| Hit | 0.45 seconds | one-shot |
| Death_Back | 3.5 seconds | one-shot, remain down |
| Death_Front | 2.17 seconds | one-shot, remain down |

Session record: horizontal root translation was pinned for in-place playback. Durations and intended playback are authoring notes, not a guarantee of current in-game controller mapping.

## Existing runtime repository files (confirmed present)
- `game/public/assets/players/man.glb`
- `game/public/assets/zombies/walker.glb`
- `game/public/assets/zombies/walker2.glb`
- `game/public/assets/zombies/moves.glb`

Existing [credits](../../CREDITS.md) record Meshy paid-plan production by Chris. The optimized runtime files were not compared byte-for-byte against the authoring masters and were not replaced in this documentation commit. Check runtime animation naming, rig compatibility and performance before integrating any other character export.

## Approval and cost
Chris approved the seven animation jobs and retexture together for 31 Meshy credits. Additional credits require explicit approval. The reusable character direction is locked; future variants should change outfit/material appearance while preserving a compatible humanoid rig when possible.
