# Animations

What moves we own, what body can wear them, and the only ones still missing. Checked December 29, 2026, by reading every file and looking at every shared move on nine bodies.

**Rule: nothing is bought until it is on the "Still missing" list below and Chris has said yes to the price.**

## Where things are

| What | Where |
|---|---|
| The pack the game loads: 46 moves, 577 KB | `game/public/assets/animations/humanoid.glb` |
| The clips it is made from: 19 files, 82 clips, no bodies or pictures | `game/public/assets/animations/source/` |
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
- **The dead keep their own pack.** It works and is tuned. Only `feed` comes from the shared one.
- **To add a move:** put its clip in `source`, add one line to `MOVES` in `moves.py`, one to `clips.ts`, and one to `registry.json`. A test fails if one is forgotten.

## What we have

**In the shared pack:** idle, listen, talk, look, breath, walk, run, crouch, crouch_left, crouch_right, climb_left, climb_right, vault, carry, step_down, sit, rise, pick, plant, hoe, water, brow, stance, hit, kick, shove, die, die_back, die_front, and the blows: jab, cross, chop, hack, cut, cut_back, block. Since the ten of Dec 29: lie, get_up, warm, arms_folded, lean, beckon, point, bench, feed, crawl.

- **In use now:** idle, look, talk, listen, stance, hit, pick, vault, carry, kick, block, the six blows, rise, get_up, warm, arms_folded, point and feed.
- **Ready, waiting for something to use them:** the other 25.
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
| Knife, held blade down: across, back again, down from above | `cut`, `cut_back`, `chop` | Sword_Regular_A, Sword_Regular_B, Sword_Attack |
| Hatchet: down, then from the side | `chop`, `hack` | Sword_Attack, TreeChopping_Loop |
| Pistol, with the gun in the hand | `hack` | TreeChopping_Loop |
| Sawed-off or pump, brought round with both hands on it: back and legs only, the arms stay on the gun | `hack` | TreeChopping_Loop |
| Block, held | `block` | Sword_Block |
| Kick, from behind the block | `kick` | our own Simple_Kick |
| Shove with the free hand (the hit key, with a blade out) | `jab` | Punch_Jab |

- When each lands in the recording is in `BLOWS`, `player/moves.ts`. The recording is stretched so it lands just when the rules say. Your own view is worked out in `gun/swing.ts`.
- **Looked at and left out:** Melee_Hook (drops to one knee), our own Attack and Double_Combo_Attack (slow, both hands), Double_Blade_Spin, Sword_Shout and Flying_Fist_Kick (fantasy), and the bought pistol bash (rejected). The free KinemIQ pack (CC0) was fetched but not looked at closely.
- **Good and free, waiting for a use:** Idle_Shield_Break (a block that fails), Hit_Chest and Hit_Head, Push_Loop, OverhandThrow.
- **Still missing:** a true two-handed blow with the butt of a long gun. The one in the game is made by hand.

## Worked out in code. Do not buy

Walking and running in any direction, turning, stopping, sprinting, crouching, crawling, jumping, falling, landing, climbing up on a ledge, leaning, aiming, shooting, reloading, swinging a blade or hammer, bandaging, eating, drinking, kneeling to search, picking berries, pulling branches, opening and shutting, taking and putting down, filling, pouring, sowing, pulling a cord, helping somebody up, chopping a trunk with both hands, holding a flashlight, sitting in and driving a truck, and going down when killed. For the dead: the shuffle, beating on doors, shouldering, reaching through a gap, climbing through a window, and falling. For animals: grazing, looking up, and lying dead.

## Still missing

### The ten that were missing: made Dec 29, 2026

Chris had them made with Meshy, on the male hero. All ten were looked at on the trader and on one of the dead, and fit without stretching.

| Move | Name | In the game |
|---|---|---|
| Get up from lying on the back | `get_up` | Yes. The companion, after being helped up or coming round |
| Asleep on the back | `lie` | Not yet. Needs beds the companion can use |
| Working with both hands | `bench` | Not yet. For benches and engines. The hands are high: they need moving down to the bench |
| Arms folded | `arms_folded` | Yes. Heroes and companion standing about with free hands |
| Leaning on a wall | `lean` | Not yet. For the trader |
| Waving someone over | `beckon` | **No. It is a man on the telephone.** Still missing |
| Pointing | `point` | Yes. The companion points at the dead nobody has noticed, 9 to 32 m off. The hand is flat, not one finger |
| Sitting by a fire | `warm` | Yes. The companion sits down by a fire when it is quiet, and gets up when you leave or something comes |
| The dead: kneeling and eating | `feed` | Yes. They smell a dead animal from 34 m and kneel at it, until they see or hear you |
| The dead: crawling | `crawl` | Not yet. One down there needs its own reach, its own way through doors, and to be hit low |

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

The ten 13-bone townsfolk need new bones before they can use their hands. The trader does not: his own body (`people/trader.glb`) has all 52 and 11 anchors.
