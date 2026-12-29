# Uninvited Dead — Free-first asset and animation pipeline
Approved by Chris, December 29, 2026. This is the standing production workflow for future assets. It supersedes the assumption that an unfilled Meshy queue must be generated automatically; it does not replace the phase tracker or game design.

## Roles and delivery
- ChatGPT handles art, reference images, free-asset research, source and license verification, animation preview/cleanup, named anchors, export and handoff.
- Claude in VS Code owns game integration, input, gameplay logic, collision, animation state machines, performance and testing.
- Prefer committing approved handoffs and redistribution-safe assets to GitHub; give Chris the path/commit and a concise instruction to pull. Never overwrite a working asset or push unapproved/rejected art. Large/private/non-redistributable source files are delivered to Chris for local intake instead. No paid generation without a separate explicit approval covering cost.
- The repository is public and the game runs in a browser: just because a model or motion is free to use in a commercial game does not mean its raw FBX/GLB is freely redistributable. Verify the exact asset license, source version and distribution terms, especially for browser-delivered files. Prefer CC0; add attribution for CC BY, and hold restricted/uncertain sources outside Git. Do not copy recognizable proprietary game art or other protected assets.
- Never download or purchase duplicates. Inspect both `game/public/assets` and uncommitted `assets-inbox` as well as the existing animation archive and trader/ten-moves pack. Keep original files/provenance outside the runtime bundle; only optimized assets enter runtime.

## Current problem: melee quality
Chris rejected the generated pistol-bash review: it looked like a low open-palm shove rather than a convincing video-game bash. **Do not integrate `ud_move_pistol_bash.glb` from UD_COMBAT_BASH_REVIEW.zip.** Keep it as a rejected review only. Current repository has procedural swing logic in `game/src/gun/swing.ts`, melee/bash timings and rules in `game/src/gun/rules.ts`, and third-person pose work in `game/src/player/figure.ts`. Preserve existing gameplay as a fallback; replace visual motions incrementally, not unrelated systems. Gun and melee logic are already present. This task is about visual quality and gameplay feel, not real-world weapon handling.

