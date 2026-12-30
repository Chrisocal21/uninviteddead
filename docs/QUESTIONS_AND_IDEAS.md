# Questions and Ideas

**From Chris and the Forge, Dec 28, 2026.** Checked against commit `f7649d3`. The branch `controller` (`7043b9c`) was looked at too.

**Nothing in here is approved to build.** It is everything that came up today, in one place, so Claude can look into it and say what works and when.

## Claude: how to use this

1. **Read it. Do not change any other file or any code yet.**
2. Check each idea against the code. Where this file is wrong, say so.
3. Give Chris a short table: the idea, does it work, how big is it (small, medium, large), and where it goes in our list.
4. Ask him the questions in Part 1 one at a time, only when an idea needs the answer.
5. Add things to the tracker after he says yes.

| Mark | Means |
|---|---|
| **Chris** | He said it. It is a decision. |
| Idea | The Forge's suggestion. Fine to change or drop. |

All numbers are guesses to tune by playing.

**Already in our list:** Parts 4 and 5 are Phase G and `GRAPHICS.md` on the branch `controller`. Do not add them twice. Where they differ, `GRAPHICS.md` wins. **The early game, Part 3, is not in our list yet.**

---

# Part 1: Questions

## For Chris

| # | Question | The Forge's lean | Needed for |
|---|---|---|---|
| Q1 | **Can they wake you while you sleep?** Today you can skip any night with the doors open. | Yes. Badly shut house, you wake up with one at the window. Well boarded, you mostly sleep through. | E5 |
| Q2 | **Should dying cost something?** Today you wake up with full health, your whole pack, food and water filled to half, and free rounds. Dying can be better than living. | Your bag stays where you fell, and you go get it | E5 |
| Q3 | Can you take over any house, or only some? | Any that opens. Start with nine more. | E6 |
| Q4 | How many boards on one door or window? | Three. One or two leave gaps. | E4 |
| Q5 | Should they see your light and your fire at night? | Yes. Turning it off becomes a real choice. | L1, E7 |
| Q6 | When is the early game over? | When you have held one house three nights in a row | E9 |
| Q7 | Is 5 by day and 8 to 12 at night right? The old plan said zero to four. | Keep what is there | E9 |
| Q8 | The countdown says "More dead" every nightfall. Is that what you want until the horde exists? | Yes | E9 |
| Q9 | What are the two heroes called? | Nora and Wes stand in until Chris says. | H.23 |
| Q10 | They go down, and you help them up, or they get up alone after 50 seconds. Good? | **Settled Dec 28, 2026:** they never die. The 50 seconds can still change. | E8 |
| Q11 | How much blood? A hit makes dark dust now. | Some, no gore, with an off switch | Later |
| Q12 | Which trader is first, and what do they want? | The clinic. Medicine for meat and crops. | 5.8 |
| Q13 | How many can play together? | Four | H.4 |
| Q14 | Where does the map grow first? | **Answered:** Rockport, Dec 29, 2026. Next is still open: Baker Lake or Marblemount. | M.4 |
| Q15 | Which buildings are permanent, for missions? | Open. Claude's advice: the clinic, the old bridge, the shop and the biggest public buildings. | 3.0d |

## Asked since, still open (Dec 30, 2026)

One at a time, when there is a moment. "Lean" is what Claude would do.

| # | Question | Lean | Needed for |
|---|---|---|---|
| Q16 | Is the darker look right? The woods and some rooms are quite dark at noon. | Keep it, with a little more light in the woods | M.5 |
| Q17 | Should building parts be harder to come by? Everything in Concrete together gives about 2,500 planks and 2,700 nails, and a small house takes 42 and 73. | Play first, then about half | H.36, [BALANCE.md](BALANCE.md) |
| Q18 | Should the dead also notice the lamps you put up? Goes with Q5. | Yes, and then curtains and boards hide the light | H.33 |
| Q19 | Do you always have your phone, or do you find it? | Always, as it is now | H.32 |
| Q20 | Does your companion get a phone too? | Not yet | H.32 |
| Q21 | Only swapping, or some kind of money? | Only swapping | 5.8 |
| Q22 | Is the fisherman the right trader for Rockport? | Yes | 5.9 |
| Q23 | Are three saves side by side enough? | Yes | H.34 |
| Q24 | The shotgun: short, or full length? | **Answered Dec 30, 2026:** the double barrel is a sawed-off with the bare minimum. The pump is the full length one. | H.1d |
| Q25 | Should the dead one with the face of a skull be rarer? | Yes | M.3c |
| Q26 | May notices and notes of other survivors hang in the world? | Yes, without telling the story | M.3 |

## For Claude, from the code

