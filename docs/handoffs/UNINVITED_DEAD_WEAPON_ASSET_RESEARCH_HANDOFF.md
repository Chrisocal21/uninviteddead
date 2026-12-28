# UNINVITED DEAD — Weapon Asset Research & Art Handoff
**Probably Fine Studios | The Forge | v1.0 | December 28, 2026**

## 1. Purpose and locked direction

This is a research and art-production handoff, not a coding task. Add it to the project documentation in VS Code and use it to guide future asset work. Do not automatically implement systems, modify the project, or acquire paid assets based on this document.

Start with freely licensed, existing animated digital game assets. Use the Quaternius Animated Guns Pack as the preferred foundation, with an upgraded PFS material treatment and a consistent virtual accessory and animation standard. Borrow visual and workflow principles from the other candidates, not their protected meshes or textures unless their exact license explicitly allows the intended use.

Target: grounded semi-realism, suitable for the same visual world as Project: Baja, Open Most Days, and Least Concern. Weapons are fictional game props; this is not a real-world weapon design or engineering specification.

## 2. Research shortlist

| Source | Verified public description | Trade-offs | Proposed role |
|---|---|---|---|
| [Quaternius — Animated Guns Pack](https://quaternius.com/packs/animatedguns.html) | Six animated, textured digital models; FBX, OBJ and Blender; CC0 on the pack page | Stylized presentation; exact mesh structure, clip coverage and triangle counts not yet inspected | Primary foundation, subject to audit |
| [xJayst — Semi-Realistic Gun Pack Free Sampler](https://xjayst.itch.io/semi-realistic-gun-pack-free-sampler) | Pistol around 6,100 triangles; GLB/FBX; PBR; separate movable parts; free for commercial projects | Pistol texture is 1K; not a prebuilt animation pack; raw redistribution prohibited | Reference for material realism, production budget and hierarchy |
| [CuiGames — Clock Compact Pistol](https://cuigames.itch.io/clock-compact-pistol) | Original fictional pistol; six included mechanical animation clips; GLB and Blender; PBR maps up to 2K | Roughly 51,768 triangles; fictional markings; raw redistribution prohibited; first-person arms are separate | Reference for a complete digital animation workflow |
| [Soresa Assets — Free Realistic Weapons](https://soresa-assets.itch.io/free-realistic-weapons) | Two game-ready assets with PBR, GLB/FBX/Blender; free for commercial games; pistol has separate movable meshes | Animation clips and redistribution permissions not verified | Reference for mesh organization and material workflow |
| [CuiGames — Accessory Kit](https://cuigames.itch.io/accessory-kit) | Separate digital accessory models in GLB, FBX and Blender | Fit, license details, polygon count and suitability for our base model not verified | Optional reference for virtual accessory inventory |

Sources checked via public publisher pages on December 28, 2026. No source archives downloaded or inspected during this research. Published features are not guarantees that the actual files meet our requirements.

Additional source: [xJayst sampler technical notes](https://xjayst.itch.io/semi-realistic-gun-pack-free-sampler/devlog/1848957/free-download-3-game-ready-guns-to-try).

## 3. Licensing and provenance — non-negotiable

- Prefer CC0/public-domain digital game assets, especially for assets that may live in a public repository.
- Preserve a copy of the license and source URL for every imported model, texture, sound and animation.
- Verify the license bundled with the exact downloaded version before editing or committing it.
- “Free to use commercially” does not automatically mean “free to redistribute the original files.”
- Do not commit restricted raw asset downloads to the public Uninvited Dead repository, including modified files where the license is unclear.
- Quaternius's pack page explicitly identifies this release as CC0. Still save the license from the actual package.
- If mixing third-party digital meshes, textures, or clips, confirm that each component permits the intended distribution. Otherwise use original replacement art or CC0 components.
- Do not copy brand marks or proprietary game assets.
- Keep third-party credit records even when attribution is optional.

## 4. Shared visual style

The original low-poly silhouette and animation rig are the production foundation. Upgrade only what materially improves appearance, while avoiding unnecessary geometry growth.

- Natural muted colors, realistic material response, no glossy toy appearance.
- Clear distinction between dark coated metal, matte polymer, painted surfaces, and rubber-like materials where present on the digital prop.
- PBR material workflow: base color, normal, roughness and metallic where appropriate.
- Light edge wear, tiny scuffs and dust. No blood, gore, markings, logos or serial-number text.
- Consistent lighting across reference renders: soft, even neutral studio illumination.
- Clean/worn/damaged cosmetic variations should preferably share the same UVs and animation hierarchy.
- Avoid artificially baked dramatic shadows in base color.
- Maintain a distinct fictional PFS identity instead of recreating a specific manufacturer's model or an existing game's artwork.

### First test asset

Canonical runtime filename: `ud_weapon_pistol_basic.glb`

A fictional compact modern service-sidearm game prop, matte black/dark gray, slightly worn, uncomplicated silhouette. The prior approved direction was a clean side profile with no equipped accessories. This is visual direction only; no real-world fabrication, tolerances, or hardware interface specifications are required.

### Reference treatment

Use isolated full-object reference renders without text, logos or unrelated props. Produce at least a neutral view and an opposite-side or three-quarter validation view after the asset is imported. The exact Quaternius base model must be inspected before any reskin or animation changes are approved.

## 5. Technical asset targets (proposed, not verified)

| Property | Target |
|---|---|
| Runtime format | GLB, glTF 2.0 |
| Source | Editable Blender file when available |
| Coordinate scale | 1 world unit = 1 meter in the game |
| Topology | Triangles for runtime |
| Pistol detail budget | Around 8,000 triangles or less, subject to actual visual quality |
| Textures | 2048 × 2048 preferred on first-person hero asset; smaller on world pickups and lower detail variants |
| Materials | Minimize material count; PBR maps |
| UVs | Preserve existing usable UVs when reskinning; inspect seams |
| Rig/hierarchy | Preserve available source animation structure and original pivots when possible |
| Accessory support | Named virtual attachment nodes in the digital asset or an associated manifest |
| Performance | Validate on the target browser/tablet; use separate simplified world-pickup/LOD assets if useful |

These are game art budgets, not assertions about the downloaded pack. A 2K texture alone cannot add geometric detail. Do not increase geometry blindly.

## 6. Universal virtual attachment standard

Attachments are gameplay inventory/cosmetic assets, not physical hardware specifications. The game must support equipping or removing separate digital accessory meshes without replacing or regenerating the original weapon model. Keep a base asset and optional visible accessories independent. Define semantic attachment-slot identifiers for optics, lights and other cosmetics where relevant to the fictional item. Each asset declares its own supported slots; unsupported slots remain unavailable.

Every digital accessory must be independently replaceable, have a consistent reference orientation in the game, and be tested visually for clipping during relevant animation playback. Do not require real-world mechanical interchangeability. Keep gameplay slot definitions independent of the render mesh so the existing game's inventory system remains authoritative.

## 7. Animation vocabulary

Use the source animations if available, rename or map their clips to the common vocabulary, and record any gaps. Do not claim a clip exists before inspecting the archive.

| Common clip | Playback expectation |
|---|---|
| Idle | Loop |
| Equip | One-shot |
| Unequip | One-shot |
| Inspect | One-shot |
| Fire | One-shot game visual |
| Reload | One-shot game visual |
| Reload_Empty | Optional distinct one-shot visual |
| Move | Optional looping presentation |

Maintain a distinction between first-person presentation, third-person character movements and the weapon-only animation clips. The source pack may provide only weapon animations. The correct character rig, first-person arms and animation compatibility must be verified separately.

Never replace the project's gameplay/controller code merely to accommodate a cosmetic model. No implementation is authorized by this handoff.

## 8. First-asset production gate

1. Locate the actual Quaternius archive and bundled license.
2. Inventory models, formats, textures, rigs and named clips; record measured triangle counts, UVs and materials.
3. Select one suitable digital pistol model as the test asset, and review its render with Chris.
4. Back up the source and preserve its license. Create a separate working copy.
5. Audit its animation playback and digital mesh hierarchy.
6. Create the original PFS material treatment and verify that the source animations remain intact.
7. Validate virtual accessory support, without changing the underlying gameplay systems.
8. Export and inspect a GLB. Verify its mesh, texture assignments, material channels and all expected clips.
9. Check appearance and runtime performance in an isolated preview before game integration is requested.
10. Get Chris's approval before making further weapon assets or committing to GitHub.

## 9. Acceptance checklist

- [ ] Source/author/version and license recorded.
- [ ] License permits intended use and distribution.
- [ ] Original asset and backup retained.
- [ ] No protected logo or manufacturer marks.
- [ ] PFS grounded semi-realism aesthetic approved.
- [ ] Triangle count and material count measured.
- [ ] Texture dimensions and channel assignments verified.
- [ ] No unintended changes to geometry, rig, UVs or animation hierarchy.
- [ ] Common animation vocabulary mapped with missing clips clearly listed.
- [ ] Cosmetic attachment slots and accessory visibility tested.
- [ ] GLB opens and plays its supported clips.
- [ ] First-person and world-pickup appearance reviewed.
- [ ] Browser performance checked on target hardware.
- [ ] No gameplay code changed without separate authorization.
- [ ] No paid generation or asset purchase without Chris's approval.

## 10. Proposed handoff inventory

- `ud_weapon_pistol_basic.glb` — approved runtime asset (not yet created).
- Editable source — keep only if the source license permits storage at the destination.
- Asset manifest — source, version, license, clip list, virtual slots, measured statistics and known limitations.
- Preview images — neutral and validation views.
- License/provenance record — copied from the downloaded package.

## 11. Next decision

**Approved strategic direction:** CC0 Quaternius foundation, with original PFS reskin and licensing-safe workflow inspiration from xJayst, CuiGames and Soresa.

Do not build the whole arsenal yet. Validate a single fictional pistol first. If the foundation cannot meet the visual or animation standard economically, return with the audit findings and alternative licensed options.

**Current status:** Research complete; no model downloaded, no GLB created, no Meshy credits spent, no repository or game code changed.

## 12. Approved weapon skin system V1 — December 28, 2026

Chris approved the following art-production standard for every weapon category. Reuse an existing licensed digital model whenever it passes the art and animation audit; do not regenerate the geometry simply to change its look. This is a documentation update, not authorization to change game code.

### Four independent material variants

| Skin ID | Finish | Visual direction |
|---|---|---|
| maintained | Maintained | Matte charcoal and dark gray, understated edge wear, light handling marks |
| weathered | Weathered | Faded coating, subtle scuffs, dust and everyday survivor wear |
| neglected | Neglected | Patchy discoloration, restrained oxidation and settled grime |
| restored | Restored | Cleaned and refurbished, subdued finish with a few residual marks |

All four share the same digital mesh, UV layout, hierarchy and compatible source animation clips. Keep variation in materials and textures, not duplicate geometry. Preserve recognizable material contrast, avoid logos, text, blood, neon, and dramatic baked lighting. Match the grounded 2037 world; condition reflects the object's history rather than a uniform dirt overlay. Use lower-resolution variants as needed for distant objects. No specific palette values or actual texture maps have been approved yet.

### Universal in-game accessory rule (mandatory)

Every future weapon asset, including melee and ranged categories, must support suitable interchangeable **virtual** accessories. Cosmetics are separate digital assets, never permanently embedded into a skin. Each item declares which cosmetic slots it supports; do not imply that every accessory fits every model. Keep skins, virtual accessory visibility, and animation compatibility independent. Validate equipped and unequipped appearances, clipping, and consistency between first-person presentation and world pickups. Gameplay inventory can represent finding, equipping, removing and swapping these items; implementation remains with Claude.

### First production batch

- Base: `ud_weapon_pistol_basic` (licensed source model pending audit).
- Start with the maintained material variant; review it before producing the other three.
- Reuse the existing digital geometry and clips, and retain the exact source license.
- Demonstrate the same model with and without virtual cosmetic accessories in an isolated game-art preview.
- Record actual asset statistics and missing features; reject a source that would require unacceptable rework.
- No Meshy credits or paid assets without further explicit approval.

**Status:** Skin and virtual accessory standards are approved. Actual asset archive is still needed; no new textures, models, or animation files have been produced. The world/HUD and weapon research documents are already in GitHub. This update changes documentation only.

## 13. Source archive audit — December 28, 2026

Chris supplied the Quaternius archive named `Animated FPS Guns - Jun 2018-20261228T225603Z-1-001.zip`. Local intake destination supplied by Chris: the existing project `assets-inbox/` directory. Keep the ZIP in local intake; do not commit third-party raw files until provenance is reviewed.

- ZIP integrity check passed. Six digital model families, each in FBX, OBJ and Blender formats, plus a preview video.
- No separate texture images or bundled license/README were found. The publisher page labels the pack CC0; retain that source record and confirm provenance for this exact archive before redistribution.
- Pistol OBJ: 1,491 triangulated faces, six materials, zero UV vertices. Pistol Blender source inspected with Blender 4.3.2: one mesh object, six materials, no UV layers, no packed images, three named actions (Fire, Reload, Slide). Action names are not verification of playback or first-person compatibility.
- No texture maps are present in the Pistol MTL.
- The source is a low-detail digital model, not an existing 2K PBR texture set. Simple material-color variants are feasible; detailed image-based wear would require new digital UV/texture work. Attachment compatibility and in-game appearance are not yet verified.
- Recommendation: use this as a low-cost prototype or animation reference, not as an approved final hero asset yet. Review the visual quality before investing in detailed skin production. Preserve the original source and do not modify game code.

**Current status (supersedes earlier status):** Archive received and inspected. No new skins, GLB or runtime assets created; no credits spent.

## 14. V4 visual lock and incremental art workflow — December 28, 2026

Chris has approved the V4 digital prop look as the locked visual foundation. Keep a private immutable V4 source-art backup; future versions branch from it rather than replacing or restarting the model. V4 is the brighter, more defined material exploration with existing edge and recess contrast. Its four condition finishes remain independent of other cosmetic elements.

From V5 onward, refine small, nonfunctional visual details and support suitable interchangeable game accessories. Cosmetic mounting-area representations and control-like surface details are game-art elements only, not mechanical or fabrication specifications. Separate digital accessories and semantic virtual slots must remain independent of skins. Review each incremental version visually and check that movement and appearance remain consistent. Do not alter gameplay code or spend credits without separate authorization.

V4 private source artwork and previews have been produced; the original underlying source mesh and named animation actions were retained, with editable visual modifiers and procedural materials. No UV texture bake, runtime GLB export, verified accessory compatibility, or animation playback test has been completed. V4 approval is the visual baseline, not final runtime acceptance. Keep derived raw art private until the exact archive's license provenance is verified.

## 15. Completed art study archive (V1–V7)

See [Master Art Handoff](UNINVITED_DEAD_ART_MASTER_HANDOFF.md), [review gallery](../art-reference/weapons/prototype-history/README.md), and [source package notes](art-history/README.md). V4 remains the only explicitly locked visual version. V5–V7 explored separated cosmetic detail and accessory silhouettes; V7 is still a simplified prototype, not a final approved accessory set. Keep raw source archives and privately saved authoring packages out of public runtime paths until exact provenance review. No runtime weapon GLB, baked 2K textures, verified animation playback or runtime accessory compatibility has been completed during these passes. No weapon Meshy credits were spent. The archive includes seven review boards and the original material-swatch board, credited in the [provenance record](../../licenses/QUATERNIUS-ANIMATED-GUNS-PROVENANCE.md).
