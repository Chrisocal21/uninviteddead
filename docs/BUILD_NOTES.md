# Build Notes

*Part 6 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

**Read this before touching zombies, routes, building, saving or the land.**

## What is proven and what is not

| Question | Answer |
|---|---|
| Does the open door rule work? | **Yes, in a small simulation** on Dec 28, 2026. Not in a game yet. |
| Can the laptop draw a horde of 24? | **Not known.** That is task 0.3. |
| Is designing, defending and improving a maze fun in first person? | **Not known.** That is task 0.7 with a temporary damaging trap. |
| Will Open Most Days' land carry this game? | **Not known.** Both games use Three.js 0.186.1 and `WebGPURenderer`, which helps. |
| Were the free games played? | **No.** Their code and licenses were read. Nothing was run. |

## The laptop

Integrated AMD Radeon, WebGPU, 1536 x 776. The gaming PC runs almost anything, so it cannot be the judge.

**Always open the game at `localhost` or an https address.** Opened over the home network any other way, the browser turns WebGPU off. That already happened once with Least Concern.

| Measured by Chris | Result |
|---|---|
| Least Concern, Dec 26 | 55 to 64 fps. 44 to 52 at the harder setting. |
| Open Most Days on Low, Dec 27 | 66 average, slowest 1% was 26 |
| Open Most Days, walking people added the normal way | 0 people 56 fps, 10 more 42, 20 more 35, 40 more 26 |

**That last row is the biggest risk in this project.** Added the normal way, 40 people cut the speed by more than half.

### First numbers in this game

By Claude in a hidden Chrome on the laptop, Low, daytime by the old bridge, from tracker H.17. Most of them were wandering and out of view, so a horde in your face will be slower. This is not test 0.3.

| Bodies | Average fps |
|---|---|
| 12 | 53 to 61 |
| 24 | 51 to 55 |
| 40 | 40 to 46 |

Since Dec 29, 2026, bodies far off are posed every second or third frame, and those out of sight every third or sixth (`posing` in `zombie/gait.ts`). Measured the same day on the laptop by Claude: hidden Chrome, Low, 85% sharp, noon, the same spot, all of them in view within 13 m and after you, 7 seconds each, the 12 and 24 done twice.

| Bodies in view | Before (`main`) | With the fixes (`cooking`) |
|---|---|---|
| 0 | 50 | 55 |
| 12 | 48 and 49 | 54 and 54 |
| 24 | 45 and 40 | 53 and 53 |

The slowest 1% of frames was 20 to 27 fps in both. With nobody about they differ by 5 already, so part of the gain is chance; what 24 bodies cost went from about 7 fps to 2.

### Fill these in

| Test 0.3, laptop | Average fps | Slowest 1% |
|---|---|---|
| Yard, nobody | | |
| 10 bodies | | |
| 24 bodies | | |
| 40 bodies | | |

## Drawing a horde

**Do not make each neighbor its own animated model.** That is what the slow test did.

- Follow Three.js r186 example `webgpu_skinning_instancing_individual`. It poses the whole crowd on the graphics card and draws each body type in one go, with each one at its own point in the animation. It is our exact version and our renderer. It needs real WebGPU, with no fallback.
- Drowned Shift does the same job its own way in `src/zombies/view.ts`. **That code will not run here.** It is written for the older renderer. Take its models, its animation data and its ideas.
- Its six bodies each come at about 10,000, 3,600 and 1,100 triangles. Use the big one only for the few right in front of you.
- **Its `bodies.glb` has bone weights but no skeleton and no animations inside.** Those are in `rig.json` and `clips.bin`. Someone has to write a small converter in Phase 2. Read `tools/zombies/` and `src/zombies/motion.ts` there first.
- Far ones can update their pose every second or third frame
- One shadow for the crowd near the light, not one each. Try simple blob shadows first.
- Dead ones turn into a still shape after a few seconds

**If 24 is too slow:** cap the laptop at 16, use only the two smaller bodies, and make them tougher instead of more.

**Budget to aim for in a horde:** under 800,000 triangles and 200 draw calls. That is a guess from Least Concern's tests. F9 decides.

