# Game Design

*Parts 1 and 2 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

## Part 1: Picture It

It is your third Open House. You have been in the diner across the highway pulling copper out of the walls, and the light is going orange, so you head home.

Home is an old farmhouse in a valley with nobody left in it. Around it is the thing you built: board walls, sheet metal, barn doors, one long hall folded back and forth on itself. There is exactly one way in. In front of it you put down a doormat. It says WIPE YOUR FEET.

You pull the cord on the generator. It coughs and catches. The floodlight over the door comes on, the turrets twitch awake, and somewhere out in the fog, everything that used to live here turns its head.

You climb the stairs to the catwalk over your own maze and wait.

The first one comes up the driveway. Work boots, feed store cap, one arm not doing much. It does not touch your wall. It walks along it, slowly, until it finds the door. It steps on the mat. It goes in.

There are twenty-nine more behind it.

You watch them take the first turn. The nail turret starts. You planned for this. You did not plan for the big one in the hard hat, who stops, looks at your wall, and walks straight through it.

**In the morning** the fog is gone. The halls are a mess. You pick up what they were carrying, nail the wall back together, and look at that corner where they bunched up. You could put something there.

---

## Part 2: The Game

**In one line:** explore by day, build a maze around your generator, and when you start the lure tower, watch the dead of the whole town try to get to it.

**The feeling:** you are the host. It is your house, your rules, and your floor plan.

**The tone rule:** the world is played straight. The signs are funny. The zombies are never a joke when you are in a hall with one. Your companion may joke, dumb jokes too, but only when all is quiet (Chris, Dec 30, 2026).

## The loop

| When | What you do |
|---|---|
| Days 1 to 4 | Explore, scavenge, haul it home, build. A few stragglers at night. |
| When you are ready | You start the lure tower (below). One tank is the whole fight |
| Until that is built: night 5 | **Open House.** The horde comes, as in the game today |
| The morning after | Pick up what they dropped, fix, rethink the maze |

## The lure tower: our tower defense (Chris, evening of Jan 1, 2027)

**No horde nights.** Chris: "I don't want to do horde nights. I want to do tower defense. So those are rare in these games." What comes instead is this tower, and the events that happen on the map by themselves ([WORLD_EVENTS.md](WORLD_EVENTS.md)).

1. You build a **tripod** (3 sticks and 1 rope, in the first crafts already) and put the **mower motor** on top
2. You fill it up and start it. It is loud, and **the dead go for the noise,** not for you
3. **One tank is the whole fight.** You don't refill it. When it runs dry and the motor is still standing, you have made it
4. **They can break it.** If nobody pays attention, they stand there until it is broken, and then you build a new one
5. What you build around it is the tower defense: the place, the walls, the traps

- [ ] **Chris:** in every town the trader asks for it. It is how they get rid of the dead in their town, and there is something in it for you
- [ ] **Chris: afterwards the town is quiet.** The day after there is nobody. The next day one or two. Then clearly more every day. **Idea:** full again after about a week
- [ ] **Chris: and the animals come back.** You see the difference: three deer where there was one. **Yes:** they get fewer again as the dead return, so the animals tell you how long you still have
- [ ] **Idea:** the birds go quiet before a lot of the dead gather. No message and no meter

**To settle before anybody builds it:**

- What becomes of the house they walk through, with the open door and the generator as its heart? Claude's suggestion: it stays, and the motor is what stands in the middle of it
- The fifth-night horde is in the game today. Claude's suggestion: it stays until the tower works, then it goes
- [DEMO.md](DEMO.md) needs another ending, for example the first lure tower

**Everything below this line about the generator, Open House and the fifth night is what the game does today.** It stays until the tower works.

## The generator

It sits in the middle of your base and everything is about it.

- It powers turrets, lights and electric traps
- Its noise and light are what they come for. They walk to **it**, not to you.
- They still go for you if you get close, so you can bait them
- It never moves during a horde, so every maze has an end point
- **Bigger generator, more power, bigger horde.** That is your choice to make.

| Generator | Power | Horde size |
|---|---|---|
| Portable | 6 | Normal |
| Farm unit | 12 | A quarter bigger |
| Trailer unit | 20 | Half again bigger |

**Cables have to reach.** Things connect within 6 m of a cable, and cables connect within 8 m of each other.

**Pull too much and the breaker trips.** Everything goes dark until you get to the panel and flip it. In the middle of a horde, that is a great bad moment.

**Fuel:** one can runs a normal night. An Open House burns two. That is the reason you have to leave home.

## The one rule that makes it work

**If there is an open way to the generator, ordinary neighbors (including Joggers) take it. They only break walls when there is not.**

The only exceptions are Patience after repeated player-caused reroutes, and the Contractor's long-route breach rule. These exceptions are deliberate, tested and explained to the player; they are not permission for other enemies to ignore an open route.

