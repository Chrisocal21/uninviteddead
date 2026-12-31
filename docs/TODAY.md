# Today: Dec 31, 2026

*Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md). Written by the chat at 7:30 AM from what Chris said on the phone this morning.*

**8:30 AM to 11:30 AM.** Chris is at work and is not playing today. He looks at pictures and says yes or no.

> **New at 10:29 AM: Chris leaves early, and the laptop stops at 11:30 AM** (it was 1:15 PM). After that it is closed, so what is not pushed by then is out of reach.
>
> - **11:05 AM:** nobody starts anything new. Finish what is nearly there.
> - **11:15 AM:** merge the lanes that are finished. All tests, the type check and the build, once, for all of it together.
> - **11:25 AM:** push `day/dec-31` **and every lane**, half done ones too, each with a line in its last commit about what is missing. Then the short list and the pictures.
> - **What matters most until then:** the fire station with the glass case, the sawed-off, boards that get weak, and the worst of FOUND.md: sleeping with two players (1), the kitchen knife (3), the campfire on steep ground (6).
> - **Not today any more:** the trader. She is in February now, because Chris wants the base game first (10:40 AM): what is there has to work, then crafting, sounds and taking over a place ([ROADMAP.md](ROADMAP.md)). Keep what lane 2 has on its branch, nothing is lost.
> - The chat goes on by itself after 11:30, from what was pushed.
> - **Leave `game/src/roadmap/` alone until then.** The page goes by months now, and the chat ticks the boxes. When it is in the way of a merge, take the version of `day/dec-31`.
> - **Do not push to `main`.** Vercel is full for now (100 in 24 hours), see [RULES.md](RULES.md).

## This afternoon: the real Concrete (Chris, 11:12 AM)

**He drives home at 11:30 and turns the laptop on again there.** "The first thing we should do, I know this is cutting into everything else, but I think we need one agent working on that stuff, the landmarks, the making the game feel real life." And: "If we need multiple agents to do that, that's 100% fine."

**What it is for:** like Grand Theft Auto 5. You play here for years, then you go there, and you recognize everything. Read [REAL_PLACES.md](REAL_PLACES.md) first: the rule, the list, and the test.

