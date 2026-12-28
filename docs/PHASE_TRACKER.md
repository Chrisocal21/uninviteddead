# Phase Tracker

*Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

The big picture is in [ROADMAP.md](ROADMAP.md). Tick boxes here only.

**Updated:** Dec 28, 2026
**Now:** 0.0 landing page is built and waiting for Chris to look at it. Next is 0.1.

**Tick a box only when it works in the game and Chris has seen it.** Phase 0 and 1 are written out in full. Later phases get written out when we reach them.

## Phase 0: Prove it in gray boxes

No new production art. No story. No valley. A flat test yard, gray shapes and one temporary damaging test trap. This phase answers the two questions that could kill the game.

### [ ] 0.0 Landing page
- **Who:** `[claude]`, added by Chris on Dec 28, 2026
- One plain page in `site/`, HTML and CSS only. Separate from the game. Not online.
- The top picture is a placeholder drawn in code until the key picture from `STYLE.md` is ready
- **Done when:** Chris has seen it and said yes

### [ ] 0.1 Copy the base
- **Who:** Claude Code
- Use the `game` folder from Least Concern (part C1) as the starting point. Leave the original alone.
- **Do not copy `assets-library`.** It is about 1 GB, and some of it has no written source.
- Before any public commit, inventory each copied asset and its exact source, applicable license/redistribution terms and attribution. Copy only verified assets; use gray placeholders for unverified ones. Do not assume a file is cleared merely because it is already in a PFS game.
- Keep `game/LICENSE` and `game/licenses`. Bring the matching lines from its `CREDITS.md` only for the files actually copied. If an asset cannot be verified, report it and leave it out.
- Change the displayed title to **Uninvited Dead**, the port to 3002, and every save key to a stable `uninvited-dead:` namespace. The list is in Part 6. Title availability is still pending; do not call it cleared.
- **Done when:** the verified copy runs and plays like the necessary Least Concern base, a save here does not show up there, and an asset inventory exists for the files brought over.

### [ ] 0.2 The test yard
- **Who:** Claude Code
- Add `?yard` to the address: a flat 120 m lot, no plants, free building, and a small panel to set day or night and spawn walkers
- Turn off raiders, the night guard, hollows and hunger in the yard
- **Done when:** Chris can stand in it and build walls with no cost

### [ ] 0.3 The crowd test
- **Who:** Claude Code sets it up, Chris runs it on the laptop
- Put 10, 24 and 40 walking bodies in the yard, each at its own point in the walk
- Draw them all together, the way Three.js example `webgpu_skinning_instancing_individual` does. See "Drawing a horde" in Part 6. Do not add them one by one.
- Use Chris's own `raider_a.glb` from Least Concern only after the asset audit in 0.1 verifies it. It is recorded as having a skeleton and a Walking clip at about 14,000 triangles, so make a 3,600 and a 1,100 copy and test with those. If verification fails, use an original test body or simple placeholder rig; do not copy an unverified file.
- Do not use the Drowned Shift bodies yet. Their file has no skeleton in it. See Part 6.
- **Done when:** three fps numbers are written in Part 6
- **If 24 is under 45 fps:** stop. Tell Chris. The backup plan is in Part 6.

### [ ] 0.4 The route brain
- **Who:** Claude Code
- Start from Zombie Siege's `navigation.ts` (part C2) and Popelyshche's two-map rule (part R1). Read "The route brain" in Part 6 first.
- Pure code, no drawing. Input: placed pieces and the generator. Output: where to step next, or which wall to hit.
- **Tests:** door open, sealed, one weak wall, a shut door, a hole appears mid-walk, a gap under 1 m, a chest in the hall, a very long maze, and a placement beyond the supported defense footprint
- **Done when:** all tests pass

### [ ] 0.5 The generator and the doormat
- **Who:** Claude Code
- A gray box for the generator. The mat, and the ordinary-route line on the ground from the mat to the generator, drawn from the real route map.
- The line updates when a wall is placed, removed, opened, closed or broken and the new map is ready. Show a predicted breach when there is no open route; never display stale routes as current.
- Alternate spawn-direction and Contractor previews are added only when those mechanics are introduced in their own phases.
- **Done when:** Chris can move a wall and watch the path change, and seal an entrance to see a breach prediction.

### [ ] 0.6 Gray horde
- **Who:** Claude Code
- Up to 24 walkers (or the cap approved after task 0.3) from one side walk the real route, bump shoulders without stacking up, and break a wall when sealed out
- Patience: after three genuine player-caused route reversals, they commit to breaking the nearest valid wall. Ordinary turns and crowd steering do not count.
- **Done when:** the last one reaches the generator, and nobody gets stuck

### [ ] 0.7 Is it fun?
- **Who:** Claude Code builds the minimal test trap, Chris plays the test
- Add a disposable gray damage tile or simple gray spike-board test. Use the real route; no production visuals, complex trap UI, power, guns or new content yet.
- Build three different mazes with the same test trap resources. Defend against the same horde, compare which design performs better, then adjust one corner or trap and try again. Seal one and watch the breach.
- The player should be able to see damage, surviving neighbors, and what got through. This is a gameplay test, not just a pathfinding demo.
- **Done when:** Chris wants to redesign the maze and replay it, or says what is missing. If it is not fun, stop; do not add the valley or polished content to disguise the problem.

### [ ] 0.8 Review
- **Who:** Codex
- Try to break the route brain: diagonal gaps, corners, pieces at different heights, a wall removed while they walk, repeated door reversals, stale preview maps, out-of-bounds defense pieces, saving in the middle
- **Done when:** real bugs are fixed and have tests

**Stop here.** Bring the fps numbers and Chris's answer back to the planning chat.

