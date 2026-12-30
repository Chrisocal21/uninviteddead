# Uninvited Dead — universal asset interaction anchor standard
Approved by Chris December 29, 2026: all interactive assets must have named anchors, not only moving mesh parts. Apply to future assets, and audit/retrofit existing inventory before declaring it complete.

## General rules
- GLB, metres, Y-up, origin at base or grip as appropriate. Use empty glTF nodes named anchor_<purpose> (snake_case). Node parents must be correct: fixed anchors follow the asset root; moving-part anchors follow the corresponding mesh.
- An anchor is position plus orientation; local -Z is facing forward, +Y up. No visible geometry. Do not use dummy mesh markers as collisions.
- Add anchor_interact and anchor_approach to every usable world prop. Multiple numbered anchors when multiple interaction sides/users are intended. Carryable items use grip/hold/drop targets instead of world approach if not applicable. Only add meaningful anchors for each asset, not redundant ones.
- Moving doors/drawers/lids need separate mesh nodes and pivots; hand anchors on moving handles; hinges are pivots, not the same as interaction anchor.
- Runtime builds prompts, collision, animations, IK, occupancy, effects and saved state. Verify pose fit with actual character rigs; use root-relative transforms rather than hardcoded coordinates.
- QA: inspect names, hierarchy, rotations; verify reachability, moving part travel, floor contacts, clearances and interaction states. Export previews, original model, editable source and provenance.

## Anchor families (apply only where meaningful)
| Asset family | Anchors |
|---|---|
| Cabinets, refrigerators, doors | interact, approach, handle_left/right, storage slot(s), open clearance |
| Kitchen sink / bathroom sink | approach, tap, spout_outlet, basin, drain, storage |
| Toilet | approach, sit, feet, flush_handle, seat, lid, tank_cover, exit |
| Bathtub | interact, approach, entry_rim, entry_hand_left/right, stand, recline, recline_head, recline_feet, exit, water_surface, spout_outlet, tap_hot/cold, drain, plug |
| Beds, chairs | approach, sit or recline, head/feet, exit |
| Workbench, generator, fuel can | interact, approach, work, grip, fuel inlet/outlet, attachment or service points as relevant |
| Harvestables | interact, approach, work/harvest, drop or loot |
| Pickup & portable items | grip_main, grip_offhand, carry, place/drop, inventory orientation where needed |
| NPCs / companions | talk/interaction target, carry/hold sockets, sit/stand/riding targets on furniture and vehicles |

## In the game with its anchors
- Refrigerator (`furniture/fridge.glb`): 14 anchors. The shelf heights in `game/src/world/larder.ts` come from its loot anchors.
- Main trader (`people/trader.glb`): approach, interact, trade, talk, head, grips, backpack, seat, feet. In the files, not in the game yet.

## Retrofit queue
Previously made sink cabinet, toilet, generator, fuel can, bedroll, fishing rod and other existing props need an asset-by-asset audit; not yet retrofitted. Never regenerate solely for anchors when existing source can be edited locally.