| Your base | What they do |
|---|---|
| The door is open | Ordinary neighbors walk in and follow the halls, however long they are; the two named exceptions still apply |
| You sealed everything | Go for the easiest wall to break. A shut door counts as a weak wall. |
| A wall gets broken | The hole is now a way in, and they all find out |

Tested in a small simulation on Dec 28, 2026. See Part 6 for what that proved and what it did not.

### The doormat

You put the doormat marked **WIPE YOUR FEET** in front of the way in. It does one job, and it is the most useful thing in the game: **it previews an ordinary neighbor's route from that entrance to the generator, using the real route brain.**

- Move a wall, and the line updates when the new route map is ready
- No open way in, and the mat tells you so and marks a predicted breach point from that entrance
- When multiple approaching directions are introduced in Phase 6, distinguish alternate entry routes instead of pretending every enemy will follow the mat
- When the Contractor is introduced in Phase 2, distinguish its potential breach points from the ordinary route; Patience and unexpected live changes can also change the result
- It is only a guide. The real way in is whatever is open. Do not promise a single pixel-perfect route for every enemy or spawn direction.

### One tested base

One square is 3 m. M is the mat, G is the generator.

```
+---+---+---+---+---+---+---+
|             s             |
+   +---+---+---+---+---+   +
|   | N           w   N | s |
+   +   +---+---+---+   +   +
| w |   |           |   |   |
+   +   +           +   +   +
|   | e |     G     |   | w |
+   +   +           +   +   +
|   |   |           | s |   |
+   +   +           +   +   +
| s |               |   |   |
+   +---+---+---+---+   +   +
|     e           e     | M |
+---+---+---+---+---+---+   +
```

s = spike boards, w = fence wire, e = shock floor, N = nail turret up on the wall.

The generator is about 45 m from where they start. In this base they walk about 145 to 170 m to reach it.

### Stopping the cheap tricks

| Trick | Answer |
|---|---|
| Open and shut a door so they turn around forever | **Patience.** After three genuine player-caused route reversals, a neighbor commits to breaking the nearest valid wall. Do not count steering corrections, crowd avoidance or ordinary turns. |
| Leave a gap too small for them | Anything under 1 m wide counts as shut |
| Block the hall with a chest | Any solid thing on the hall floor counts as a wall. Turrets sit up on walls, so they never block. |
| Put the generator on the second floor | First version: it only goes on the ground |
| Stand on the roof all night | That is allowed. They want the generator, and the catwalk is the best seat in the house. |
| Build nothing and just shoot | It may work on the first one; tune later waves so the maze matters. |
| Make a very long maze and wait out the clock | Surviving until sunrise is not the same as clearing the horde. A surviving but uncleared night does not advance the wave or grant the full clear rewards. |
| Repeatedly dismantle and replace a damaged wall for free | During an Open House, refunds cannot exceed the piece's remaining condition. Replacements and repairs cost resources. |

## The neighbors

That is what everyone calls them. They lived here. They are dressed for whatever they were doing.

**First version, three kinds**

| Kind | Looks like | What it changes |
|---|---|---|
| **Neighbor** | Farm clothes, diner apron, mail carrier, road crew | Walks the maze. The steady crowd. |
| **Jogger** | Running clothes, one shoe | Fast and thin. Gets through slow traps. |
| **Contractor** | Hard hat, tool belt, huge | **Goes through walls** when your maze is much longer than the straight way. Starts on the third Open House. |

The Contractor is why one perfect maze never lasts forever.

**Later:** one that screams and calls more, one that climbs, and a boss every fifth Open House called the Landlord.

## Open House

- **On its way out:** it stays only until the lure tower works.
- Every fifth night, once you have a generator. The day is always on your calendar.
- Fog comes in at dusk. A siren goes one minute before.
- They come from one direction at first, then two, then three. The map marks where.
- It ends when the entire scheduled horde is down, including any waiting out in the fog, or at sunrise
- **Clear:** all scheduled neighbors are defeated before sunrise and the generator never fell. Award the full clear rewards and advance to the next horde size.
- **Survive:** sunrise arrives, the generator is still working, but scheduled neighbors remain. End the siege without full clear rewards or wave advancement. Defeated enemies still drop their normal loot; do not award rewards for unspawned or surviving neighbors.
- **Failed defense:** the generator falls. The failure rules below apply even if the player survives the rest of the night. The next Open House stays at the same tier.
- **Host one early:** hold the crank on the generator any night. Same size as the next one was going to be; better pickings only for a successful clear. Then the five nights start over.
- Keep the existing horde-size table, but interpret it as progression tiers rather than simply nights hosted. Tune reward amounts through play, never by adding an unrelated grind.

