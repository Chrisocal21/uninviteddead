# Today: Dec 31, 2026

*Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md). Written by the chat at 7:30 AM from what Chris said on the phone this morning.*

**8:30 AM to about 1:30 PM.** Chris is at work and is not playing today. At lunch he looks at pictures and says yes or no.

## The rules for today

- **Nothing goes on `main` before he has said yes.** All work goes on one branch, `day/dec-31`. Push it often: a branch does not go live and does not use up his Vercel storage.
- **No story.** "We're building a story, but there's no story." Today is the survival loop: what makes people do it again and again.
- Finish one thing before you start the next. What is not done by 1:15 PM stays on the branch, with a line about what is missing.
- Old saves always load. Playing alone stays as it is.
- Take a picture of every piece in the game, and keep [DAY_LOG.md](DAY_LOG.md) current **on the branch**.
- From [NIGHT_IDEAS.md](NIGHT_IDEAS.md) only what is named here is approved. The rest still waits.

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
- Shops hold what they would sell: seeds, tools, materials
- The volunteer fire station, with a fire axe and the generator in it. The generator runs on propane, and tanks come from backyards. It is not in the workshop any more. Old saves keep the one they have, and it keeps running. The truck stays on gas until Chris decides.

**5. The sawed-off is not in your hands at the start.** You find shells first, then the gun: under the bar in the tavern. The four shells at the start go too. Whoever has it in an old save keeps it.

**6. Boards get weak.** Over about two weeks outside, faster in the rain if there is rain. You see it, and a plank and nails make it good again. That is the loop: go out, come back, patch it up.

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
| Your own keys | Cannot be changed today |
| Where you get hit from | Nothing shows it today. A short red mark on that side. |
| Stuck in a wall | A button in the pause menu that puts you on the nearest free ground |

**8. The first trader.** Last on purpose. If the day runs out, this is what waits.

## At 1:15 PM

Stop and hand over: push the branch, then a short list for Chris. What works, what does not, and one picture of each piece. No long report.
