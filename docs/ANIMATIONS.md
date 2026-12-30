# Animations

What moves we own, what body can wear them, and the only ones still missing. Checked December 29, 2026, by reading every file and looking at every shared move on nine bodies.

**Rule: nothing is bought until it is on the "Still missing" list below and Chris has said yes to the price.**

## Where things are

| What | Where |
|---|---|
| The pack the game loads: 36 moves, 437 KB | `game/public/assets/animations/humanoid.glb` |
| The clips it is made from: 18 files, 72 clips, no bodies or pictures | `game/public/assets/animations/source/` |
| Where each clip came from, and which bodies have which bones | `game/public/assets/animations/registry.json` |
| The dead's own six moves, with their tuned strike and stagger | `game/public/assets/zombies/moves.glb` |
| Bakes the pack | `tools/assets/moves.py` |
| Takes the clips out of a body, and finds copies | `tools/assets/library.py` |
| Puts a move on a body | `game/src/body/mover.ts`, with the names in `clips.ts` |

The game never loads the source files.

## How it works

One set of moves, for everybody. The pack stores how far each bone turns, not where it ends up, so it fits long and short bodies. `mover.ts` knows four kinds of bones:

| Bones | Who | How well it works |
|---|---|---|
| 52, with fingers. The reference | Both heroes, fisherman | Good |
| 28, the same names without fingers | Farmhand, the first man, all four zombies | Good |
| 22, other names | Raider | Good |
| 13, one bone for the whole back, no hands | Hiker, mechanic, road worker, shopkeeper, clerk, butcher, smoker, two men, one woman | Seen on the mechanic. Standing, talking and walking are fine. **The sleeves are fixed to the body and stretch when the arms go up** |

- **In the game today:** both heroes (the companion is one of them) and the four zombies. No townsfolk, fisherman, farmhand or raider stands in the game yet, but they can now wear every move.
- **The dead keep their own pack.** It works and is tuned.
- **To add a move:** put its clip in `source`, add one line to `MOVES` in `moves.py`, one to `clips.ts`, and one to `registry.json`. A test fails if one is forgotten.

## What we have

**In the shared pack:** idle, listen, talk, look, breath, walk, run, crouch, crouch_left, crouch_right, climb_left, climb_right, vault, carry, step_down, sit, rise, pick, plant, hoe, water, brow, stance, hit, kick, shove, die, die_back, die_front, and the blows: jab, cross, chop, hack, cut, cut_back, block.

- **In use now:** idle, look, talk, listen, stance, hit, pick, vault, carry, kick, block and the six blows.
- **Ready, waiting for something to use them:** the other 20.
- `rise` starts sitting on the ground, leaning back on the hands. Backwards it is sitting down. Its first moment may also do for **lying back in the bathtub**.
- `step_down` is stepping off something 30 cm high, for the **bathtub** or a truck. Backwards it is stepping up.
- `climb_left` and `climb_right` are hanging from a wall and going sideways. They are not climbing up.
- `plant` and `water` are weak: small hand moves.

**In `source` but not in the pack:** bow, sword, pistol draw, walking and running while shooting, flying kick, two heavy swings, the wary `Idle_10`, the raider's six, the mechanic's four, and a rabbit's and a wolf's walk. The games' guns and blades are worked out in code.

**About the library ChatGPT recovered**
- Its 26 files hold 50 clips. Ten of the single files are copies of clips already in the fisherman and the farmhand, so one of each is kept.
- It did not know the male hero test file, which was only on Chris's computer: 28 more clips.
- The two clips with no name are `rise` and `step_down`.

## Blows (Dec 29, 2026): free ones first

All but the kick come from Quaternius's two free libraries (CC0). Nothing was bought.

| Hit | Move of the body | From |
|---|---|---|
| Knife: across, back again, straight in | `cut`, `cut_back`, `cross` | Sword_Regular_A, Sword_Regular_B, Punch_Cross |
| Hatchet: down, then from the side | `chop`, `hack` | Sword_Attack, TreeChopping_Loop |
| Pistol, with the gun in the hand | `hack` | TreeChopping_Loop |
| Shotgun: back and legs only, the arms stay on the gun | `cross` | Punch_Cross |
| Block, held | `block` | Sword_Block |
| Kick, from behind the block | `kick` | our own Simple_Kick |
| Shove with the free hand (the hit key, with a blade out) | `jab` | Punch_Jab |

