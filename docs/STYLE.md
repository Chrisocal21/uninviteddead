# The Look

*Part 5 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

**In one line:** real-world shapes, worn natural materials, low light, fog, and one warm bulb over the door.

It has to look like it belongs next to Chris's other games.

## The bar to hit

| Picture or model | Where |
|---|---|
| Realistic zombies in first person | Drowned Shift, `cover.jpg` |
| The land, the light and the aged farm buildings | Open Most Days, run it |
| Worn cabins and a real base | Least Concern, run it |
| Rust and old paint | Salvage Road, `src/render/rust.ts`, and Project Baja, `assets/mockups/` |

**Never:** cartoon, low-poly, neon, glowing zombie eyes, sci-fi panels, clean new anything.

## First job for Claude: scan the look

Before any art task, open these and write a one-page `docs/STYLE_SCAN.md`: colors, how worn things are, light at dusk, fog, texture sizes, triangle counts. Use what is there. Do not invent a new style.

| Repo | Look at |
|---|---|
| Open Most Days | `docs/LOOK.md`, `docs/GRAPHICS.md`, `game/src/land/render/`, `game/public/assets/buildings/` |
| Least Concern | `game/src/core/daynight.ts`, `game/src/building/pieceModels.ts`, `game/public/assets/models/` |
| Zombie Siege | `docs/VISUAL_POLISH.md`, `src/render/effects.ts`, `src/render/meleeWeapons.ts` |
| Salvage Road | `src/render/rust.ts` |
| Project Baja | `assets/mockups/`, `docs/GLB_INVENTORY.md` |

## Turning the drowned into neighbors

The Drowned Shift bodies are cannery workers pulled out of the sea. Ours are farm people.

- Turn off the `weed` piece in `outfits.ts`, and leave out the diver, the ropes, the barnacles and the wet look
- Dry, dusty skin and clothes. Mud on the boots, not water.
- Keep the work suits, caps, boots, aprons and coats. Recolor them: denim, canvas tan, flannel red, road crew orange.
- Zombie Siege has a good idea to copy in spirit: `LOOKS` in `src/render/zombies.ts` dresses each one for the place it came from

## Light and fog

- Late afternoon most of the time, like Open Most Days
- An Open House is dark blue with fog. The floodlight over the door is the warm thing in the picture.
- **The fog is also a speed trick.** It hides the far land, so we stop drawing it, and that pays for the horde.

## Building pieces

- Scrap wood: mismatched boards, bent nails, one painted door used as a wall
- Sheet metal: dull gray, rust running down, never shiny
- Block: chipped, patched, a bit crooked
- Signs are hand painted. No fonts that look like a computer made them.

## For ChatGPT: art prompts

Paste this first, then ask for one picture at a time.

> Uninvited Dead is a first-person zombie tower defense game in an abandoned Midwest valley. Real proportions, worn wood, rusted sheet metal, faded paint, fog, one warm floodlight against a dark blue evening. Serious and grounded. The only humor is on hand-painted signs. No cartoon, no neon, no glowing eyes, no sci-fi, no real brands, no emojis. Colors: fog blue #3A4653, barn red #7A2E2A, faded cream #E5DDD0, galvanized gray #8E9290, floodlight amber #E2A04A, mud #4A3A2B.

1. **The key picture.** Standing on a plank catwalk at dusk, looking down into a homemade maze of board and sheet metal walls. Fog. A line of figures in farm clothes coming up the driveway toward one open door with a floodlight over it and a doormat in front.
2. **The doormat.** Worn bristle mat, straight down, words WIPE YOUR FEET half rubbed off
3. **The logo.** Original, restrained UNINVITED DEAD wordmark. The worn doormat and the open doorway can inspire the visual motif, but the words on the in-world mat remain WIPE YOUR FEET. The game title is not a joke.
4. **Trap sheet.** Nail turret, shock floor and sprinkler, built from garage and farm junk. Front and side views.
5. **Three neighbors.** Farm worker, jogger, contractor. Standing, tired, front view, no gore.
6. **Signs.** NO SOLICITING. BEWARE OF DOG with the dog part crossed out. BACK DOOR CLOSED, USE FRONT.

Concept pictures never go into the game itself. Approved ones go in `docs/art-reference/`.

## Approved 2037 world and HUD reference (Dec 28, 2026)

Chris approved the 2019 fictional outbreak origin, 2037 present day, revised objective HUD and realistic miniature-terrain minimap direction. See [World Art & HUD Bible](handoffs/UNINVITED_DEAD_WORLD_HUD_ART_HANDOFF.md) and the [approved concept](art-reference/hud/ud_hud_v1.png). The concept is documentation, not a runtime asset or an exact level. Follow the live phase tracker before implementation.

See also [Weapon Asset Research](handoffs/UNINVITED_DEAD_WEAPON_ASSET_RESEARCH_HANDOFF.md) for the licensed asset research, and [art reference index](art-reference/README.md) for the original character references.

## Master art index (Dec 28, 2026)

See [Master Art Handoff](handoffs/UNINVITED_DEAD_ART_MASTER_HANDOFF.md) for the approved world/HUD and character concepts, character production records, approved weapon V4 appearance and archived V1–V7 prototype reviews. The phase tracker stays authoritative; art handoffs are not implementation tasks.
