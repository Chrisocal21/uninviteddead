# UNINVITED DEAD — Master Art Handoff
Probably Fine Studios / The Forge — December 28, 2026

This is the index for the work approved or explored in the ChatGPT art lane. Claude/VS Code owns game implementation. Do not treat an art reference, prototype or authoring note as authorization to change runtime code; consult the live [phase tracker](../PHASE_TRACKER.md), [project master](../../MASTER.md) and [style bible](../STYLE.md).

## 1. World and HUD — approved
- [World & HUD art bible](UNINVITED_DEAD_WORLD_HUD_ART_HANDOFF.md)
- [Approved world and HUD reference](../art-reference/hud/ud_hud_v1.png)

The story begins in a fictional 2019 outbreak (not COVID); the playable present is 2037, eighteen years later. The abandoned Midwest valley, farm and small-town architecture, weathered pre-collapse materials, restrained realistic palette and believable wear share visual DNA with Project Baja, Open Most Days and Least Concern. Prioritize grounded semi-realism. No cartoon, neon, busy screens or generic yellow objective lines. Use an understated modern objective treatment, slim vitals, restrained item bar, central compass with date/time, and a miniature near-3D terrain minimap reflecting the actual town. Concept art is illustrative, not a literal level or camera change; the game remains first-person.

## 2. Characters — concept direction approved; source work completed
- [Character production and rig handoff](UNINVITED_DEAD_CHARACTER_ART_HANDOFF.md)
- [Base civilian concept](../art-reference/characters/ud_civilian_male_01.png)
- [Walker concept](../art-reference/characters/ud_zombie_walker_male_01.png)

The repository already contains optimized player, walker and animation files. Keep those runtime files unchanged until an integration task specifically requires replacement. Original authoring masters and exports stay in local intake/private storage to avoid duplicates.

## 3. Weapon visual development — V4 locked, V5–V7 prototype studies
- [Asset research and approved rules](UNINVITED_DEAD_WEAPON_ASSET_RESEARCH_HANDOFF.md)
- [Version-by-version review gallery](../art-reference/weapons/prototype-history/README.md)
- [Source package notes and audits](art-history/README.md)
- [Pack provenance](../../licenses/QUATERNIUS-ANIMATED-GUNS-PROVENANCE.md)

Use licensed, existing digital art where it meets the standard. Four material conditions: maintained, weathered, neglected and restored. V4 is the approved visual baseline and must not be overwritten; future passes refine only appropriate visual detail and separate in-game cosmetic accessories. V5 through V7 are experimental appearance studies, not final approved assets. The user rejected boxy accessories; V7 reduces faceting but remains simplified. Better-quality licensed digital accessory meshes are preferred for final art. Keep each suitable accessory separate from the base and skins. Review the plain, individually equipped and fully equipped appearances, while retaining source animation compatibility. No real-world hardware design or fabrication requirements are part of this game-art handoff.

## 4. Asset intake and implementation boundaries
- Use project-relative `assets-inbox/` for downloaded source packs and editable private art.
- Existing production GLBs stay under the established game runtime paths, not in documentation.
- Each authoring asset has source/provenance, a visual approval state, measured stats when known, documented animation gaps and separate material/accessory records.
- Original full-resolution reviews and private Blender packages are retained in the art conversation's saved files. The public repository holds compressed review copies, historical Markdown/metadata and the definitive art direction, not the raw third-party archive or its unverified derived authoring masters.
- No third-party photo references, screenshots of real products, restricted downloads, or redundant runtime model copies.
- No Meshy spending without explicit approval. The earlier character animation/retexture batch was approved at 31 credits; weapon art iterations V1–V7 used zero credits.
- Nothing in this handoff authorizes a phase change, a game-code modification or a new Meshy generation.

## 5. Next art tasks
1. Preserve V4 and existing character masters.
2. Audit higher-quality licensed digital accessory assets for art quality, license, and game compatibility.
3. Review the refined visual set with Chris before any bake/export or implementation.
4. Produce additional world props, buildings and interface art as needed by the current game phase, following the approved HUD and 2037 world.