| # | Question |
|---|---|
| C1 | Can house doors work the way the trucks do, with `restand()` and `route.forget()`? Or is there a better way? |
| C2 | Can the player and the dead climb through windows with the climbing rules that exist? |
| C3 | What do nine more open houses cost in frame rate on Low? |
| C4 | What does one lamp cost on Low? What do three? |
| C5 | Can the game read the graphics chip's name in Chrome, Edge, Firefox and Safari? What does each one say? |
| C6 | How many of the dead can the laptop draw before it drops under 45 fps? |
| C7 | Which of our docs are out of date? A list is in Part 8. |

---

# Part 2: The order of the game

- **Chris:** the early game comes first. Survive the night, camp to survive, take over homes, board them up and use them for shelter.
- **Chris:** the maze is far late game. The player builds it by hand, anywhere on the map, from building materials.
- Idea: no set home base. Your home is whichever house you sleep in.
- Idea: phases 0, 1, 3, 4, 6 and 7 wait until then
- Idea: call it a survival game that grows into a tower defense game

---

# Part 3: The early game

**What the code does today:** no house door can shut. Windows have no glass and nobody can climb through them. Some windows are drawn with boards that are only paint. Sleeping skips the night, with full health, as long as none of the dead are close when you lie down.

**The one rule that ties it together (idea):** they only come for a house if they saw you, heard you or chased you there. Then they take an open way in if there is one. If not, they go for the weakest spot. The late game maze uses the same rule, so a boarded-up house teaches it.

### E1. Doors that shut
- Front and back doors open and shut with G. Shut, nothing gets through, sees through or shoots through.
- The companion uses them too. They are saved.

### E2. They break in
- A shut door lasts one of them about 20 seconds
- Two at one door or window at most. The rest look for another way.
- The banging brings others from about 40 m

### E3. Windows
- Every home has six. Four with glass, two broken, a different two in each house.
- Glass breaks in one hit, and **everybody hears it.** That is your alarm.
- They climb in slowly, about 2 seconds. Hit them while they do it.
- You can climb in and out too

### E4. Planks, nails and boards
- Pull planks off fences, pallets, crates and wooden furniture with a hammer
- A hammer is always in the house nearest to where you start. Others turn up in tool shelves and trunks.
- One board is 1 plank and 2 nails. Up to three on one door or window, about 20 seconds each.
- **One or two leave gaps:** you can see and shoot out, and they can see in. **Three block the view.**
- Mending costs a nail. Hammering is loud, so do it before dark.
- Night one takes 4 planks and 8 nails. A whole house takes 24 and 48, which is a good reason to bring the truck.

### E5. Sleep that can go wrong (needs Q1)

| Where you sleep | Chance they wake you, night one |
|---|---|
| A house with something open | You wake up with one in the room |
| A house, shut but not boarded | 1 in 2 |
| Broken windows and doors boarded | 1 in 5 |
| Boards on all eight | 1 in 20 |
| A bedroll in the woods | 1 in 2 |

- A little worse every night
- You always get at least 10 seconds before anything gives way
- Fight, nail up another board, or go out a window. Then lie down again. Twice a night at most.

### E6. Taking over a home
- Listen at the door. Knock, and whoever is inside comes to you. Zero to three, the first time only.
- Clear it, shut it, sleep there. It shows on the round map.
- The fridge, cupboards and drawers keep what you put in them
- Boards stay on any house, so you can keep a second one across town
- **71 more houses pass the interior rules in our tests,** on top of the 3 homes open now. Nobody has looked at them in the game. Nine to start with, spread over the map:

| Middle (x, z) | Where |
|---|---|
| 176, -174 | Over the bridge, on the hill. Two floors, so upstairs stays shut. |
| -305, 118 | West side of town |
| -331, 359 | By the open field, southwest |
| -81, 322 | Below the highway |
| 9, 412 | The south streets |
| 124, 578 | On its own, south |
| 102, 740 | The far south |
| 616, 375 | East of the river |
| 713, -311 | All alone in the northeast woods |

### E7. Camping
- Your own campfire: 6 branches and 2 fiber. Cook on it and see by it.
- Cans on a string round your bedroll: 2 fiber and 2 empty cans. It rattles, and you wake up before they reach you.

### E8. The companion on watch
- Wakes you in time, fights what gets in, shuts doors behind them

### E9. The first five nights
- The task line leads a new player through it: find a hammer, shut the doors, board the windows, sleep
- **The test:** somebody who is not Chris gets to day three without being told anything

**Best place to stop and play:** after E5, three nights in a row. Do you want a fourth?

### Already built in Chris's other games

| What | Where |
|---|---|
| Boarding up a doorway, and not sealing one of the dead inside the wall | Zombie Siege, `src/game/doors.ts` |
| A door that swings on its hinge | Least Concern, `game/src/building/structures.ts`, `buildDoorLeaf` |
| Planks, nails and a hammer as items | Least Concern, `game/src/survival/items.ts`, `crafting.ts` |
| Models for planks, a hammer and cans | Already here, `game/public/assets/props/` |

---