**For the Claude on the laptop:** pull `day/dec-31`. Three agents at once, as this morning, each in its own copy and on its own branch, and you merge. **First of all, look:** for each landmark find two or three real pictures with a license we may use (Wikimedia Commons, opened on the file's own page), look at them, and write down shape, size, color and what stands around it. Only then build. The exact spot comes from the outlines on the map.

| Branch | What | Mostly in |
|---|---|---|
| `wip/real-1` | **The cement silos** by the highway, and the ruins of the plant. You see them from half the town. Faded letters on them, made up: no real words | new files in `world/` |
| `wip/real-2` | **Main Street like the real one.** The real photo is in the repo (`docs/pictures/places/main-street-real.jpg`): lamps with a white globe on dark green posts, small round trees in the walk, wide crossings, red curbs at the corners, plain plastered fronts next to wooden ones, glass bricks. Then **road signs**: the highway number, miles to the next towns, mile markers. Real names for highways, rivers, lakes and mountains, all else made up | `world/clutter.ts`, `world/fronts.ts` (the style `firehall` belongs to the chat), new files for signs |
| `wip/real-3` | **The school over the road, and the two ball fields:** the old one on Main Street, and the football field with its track and stands. First the shapes, so you know where you are. Then the evacuation zone on the football field: tents, a fence, tables with lists, and a helicopter that never left ([NIGHT_IDEAS.md](NIGHT_IDEAS.md), "Abandoned, not deserted") | `world/concrete.ts`, new files |
| The chat | **The old bridge as the white arch** (`wip/arch-bridge`), the fire hall with its engine (`wip/fire-hall`), crafting, sleeping. Leave these alone | `world/bridge.ts`, `world/station.ts`, `world/cars/`, `camp/craft.ts`, `life/` |

- **Abandoned, not deserted** (Chris, 11:22 AM): "I want it to feel like a place that people lived, people fled." Whatever you build shows what happened there. An empty corner is not finished.
- Everything in code, or out of what is in the repo. No paid art, nothing downloaded into the game without its license.
- It has to run as fast as before: count triangles and draw calls, measure on this laptop before and after, and write both numbers down.
- Nothing may block the truck, the dead, a door or an old save.
- For each finished one: our picture from the same spot as the real one, side by side in [REAL_PLACES.md](REAL_PLACES.md). Be hard on it: would somebody who lives there know where he is?
- Still true: nothing on `main` (Vercel, and his yes), one game open at a time, `game/src/roadmap/` belongs to the chat, a picture and a line in the log for every piece.

## The rules for today

- **Nothing goes on `main` before he has said yes.** All work goes on one branch, `day/dec-31`. Push it often: a branch does not go live and does not use up his Vercel storage.
- **No story.** "We're building a story, but there's no story." Today is the survival loop: what makes people do it again and again.
- Finish one thing before you start the next. What is not done by 11:15 AM stays on its branch, with a line about what is missing.
- Old saves always load. Playing alone stays as it is.
- Take a picture of every piece in the game, and keep [DAY_LOG.md](DAY_LOG.md) current **on the branch**.
- From [NIGHT_IDEAS.md](NIGHT_IDEAS.md) only what is named here is approved. The rest still waits.

## Faster (Chris, 9:18 AM: "speed line everything", with several agents at once)

**For the Claude on the laptop. This changes how you work from here on, not what gets done.** Finish the step you are in. Then split what is left into lanes, one agent for each, **three at most**.

**New for the fire station (Chris, 9:59 AM, he saw the axe on the wall):** the fire axe is not just hung up. It hangs in a **glass case, as a memorial for a firefighter who died**. It was his axe, and they put it up like something over a mantel. "You have to basically break that glass in order to get it."
- A shallow wooden case on the wall with a glass front, the axe on two hooks, a small brass plate under it, perhaps a helmet on a shelf
- You break it with a hit, and it is loud, like any glass: whoever is near hears it. Afterwards the case stays open and empty, with splinters on the floor.
- No name on the plate until Chris gives one, and never one of a real person. Until then only "In memory" and a year before 2019.
- Taking it feels like something. No joke from your companion right there.

| Lane | What | Mostly in |
|---|---|---|
| 1 | The fire station, the fire axe, the generator on propane. Then the sawed-off that has to be found | `world/`, `life/power*`, `loot/` |
| 2 | Boards get weak. Then the first trader | `life/`, `save/`, new files |
| 3 | [FOUND.md](FOUND.md), worst first, and the polish table below: the words on the screen, the knife, the campfire, the start | `hud/`, `menu/`, `camp/` |
| The chat | Rain without long streaks, the deer your friend sees floating (number 2 in FOUND.md), the deer on the hood and over your shoulder, the page at `/roadmap`. Leave these alone | `weather/`, `animals/`, `car/`, `roadmap/` |

- Each lane has its own copy (`git worktree`) and its own branch, `wip/lane-1` to `wip/lane-3`, from `day/dec-31`. Nobody works in somebody else's copy.
- **You are the one who merges**, one lane at a time, whenever a piece is finished. All tests, the type check and the build after every merge. When one fails, that piece goes back to its lane, and the day branch stays good.
- `main.ts` is where they will run into each other. Small hooks there, everything else in files of its own.
- **One game open at a time on this laptop**, for all lanes together. Whoever needs it waits. That is what slows down and what makes the frame rates wrong.
- Everything else stays: nothing on `main`, old saves load, a picture of every piece, stop at 11:30 AM with the short list. A piece that is half done at 11:15 AM stays on its lane, pushed.
- Fewer lanes if the usage limit or the memory gets short. One finished piece is worth more than three half ones.

**Already in the day branch, from the chat:** the deer and boar are dead weight now. They fall, bend and lie against each other, in the truck, on the ground and when you shoot one. Tested together with everything up to 9:38 AM (1,511 tests). The picture for lunch is `docs/pictures/2026-12-31/0950-deer-in-the-bed.jpg`, and it takes the place of the old deer pile.

## In this order

**1. Put last night's work together, and test it.** Start `day/dec-31` from `wip/deer-pile`: the cooking, the two tables, the lock on the build menu, the gun and the hands, the deer pile, the deer over your shoulder and rabbits on your pack. Merge `main` and `wip/evening` into it (Escape as back, Tab, M, full screen that comes back, fewer empty drawers on Hard).
- Run every test, the type check and the build. That has not been done for all of it together.
- Play it: the gun and the cooking in one go, an old save, and skinning a rabbit at a fire and at a table, which nobody has tried yet
- The deer pile: four deer and a boar, from behind the truck. Its shape was changed after the last good try.
- What is on a fire and on a table has to be the same for two players

**2. Look for problems before you fix any.** Play the first day from the start, the way a new player would: alone, then again with two windows on this computer. No shortcuts here. A game day is 24 minutes, so this is not long. Write down everything that is broken, unclear or awkward, each with a picture, worst first, in `docs/FOUND.md` on the branch. Do not fix it yet, unless it stops you from playing on.

Then the shortcut for your own checks: a few named starts, so a test run opens right at the moment it needs. For example the first evening, just before the horde on night 5, and a base with stock and old boards. The jump to a horde night, the kit and the hour are in the mod menu already, so build on that.
- **Only while working on the game** (`import.meta.env.DEV`), never in what players get, and not with `?test` either
- Only for automatic runs and pictures. Chris always plays from the real start, and so does this look around: a shortcut hides whether the days before it are any good.

**3. Your game is kept when you close it.** Today it only saves at a bed. Close the tab, or let the browser crash, and everything since the last sleep is gone. Keep it every few minutes and when the page is closed, and start again right where you were. Dying still takes you back to your bed. Not in the middle of a horde. With two players, only your own.

**4. Concrete stops feeling empty**
- 12 to 15 more houses you can walk into
- **The shops show the panic** (Chris, 7:35 AM). People grabbed water, cans, medicine and ammo first. Nobody thought of the seeds, the paint or the fishing line. Whoever learns what everybody forgot does well.
  - Each shop has what it sold since Dec 30, so that part is done. The shelves are drawn half empty too: cans 24 % full, ammo 10 %, seeds 62 % (`full` in `world/goods.ts`). But every shelf is equally likely to have something (`SHELF = 0.6` in `loot/shops.ts`). Let that follow `full`, so what you see is what you get.
  - Grabbed first: mostly bare, now and then a single can that rolled to the back. Forgotten: often something, and a good handful of it.
  - You see it from the door: an empty box or two on the floor by the food, a cart on its side, and the seed rack hardly touched
  - Fishing line is a new thing to find, at the sporting goods store and the grocery store. It does for a rod what the 4 plant fibers do now.
  - No sewing kit yet. Clothes do not wear out, so there is nothing to sew.
  - Kitchens in homes stay as they are, and so does the help when you are starving. Check with a test that a new player still finds enough to eat on the first two days.
- The volunteer fire station, with a fire axe and the generator in it. The generator runs on propane, and tanks come from backyards. It is not in the workshop any more. Old saves keep the one they have, and it keeps running. The truck keeps its gas today. It will run on ethanol made from corn, later ([NIGHT_IDEAS.md](NIGHT_IDEAS.md)).

**5. The sawed-off is not in your hands at the start.** You find shells first, then the gun: under the bar in the tavern. The four shells at the start go too. Whoever has it in an old save keeps it.

**6. Boards get weak.** Over about two weeks outside, by the days alone for now. Leave one number in the rule for how wet it is, so rain can speed it up later without building it again. You see it, and a plank and nails make it good again. That is the loop: go out, come back, patch it up.

**7. Polish, worst first.** What you found in step 2 and this list together. Whatever annoys a new player the most goes first.

| What | Known so far |
|---|---|
| "Done: ..." lies on top of the hint at the bottom | Seen in four of his pictures |
| A plank that floats in the air | In his picture of the build menu |
| The tripod over the fire | One leg goes through the fire and the pot, the hook does not hold the pot, and the fire is not in the middle |
| The hand when you pick something up | "Awful", "a weird gesture". It has to look like a real grab. |
| What you do is what your friend sees | He sat down and stood on the other screen. Sitting and parked cars went live at 11:06 PM, so check whether he tested before that. Then look at every other one: lying in a bed, crouching, chopping, cooking, working at a table, carrying. |
| The glove box | Only from inside the car |
| 17 fps in the open field | Measure it on this laptop and write it into [SPEED_LOG.md](SPEED_LOG.md) |
| Sort button on your own pack page | Sorting is there in chests and with your companion, by kind, name, amount and weight |
| Take everything | Is there for chests. Look at bodies, bags and cars. |
| How wide you see | Cannot be changed today. A slider in Settings. Mouse speed is there already. |
| Your own keys | They can be changed already, under Settings, keyboard and controller. Only check that it is easy to find and that every key is in the list |
| Where you get hit from | Nothing shows it today. A short red mark on that side. |
| Stuck in a wall | A button in the pause menu that puts you on the nearest free ground |

**8. The first trader.** Last on purpose. If the day runs out, this is what waits. **Chris, 9:27 AM: she is a grumpy old woman with a barge on the Skagit,** at the landing every few days and not in between ([BEST_SURVIVOR_GAME.md](BEST_SURVIVOR_GAME.md), "Our trader"). Build what she does first (the days, the swaps, what she remembers), with a stand-in for her and the barge.

## Next, not today

Chris said yes to these on the way to work. Today is full, so they come right after it, in this order. "Whatever makes sense and whatever is the most efficient."

1. **Try things out** (the chat builds this now, on the branch `wip/try-out`, with the first rain in it): the part of the mod menu where Chris listens, looks and picks ([TRY_OUT.md](TRY_OUT.md)). It comes before the rain, so he picks the rain in it.
2. **Rain**, with free parts that exist already ([WEATHER.md](WEATHER.md)). It does not rain in the game yet, and three things wait for it: boards that weaken faster, the barrel, and wet clothes. So it is built once, as one thing the others ask: is it raining, how hard, and am I under a roof. The same for two players.
3. **The blue rain barrel** under a downspout ([POWER_AND_WATER.md](POWER_AND_WATER.md)). It needs no power, so it does not wait for the rest of that file.
4. **Look at a can before you eat it** ([NIGHT_IDEAS.md](NIGHT_IDEAS.md)). Small, and it waits for nothing, so it can go in anywhere there is a gap.

The boxed battery for quiet light is a yes too, but it is advanced and comes much later ([POWER_AND_WATER.md](POWER_AND_WATER.md)).

## At 11:25 AM

Stop and hand over: push the branch, then a short list for Chris. What works, what does not, and one picture of each piece. No long report.