## Phase 1: One Open House

Still in the yard. Do not start until Phase 0 passes.

### [ ] 1.1 Hands and a pump shotgun
- Hands from part C3. Gun from part Z2. Reload and ammo rules from C4 and F1.
- **Done when:** ten shots feel good

### [ ] 1.2 Spike boards and fence wire
- They sit on the hall floor and never block the route
- **Done when:** a hall with both clearly does more than a hall with one

### [ ] 1.3 The nail turret
- Finds a target, turns, shoots, runs out of nails. Four targeting orders (part T1).
- **Done when:** Chris can hear and see what it is shooting at

### [ ] 1.4 The generator can lose
- They hit it. It stops. Turrets die. They turn on you.
- **Done when:** losing is clear, and the next morning still works

### [ ] 1.5 One night, start to finish
- Fog, siren, 12 of them, sunrise. Sizes and timing in one numbers file.
- Implement clear, survive-without-clear and failed-defense outcomes. The unspawned queue counts toward the scheduled horde; only full clears advance the tier. Test sunrise while enemies remain and early generator failure.
- Disable free test-yard construction for the actual one-night defense test, and give Chris a finite starting pool of materials and ammunition. No need for open-world scavenging yet.
- **Done when:** Chris plays it without touching the test panel and understands the outcome.

### [ ] 1.6 The morning after
- Pick up what they dropped. Fix walls with a hammer and required materials. Broken chests spill.
- Implement the baseline condition-based siege refund rule and prevent infinite wall restoration. Phase 3's later tools must inherit it.
- **Done when:** the mess is worth cleaning up, and rebuilding a damaged wall costs resources during an active siege.

### [ ] 1.7 Review
- **Who:** Codex
- Items never double and never vanish. Reload the page in the middle of a horde. Test full clear vs sunrise survival vs generator failure, queued enemies, and repeated dismantle/rebuild during an active siege.

**Stop here.** Play three nights in a row. Do you want a fourth?

## Phase 2: Real neighbors

- [ ] 2.1 Bring in the Drowned Shift bodies: build their skeleton from `rig.json` and their moves from `clips.bin`. See Part 6.
- [ ] 2.2 Redress them as people from this valley. See Part 5.
- [ ] 2.3 Walks, limps, runs, falls and getting back up, with feet that stay planted
- [ ] 2.4 Hits land where you aim, and it shows
- [ ] 2.5 The Jogger
- [ ] 2.6 The Contractor, going through walls, and its predicted breach overlay (distinct from the ordinary route)
- [ ] 2.7 Sounds that come from the right direction, and different ones for the hall and outside
- [ ] 2.8 Crowd test again on the laptop

## Phase 3: A builder worth the maze

- [ ] 3.1 Wall tiers: scrap wood, boards, sheet metal, block
- [ ] 3.2 Barn doors, gates, windows to shoot through
- [ ] 3.3 Catwalks, railings, stairs. The neighbors stay on the ground.
- [ ] 3.4 Row building
- [ ] 3.5 Nudge, and swap a piece in place
- [ ] 3.6 Full refund outside an Open House, condition-based siege refunds, and area dismantle; no bypass through swap, undo, nudge or batch actions
- [ ] 3.7 Save a layout and build it again

**Stop and look:** can Chris rebuild a whole hall in one minute?

## Phase 4: Power

- [ ] 4.1 Cables and reach
- [ ] 4.2 The panel and the breaker
- [ ] 4.3 Floodlight, and turrets that see less in fog
- [ ] 4.4 Shock floor
- [ ] 4.5 Sprinkler, and wet plus shock
- [ ] 4.6 Propane tank
- [ ] 4.7 Bigger generators and bigger hordes

## Phase 5: The valley

- [ ] 5.1 Put the Open Most Days land under this game. **The riskiest join in the project.** See Part 6.
- [ ] 5.2 Home: farmhouse, barn, flat ground, and the building rules on real terrain
- [ ] 5.3 Let it go wild: tall grass, dead crops, junk, fallen fence
- [ ] 5.4 The first building you can go in, with things to open
- [ ] 5.5 The rest of the places
- [ ] 5.6 The map
- [ ] 5.7 The roadside stand

**Stop and look:** is it worth leaving home?

## Phase 6: The five-day life

- [ ] 6.1 Calendar, radio warning, fog that builds during the day
- [ ] 6.2 Stragglers who see and hear
- [ ] 6.3 Fuel
- [ ] 6.4 Two and three directions, marked on the map and in the doormat route preview
- [ ] 6.5 Host one early; full-clear bonus only, restart the five-night clock
- [ ] 6.6 The first ten Open Houses, balanced by playing them

## Phase 7: More ways to be a bad host

- [ ] 7.1 Hay bale
- [ ] 7.2 Corn header
- [ ] 7.3 The one that screams
- [ ] 7.4 The one that climbs
- [ ] 7.5 The Landlord

## Phase 8: The El Cajon

- [ ] 8.1 Chris's own truck from Salvage Road, slimmed down
- [ ] 8.2 Haul scrap in the bed
- [ ] 8.3 The neighbors hear it

## Phase 9: Give it away

- [ ] 9.1 A credits page inside the game
- [ ] 9.2 Loading screen and a download size check
- [ ] 9.3 Final name and branding availability check before public release (Uninvited Dead is the chosen working title, not a cleared name)
- [ ] 9.4 Every model and sound has a source
- [ ] 9.5 A switch for less blood and fewer flashes
- [ ] 9.6 Live on Vercel, free for everyone

**Later, not now:** co-op. Zombie Siege already has room codes, so it is possible. Do not start it, but send every change through `ActionBus` so the door stays open.

## Handoff notes

- [claude to codex]
- [codex to claude]