# Part 4: Graphics that tune themselves (already Phase G, task G.1)

**Chris:** when anyone opens the game, it should tune itself to their computer and browser.

**What the code does today:** everyone starts on Low, even on a gaming PC. `startQuality` and `AutoPick` in `land/render/quality.ts` do some of this but are switched off (`measure: false` in `main.ts`).

- **T1. Guess from the chip's name on the first visit.** Gaming card, High. Plain Apple M chip, Medium. Built-in chip like Chris's laptop, Low. Least Concern has this in `game/src/core/hardware.ts`, but it puts built-in Radeon chips on Medium, which is too slow here.
- **T2. Then measure while walking around,** and move one step at most, for next time. Never reload while somebody is playing.
- **T3. A setting picked by hand always wins**
- **T4. Do not use the 55 fps rule that is there.** It picks High for anything over 55 fps, even measured on Low. A laptop would jump to High and crawl.
- **T5. A clear message for people who cannot play,** before the download starts. Since Dec 30, 2026 browsers without WebGPU can play too (GRAPHICS.md, Browsers). Phones and tablets have no way to play it yet.

---

# Part 5: Light and looks (already Phase G, tasks G.2 and G.3)

**What the code does today:** campfires light the ground and you have a flashlight and headlights (Dec 29, 2026).

- **L1. A flashlight.** The model is already in `assets/items/`.
- **L2. Headlights** on the El Cajon
- **L3. Campfires that light the ground**
- **L4. A faint cone of light in fog,** like Zombie Siege's street lanterns
- **How:** two or three lamps for the whole game, made while loading and moved to where they are needed. Your flashlight and the headlights can be the same one. Never hide, add or remove one during play. `land/world/sky.ts` already found that this freezes the game for 2 to 4 seconds.

**Chris brought a list of 17 big-studio graphics techniques.** Most are already here.

| | Which |
|---|---|
| Already here | Realistic materials, tone mapping, color grade, bloom, real sky, light from the sky, sharp near shadows, height fog, less detail far away. The mirror on still water is here too, but this map has no lake. |
| Worth adding, High only | Soft dark corners (`GTAONode.js`), real light beams (`webgpu_volume_lighting`), reflections on wet roads (`SSRNode.js`, once there is rain) |
| Skip | Deferred rendering, live bounce light, motion blur, color fringing |

---

# Part 6: Late game, for when its time comes

- **The way-finding is half built.** `zombie/route.ts` already works round any spot on the map in half-meter squares. The maze needs it aimed at the thing they want, plus a second map where walls count but cost something.
- **Use two maps, not one.** In a small simulation, one map where walls just cost more made every one of them ignore an open door and go through the wall.
- **Building anywhere works.** There are dry, fairly flat places all over the map. Slopes are the hard part. Pieces will need a foundation that reaches the ground.
- **Least Concern's snap building** has the 3 m grid and the pieces. Only `structures.ts` there uses Rapier, which this game does not have.
- **Test the horde the cheap way first.** Add something like `?dead=24` to the address and press F9 on the laptop with 12, 24 and 40. Each one is its own animated model today, about 7,000 triangles.

---

# Part 7: Playing together, hosting and the name

- **Zombie Siege already has room codes for four players,** on Cloudflare (`server/worker.ts`)
- Idea: the host's computer runs the dead, and Cloudflare only passes messages. That is roughly 5 to 7 hours a day of one full room on the free plan.
- **Vercel's free plan** gives 100 GB of downloads a month, shared by all of Chris's sites. A first visit is about 27 MB, so about 3,700 new players a month. It is for projects that do not make money.
- **The name:** two searches found nothing called Uninvited Dead. *Uninvited* is a horror game from 1986. A real trademark check is still task 9.3.

---

# Part 8: Docs that look out of date

Only a list. Do not fix them unless Chris asks.

| File | Says | The code |
|---|---|---|
| `RULES.md` | Starts from Least Concern, uses Rapier | Starts from Open Most Days' land. No Rapier. |
| `PHASE_TRACKER.md` | Send changes through `ActionBus`. Task 0.1 says port 3002. | There is no `ActionBus`. The port is 3000. |
| `PHASE_TRACKER.md`, M.3b | Spare rounds never run out | They do |
| `DECISIONS.md` | Solo first. The land comes in at Phase 5. | Multiplayer is decided. The land is in. |
| `STYLE.md` and two art handoffs | A Midwest valley | Concrete, Washington |
| `GAME_DESIGN.md` | Zero to four stragglers | 5 by day, 8 to 12 at night |
| `BUILD_NOTES.md` | Not known if the land carries this game | It does |

---

# Part 9: Loose ideas

- The truck's radio could play Supplyline's music, which is made live by code
- Leave the back door open on purpose and wait in the hall with a shotgun
- Three boards or two: hide, or be able to shoot
- A house all alone in the woods, for somebody who wants quiet