## The route brain

### Use two maps, not one

This was tested, and it matters.

- **Map 1:** only open ground counts
- **Map 2:** walls count too, at a cost based on how strong they are
- If map 1 reaches the generator from where a neighbor stands, use map 1. If not, use map 2 and hit the first wall on the way.

**The shortcut that breaks the game:** one map where walls just cost more. In the test, every neighbor ignored a 145 m maze with the door wide open and went straight through the outer wall. The longer your maze, the worse it gets.

| Test | Result |
|---|---|
| Door open, four starting sides | All walk in. 145 to 170 m. |
| Sealed, equal walls | Each picks a nearby wall |
| Sealed, one weak wall on the west | All four sides go for the weak one |
| Sealed with a weak door | All go for the door |
| Hole in the west wall | All use the hole. 103 to 137 m. |
| One map instead of two | **Fails.** All break in with the door open. |

### How to build it

**Planned, for the generator maze.** What the game has today is `game/src/zombie/route.ts`: one map to the player, a part of it worked out each frame, no Web Worker. Which way in they take is `choose` in `game/src/world/ways.ts`.

- Start from Zombie Siege's `src/game/navigation.ts`. It is ours, it already uses half-meter squares, it does not cut corners, and it has three slightly different routes so they do not walk in one line.
- Popelyshche's `js/world.js` has the two-map choice in a few lines. Look for `Flow.open` and `Flow.dist`.
- **Change one thing from Zombie Siege.** It rebuilds four times a second because the players move. Our generator does not. **Rebuild only when a piece is placed, removed, opened or broken.**
- One rebuild of both maps took about 19 ms on a cloud computer for a 96 m square. On the laptop that would be a visible hitch, so do it in a Web Worker and keep using the old map until the new one is ready.
- Outside the 96 m square, they simply walk toward the base and around big things
- Keep it on the ground. Upper floors are for the player. If we ever need them upstairs, use navcat (part R2).
- The Contractor uses map 2 when the open way is more than three times the straight way
- The doormat line reads the same map. Never write a second version of the path code. Render the normal route from the mat, mark predicted breaches when sealed, and add distinct Contractor and approach-direction previews only in their planned phases.
- Version worker results; do not publish an old route as current after a more recent edit. Keep the active defense footprint within the supported route map until a larger map is explicitly implemented.

## Building and damage

**In this game:**

| File | What to know |
|---|---|
| `game/src/build/pieces.ts` | The pieces, what they cost, where they fit and what holds them up |
| `game/src/build/siege.ts` | How much each takes, refunds, mending, and the rooms and ways in |
| `game/src/world/ways.ts` | Doors, windows and boards of the older houses, and which way in the dead choose |
| `game/src/life/raid.ts` | The horde every fifth night, and its tier |
| `game/src/zombie/horde.ts` | Their bodies and how they move |
| `game/src/save/save.ts` | The save |

**In Least Concern, for reference only.** None of these files are in this game. Checked in Least Concern at commit `f1d23b3`. If the code disagrees with this file, the code wins. Tell Chris.

| File | What to know |
|---|---|
| `src/building/pieces.ts` | Sizes, costs and `STRUCTURE_HP`. Grid is 3 m, walls are 2.6 m. Split rules from looks. |
| `src/building/placement.ts` | The snapping. Add to it. Do not replace it. |
| `src/building/structures.ts` | Placed pieces, colliders, nearest structure |
| `src/core/actions.ts` | `DAMAGE_STRUCTURE`, `REPAIR_STRUCTURE`, `DEMOLISH` already exist. **Today a broken chest deletes what was in it.** Change that first. |
| `src/core/GameState.ts` | `RAID_NIGHT_INTERVAL` is already 5 |
| `src/enemies/raiders.ts` | Today's raid: up to 4 people who walk straight at the base. Keep the timing ideas. Replace the walking. |
| `src/dev/benchmark.ts` | The F9 speed test. Add a horde spot to it. |

## Saves

