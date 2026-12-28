# Archived source-package note — v1

Historical copy from the private art package. See the [master art handoff](../UNINVITED_DEAD_ART_MASTER_HANDOFF.md) for current decisions. Private source files listed here are not committed; the review gallery is in the repository.

---

# Uninvited Dead — Pistol Material Art V1

Private source-art handoff. The source is the user-supplied Quaternius Animated FPS Guns pack (June 2018). Original geometry and named actions were retained; only materials were changed. The original ZIP is not included.

## Contents
- `UD_pistol_skin_study_v1.blend` — edited Blender project, Maintained active, all four material sets retained.
- `UD_skin_palette_v1.json` — exact material slot mapping and PBR color/roughness/metallic values for all four finishes.
- `UD_material_swatch_preview.png` — isolated material samples, not a final model render.

## Art variants
- Maintained: charcoal, subtle color breakup, dark matte polymer.
- Weathered: dusty gray/olive, faded finish.
- Neglected: muted brown-gray discoloration and heavier surface breakup.
- Restored: restrained cool slate, cleaner and subdued.

In Blender, select the supplied digital model. Material Properties lists six existing slots. Maintained is assigned; the other variant materials are stored in the file and named UD_variant__originalSlot. Use the matching material in every slot for a consistent alternate appearance. Keep original source files intact.

## Limitations
The original model has no UVs. The material patterns use procedural Blender noise, roughness, and bump nodes; these are not 2K UV texture maps and do not automatically survive GLB export. The palette JSON provides baseline material values for later integration, not a functioning runtime skin system. Detailed surface wear would require a separate UV and baking pass. Animation action names and geometry signature were checked; animation playback and virtual accessory compatibility are not yet tested. No accessory models were added.

Source page identifies the pack as CC0, but the supplied archive includes no bundled license. Keep this derived file in private local intake pending source/version provenance review before public redistribution. No Meshy credits used.

Suggested local destination: assets-inbox/UD_skin_v1/