**Starting sizes. All of these are guesses to tune.**

| Horde tier | Total |
|---|---|
| 1st | 12 |
| 2nd | 20 |
| 3rd | 30 |
| 4th | 42 |
| 5th | 56 |

They do not all stand up at once. **At most 24 at a time on the laptop, 40 on a strong PC.** The rest wait out in the fog and walk in as others fall. Task 0.3 decides the real number.

**Other nights:** zero to four stragglers. They wander, and they look for you if they see or hear you. They never come as a siege.

## If you lose

They reach the generator and stop it. Then:

- Lights out. Turrets and electric traps die. They come for you now.
- Hold on until sunrise, or run
- In the morning the generator needs parts to run again
- Broken walls stay broken until you fix them. **What was in a broken chest is on the floor, not gone.**
- The next Open House is the same size, not bigger. Surviving without clearing also keeps the same tier; only a successful clear advances it.

If you go down, you wake up in your bed and your bag is where you fell. With a friend in the game you lie there for 45 seconds first, and they can help you up. Nothing is lost for good.

## Traps

**The idea that makes this ours: every trap is made from something you would find on a farm or in a garage.** No sci-fi, no military base.

| Trap | Made from | Power | What it does | Phase |
|---|---|---|---|---|
| Spike boards | Planks and nails | 0 | Hurts whoever steps on it. Wears out. | 1 |
| Fence wire | Barbed wire and posts | 0 | Slows them way down | 1 |
| Nail turret | Air compressor and a framing nailer | 2 | Shoots nails. Needs nails. | 1 |
| Floodlight | Barn light | 1 | Turrets only see half as far in fog. This fixes it. | 4 |
| Shock floor | Electric fence charger and sheet metal | 3 | Stuns and hurts everyone on it | 4 |
| Sprinkler | Field sprinkler | 1 | Soaks them. **Wet ones take double from a shock floor.** | 4 |
| Propane tank | A propane tank | 0 | You shoot it. Once. | 4 |
| Hay bale | A round bale on a ramp | 0 | Pull the rope, it rolls down the hall | 7 |
| Corn header | The front of a harvester | 6 | The end of the hall. You do not want to be near it. | 7 |

Until Phase 4, the nail turret only needs the generator running. Cables and power limits come later.

**Traps should work together.** Wire holds them on the shock floor. Water makes it worse. That is the fun of building.

**Turret orders:** each turret can go for the first in line, the nearest, the strongest or the weakest.

## Building

- Snap building on a 3 m grid, as in Least Concern
- **One kit for everything (Chris, Dec 29, 2026):** the town's houses are made of the same pieces and textures as yours. You make yours your own with material and paint.
- The dead beat on doors, windows, walls and footings. What a wall held up falls with it
- Some buildings are permanent, for missions later
- Walls get better: scrap wood, then boards, then sheet metal, then block
- **Catwalks** over your own halls, with railings and stairs. This is where you fight from.
- Barn doors, gates, windows you can shoot through
- Row building, nudge and full refunds outside an active Open House, so changing the maze is quick
- Fix a wall by hitting it with a hammer and paying the required repair materials
- You can build while a horde is on, but it costs the same and they do not wait
- During an active Open House, a dismantled piece refunds no more than its original material cost multiplied by its remaining health fraction, rounded down for each material. Undo, swap, row and area dismantle must not bypass this. Never restore damaged health by nudging a piece or create materials by dismantling and rebuilding it.
- Restrict the buildable defense footprint to the supported route-map area in the early version; show invalid placement at the boundary rather than letting a wall silently fall outside navigation.

## The valley

One valley, about 1.6 km across. It is the same kind of place as Open Most Days, a few bad years later. Nobody mowed anything.

| Place | What you go there for |
|---|---|
| Home | A farmhouse, a barn, flat ground to build on |
| The diner | Propane, copper, sheet metal |
| The supermarket | Batteries, shelving, carts. Never empty of neighbors. |
| The fire station | The siren, axes, the trailer generator |
| The houses | Nails, tools, small stuff, and whoever lived there |
| Farms and sheds | Fence chargers, sprinklers, compressors, fuel |
| The highway | Wrecks. Fuel and scrap. |

- First person, on foot at first. A truck later.
- Buildings you can go in, with things to open. Start with one, then add more.
- **One quiet joke:** an old roadside stand by the highway. The sign still says OPEN MOST DAYS.

## Guns

You are part of the defense, not the whole defense.

- Pump shotgun, lever rifle, service pistol, machete, and a hammer
- Bullets are scarce enough that the maze matters
- Loud. Shooting out in the valley brings stragglers.

## Never

- Paying for anything, ads, or an account
- Losing your whole base to one bad night
- Zombies that ignore an open door for no reason. If they do it, it is a bug.
- Jokes in the hallway