- When each lands in the recording is in `BLOWS`, `player/moves.ts`. The recording is stretched so it lands just when the rules say. Your own view is worked out in `gun/swing.ts`.
- **Looked at and left out:** Melee_Hook (drops to one knee), our own Attack and Double_Combo_Attack (slow, both hands), Double_Blade_Spin, Sword_Shout and Flying_Fist_Kick (fantasy), and the bought pistol bash (rejected). The free KinemIQ pack (CC0) was fetched but not looked at closely.
- **Good and free, waiting for a use:** Idle_Shield_Break (a block that fails), Hit_Chest and Hit_Head, Push_Loop, OverhandThrow.
- **Still missing:** a true two-handed blow with the butt of a long gun. The one in the game is made by hand.

## Worked out in code. Do not buy

Walking and running in any direction, turning, stopping, sprinting, crouching, crawling, jumping, falling, landing, climbing up on a ledge, leaning, aiming, shooting, reloading, swinging a blade or hammer, bandaging, eating, drinking, kneeling to search, holding a flashlight, sitting in and driving a truck, and going down when killed. For the dead: the shuffle, beating on doors, shouldering, reaching through a gap, climbing through a window, and falling. For animals: grazing, looking up, and lying dead.

## Still missing

### Worth buying now: 10 clips

At the 3 credits a clip ChatGPT gave, that is about **30 credits**, not the 225 of the 75-clip batch.

| # | Move | Loop | Why |
|---|---|---|---|
| 1 | Get up from lying on the back | No | A companion who is helped up snaps upright today |
| 2 | Asleep, lying on the back or side | Yes | Beds and bedrolls for the companion |
| 3 | Standing, working with both hands at waist height | Yes | Benches, stove, sink, car engine, generator |
| 4 | Standing with arms folded | Yes | Traders and guards |
| 5 | Leaning on a wall or counter | Yes | Traders and townsfolk |
| 6 | Waving someone over | No | Meeting people, calling the companion |
| 7 | Pointing ahead | No | The companion showing you something |
| 8 | Sitting and warming hands at a fire | Yes | Campfires. `sit` is for a chair |
| 9 | The dead: kneeling and eating | Yes | They only stand or walk about today |
| 10 | The dead: crawling on the belly | Yes | One that lost its legs, or got up badly |

### Later, when the game has the thing itself

- Ladder: getting on, climbing up, getting off. There are no ladders yet.
- Casting, waiting and reeling in, for a companion who fishes.
- Swimming. You cannot swim yet.
- Pushing or dragging something heavy.
- A bite for the wolf and a charge for the boar. Meshy's moves may be for people only: ask first.

### Try for nothing first

- Bathtub: `step_down` backwards to get in, the start of `rise` to lie back, `step_down` to get out.
- Sitting down on a chair and standing up: a soft change between `idle` and `sit`.
- The dead getting up off the floor: number 1 above, slowed down.

### Not moves, but in the way

The ten 13-bone townsfolk need new bones before they can be traders who use their hands. Choose who the trader is first, and do that one only.

## To paste into ChatGPT

> The animation audit is done. Do not buy the 75-clip batch. We already own 63 clips, and most movement is worked out in code. Only these 10 are missing:
>
> 1. Get up from lying on the back, one time
> 2. Sleeping while lying on the back or side, loop
> 3. Standing and working with both hands at waist height, loop
> 4. Standing with arms folded, loop
> 5. Leaning on a wall or counter, loop
> 6. Waving someone over, one time
> 7. Pointing ahead, one time
> 8. Sitting on the ground by a fire, warming hands, loop
> 9. Zombie kneeling and eating off the ground, loop
> 10. Zombie crawling on its belly, loop, staying in place
>
> Before spending anything: find the best match for each in Meshy's animation library, and send me the names, the previews and the total credits. Leave out any without a good match. Do not swap in something close without telling me. Wait for my yes.
>
> When I say yes: put all 10 on ONE character that is already rigged with the 52 `mixamorig:` bones, such as the male hero. Do not rig or make a new character. No screaming. Loops must end where they start. Deliver one GLB with all the clips named after what they are, or one GLB per clip with no body and no textures if Meshy cannot put them together. Add a note with each Meshy task ID and the credits used. Put it in `assets-inbox`.