## Free-first sources (research checked 2026-12-29)
| Source | Why | License / constraints |
|---|---|---|
| [Quaternius Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) and [Library 2](https://quaternius.com/packs/universalanimationlibrary2.html) | Broad reusable humanoid clips with root-motion and in-place variants. Use animation data, not the stylized meshes. | CC0 according to creator; check actual downloaded package and free tier. |
| [KinemIQ CC0 free game animations](https://github.com/Kinemiq/free-game-animations/releases) ([README](https://github.com/Kinemiq/free-game-animations)) | 35 FBX/GLB clips on a 66-bone humanoid skeleton; punches, hit reactions, movement, crouch, climb, pickup, getting up and sitting. Derived from Quaternius. | CC0 in README; include original package license and source URL. Retarget, not direct-copy. |
| [KinemIQ broader free animation catalog](https://kinemiq.app/free-game-animations/) | Preview candidates before download. [Drink](https://kinemiq.app/animations/drink/), [Eat or drink](https://kinemiq.app/animations/action-eat-or-drink/), [Kick](https://kinemiq.app/animations/kick/). | Mixed CC0 and attribution-required motion capture; record each clip's exact source/license. Check export availability and quality. |
| [Rokoko 6 free martial arts mocap](https://www.rokoko.com/resources/rokoko-mocap-6-free-martial-arts-animations) and [10 everyday idle mocap](https://www.rokoko.com/resources/rokoko-mocap-10-free-everyday-idle-animations) | Real captured motion, fingers included, FBX Mixamo skeleton. Evaluate grounded clips only. | Creator says commercial game use permitted; verify raw redistribution and browser delivery terms before public commit. |
| [Adobe Mixamo](https://www.mixamo.com/) ([official FAQ](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html)) | Free with Adobe ID; existing hero bone names are Mixamo-style. Candidate source for difficult gaps. | Commercial game use allowed per FAQ, not assumed permission to publicly redistribute source files. Review license terms and keep raw source local unless explicitly permitted. |
| [KayKit Character Animations](https://kaylousberg.com/game-assets/character-animations) | Additional melee, locomotion and simulation options; evaluate motion on realistic heroes, not stylized source bodies. | Creator lists CC0; verify specific download. |

No third-party animation files have been downloaded, inspected on our rig, or added to the runtime by this handoff. Links are sourcing candidates, not claims of acceptance.

## First batch: visual combat overhaul (priority)
1. Reuse and evaluate existing 52-bone hero test clips, especially the existing kick, combat stance, archived hit reaction and shove. The existing archive includes generic 28-bone punch/hit clips, which need retargeting before reuse. Avoid elaborate flying kicks, martial arts, fantasy swings or screaming.
2. Source free left/right punches, a hook or alternate punch, simple kick, defensive block and stagger. These should feel grounded and distinct, not floaty. For first-person and remote characters use the same animation phase and impact event.
3. Find or adapt separate stylized **game animation** candidates for one-handed pistol bash, two-handed weapon bash, one-handed knife, hatchet, and two-handed melee. The rejected open-palm low shove is not an acceptable bash. Preserve game-prop grip pose and attachment nodes. No reliance on real-world weapon design/fabrication.
4. Evaluate the motion on male and female hero and a compatible companion. No new character model needed. Keep the existing weapons/props where adequate: hunting knife, stone knife, hatchet, hammer, spear. Audit local-only models before requesting new ones.
5. Integrate the approved clips into current combat state machine: windup/impact/recovery phase, stamina and durability tuning, grounded hit reactions, collision and interruption. Input remains remappable; test keyboard/controller, first-person and third-person, companion, multiplayer replication and frame budget.
6. Tier 2 survival visuals: eating/drinking, opening doors and drawers, pickups, carrying, tending fire, farming, tool work, sitting and bed interactions, generator/fuel interaction, repair. Reuse already owned motions first; only fill gaps.

## Asset and animation acceptance gates
- Grounded, realistic 2019-era Washington world, aged to 2037. No real brand marks, game copies or exaggerated cartoon posing.
- Shared canonical 52 `mixamorig:` hero/fisherman/trader skeleton, including fingers. Bone name matching alone is not enough: verify hierarchy, rest transforms, model scale, local axes and retarget offsets. Preserve target limb lengths; use root height scaling and hand/foot contact IK. Map the older 28-bone zombie rigs separately.
- Gameplay motion: controller moves the character; one-shot attacks remain in-place with no accumulated root drift, explicit impact/recovery events. Looping poses must match first/last frames. Continuous motion must not snap, slide or teleport. Check both hero proportions. First-person hands/props and remote body must line up in time.
- Use GLB motion-only source/runtime clips, no duplicating skinned bodies, textures or equipment. Registry entry per canonical clip: identifier, source URL/version, source file SHA-256, exact license/attribution, source rig, target rig, duration, loop/one-shot, root motion policy, events, preview approval, QA status. Do not treat a preview or source skeleton match as final validation.
- All interactive props need properly named anchors and separate moving meshes/pivots. Player/NPC approach and interaction, loot, prop grips, seat/bed contact, power/fuel and other relevant anchors. Weapons must retain independent game-only accessory slots and visual attachments, not fused into texture or geometry. Retargetable hand grips/attachments should use named virtual anchors; don't recreate functional real-world weapon hardware.
- Optimize for browser; avoid full-resolution duplicated assets or loading the whole source archive. Keep existing fast instanced zombie crowd path.
- All gameplay-critical movement/combat/survival actions unlocked by default. Only optional cosmetic/social emotes may use trader unlocks.

## Claude's first action
Read `docs/EARLY_GAME_ASSET_AUDIT.md`, `docs/PHASE_TRACKER.md`, and this handoff. Inventory actual local runtime and intake GLBs, then report missing **visual motion** IDs from the priority batch. Source the CC0 pack or have ChatGPT obtain/preview it; do not automatically add every clip. Review candidates on both hero rigs, report problems, and integrate only those approved. Work on melee before furniture/fishing or new unrelated features. Check that the game remains playable after each small integration.

## Credit ledger
- Confirmed last Meshy balance: 1,331 credits (Dec 29).
- 6 spent on rejected pistol-bash candidate. Previously approved combat ceiling 48; 42 unspent, **paused**, not permission to spend on alternatives automatically.
- The proposed 24-credit survival batch was not approved. No more charges for free-source research.
- New paid job requires quoted exact cost and Chris's approval; stop if over budget, don't rerun silently.