**In this game:** one save, key `uninvited-dead:save`, and the one before it. Made at bedrolls and beds, when you change towns, and by the game itself at nightfall before a horde and again when that horde is over. In between nothing can be saved, so closing the page takes you back to nightfall, where you stood.

The names below are Least Concern's, kept for reference. Nothing here uses them:

| File | Key today |
|---|---|
| `src/save/persistence.ts` | `island-survival:save:` and `island-survival:active-slot` |
| `src/core/settings.ts` | `island-survival:settings` |
| `src/core/hardware.ts` | `least-concern:hardware-tier` |
| `src/core/quality.ts` | `least-concern:auto-quality` |

- Use a stable `uninvited-dead:` prefix for each renamed key; do not change it when changing the displayed title later.
- Save the day of the last Open House, how many you have hosted, successful clears / current horde tier, and what is broken. Track survival and failed defense separately from a clear.
- If the page closes during a horde, load back to sunset that day. Never save a half-finished horde. Restore the matching pre-siege inventory and state atomically so a reload cannot duplicate loot, fuel, refunds, rewards or clear progression.

## The land, Phase 5

- Open Most Days' land is in `game/src/land`, with roads and places in `game/src/world/plan.ts`. It answers `heightAt` for any spot.
- **It makes its own renderer and scene. So does Least Concern.** Pick one and tell Chris in plain words.
- Least Concern walks on Rapier physics. That land does not use Rapier. The ground has to be handed to Rapier as a height grid near the player.
- Copy `plan.ts` as a starting point, then take the farm business out. Do not design a new valley.
- Building needs flat ground. Level a big lot at Home in the layout file, the way that game levels its roads.
- If it is too slow with a horde, keep Least Concern's own ground and shape it into the valley

## Shaders

Our renderer does not run the old way of patching materials: `onBeforeCompile`, `ShaderMaterial`, or GLSL text.

| Uses the old way | So |
|---|---|
| Drowned Shift, Dead Tide, Yose Guardian, Popelyshche, Dead Signal, Zombie Siege, Salvage Road | Take rules, numbers, models and sounds. Never the graphics code. |
| Least Concern, Open Most Days, navcat's demos | Same renderer as ours |

## Three.js 0.186.1: traps we fell into

Added Dec 30, 2026. Look here first when something is black, missing or slow.

- **Numbers kept in 8 or 16 bits** need `normalized: true` on their attribute. Without it, and with `Float16BufferAttribute`, they arrive wrong.
- **A real lamp is only ever moved and turned up or down in play.** Adding one or taking one away makes every shader again, and the game stops for seconds.
- **After moving a copy** in an `InstancedMesh`, set `instanceMatrix.needsUpdate = true`. After changing a picture or a list in place, set `needsUpdate` too.
- **Shaders made one after the other are slow.** `compileTogether` makes them side by side.
- **`THREE.LineLoop` is not drawn.** Close the line yourself.
- **Shadows are drawn from the back sides** of one-sided walls. In a hollow house the glass has to throw a shadow too, or the sun shines in on one side and out on the other.
- **A mesh that only throws a shadow** (`land/world/shade.ts`) has no normals. Whatever goes through all meshes, like the small map, must leave it out.
- **One frame with a camera at "not a number"** turns the picture black for good, because each frame is mixed with the one before.
- **Browsers without WebGPU** hand pictures back with the bottom row first, and have no compute shaders. See [GRAPHICS.md](GRAPHICS.md), Browsers.
- **Measure a finished build** (`pnpm build`, `pnpm preview`), not the copy you work on. That one loads and runs a good deal slower.

## Other traps

- **Yose Guardian has .exe files in it.** Do not run them. We only read its code.
- Yose Guardian and Popelyshche have comments in Korean and Ukrainian. Translate what you keep.
- Drowned Shift's readme asks anyone who makes their own game **out of** it to keep its "Built by Mergestorm" line. We only take parts, so credit Margin Systems by name in the credits instead.
- Floor traps and wall turrets must not count as walls, or the route changes when you place one
- Two neighbors breaking the same wall should not hit at the same instant. Stagger them.
