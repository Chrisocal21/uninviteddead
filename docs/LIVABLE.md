# Livable: a world you play in year after year

*Belongs to Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md). A note to save for later, nothing to build now.*

**Chris, Dec 31, 2026, 2:21 PM:** "One note to save for later: when I say livable, I want it to be a literal livable world that someone is in, playing year after year. Like Icarus. Every week there's a new backpack or a new blah blah blah, like they come up with stuff every single day. Which is kind of nice. We just need to solve that issue."

## How Icarus does it

- A new version [every single week since it came out in December 2021](https://worthplaying.com/article/2022/12/16/news/135193-icarus-celebrates-1st-anniversary-one-year-of-constant-weekly-updates). In October 2026 it was at [week 254](https://supercraft.host/article/icarus-roadmap-2026/).
- **Two speeds.** The weekly ones are small, for example [six pieces of carved wood for your house](https://devtrackers.gg/icarus/steam?page=10). The big things come [every two to three months](https://devtrackers.gg/icarus/p/2432a0b9-icarus-week-sixty-five-update-see-our-roadmap-for-future-icarus-features) on top.
- They are a whole studio. We are Chris and Claude. So we cannot copy the work, only the rhythm.

## The issue, and how we solve it

There are three questions in it.

### 1. Who makes something new every week?

- **A pantry.** Weekly starts on the day when **twelve finished things are in stock**, not before. One goes out each week, and a new one is put in behind. A bad week then costs nothing.
- **The supply is there already.** The 30 small things and the fort ([SMALL_THINGS.md](SMALL_THINGS.md)), the 15 stops of the walk ([TIME_LAPSE.md](TIME_LAPSE.md)), the dishes, the weapon parts, the backpacks: more than fifty. That is a year.
- **A new thing must not need new code.** One entry in a list: name, model, where it lies, what it can do. Then a backpack is an evening, not a week. Every system we build from now on gets asked that: can I add one more by adding a line?
- **It goes in early and switched off,** with a day on it. On that day it appears by itself. So nobody has to work on that day, and only one push goes to `main`.

### 2. How does something new get into a world you have already searched?

Nothing may appear out of thin air. The world has to bring it:

| How it comes | For example |
|---|---|
| **The river** leaves things on the bank after high water | A cooler, a boat, a crate |
| **Something gives way** ([WHAT_BREAKS.md](WHAT_BREAKS.md)) | A wall falls, and there is a room behind it nobody knew |
| **Snow melts, leaves fall** | You see a car that was hidden all summer |
| **Somebody came through** | A trader has it on his cart. A camp, still warm |
| **A key, a note, a map** | A door in town that was locked all along |

### 3. How do you find out?

**On Chris's power pole.** Hundreds of rusty staples on it, eighteen years of them, and on top of all that one sheet of fresh paper. Whatever is new in the game this week hangs there, written by somebody in this world: "Crossed at the old bridge. Left the pack I couldn't carry behind the church." No window, no red dot, no "what's new" page you click away. **You walk past the pole on Main Street because you want to know what is on it.** (Suggested by Claude, made of Chris's two ideas from the same minute.)

- After some weeks the rain takes the paper, and one more staple stays
- It is the same pole in every game, so players can talk about it
- It never says who puts the papers up. You never meet them. Once, the staple is still shiny

## What keeps it alive between the updates

This is the bigger half, and no studio has to make it: **the world goes on by itself while you play.** The year turns, the real weather comes, animals move, plants grow, things break, your garden and your own house need you. If week 60 feels different from week 10 without an update, then the update is a present and not the reason to come.

## What we do not do

- Nothing that is only there for a few days. Nobody misses anything: whoever comes back after half a year finds all the papers' things in the world
- No daily rewards, no streaks. When you do not play, time stands still ([SAVES.md](SAVES.md))
- Never break an old save for something new

**When:** the lists that need no code: already now, whenever we touch a system. The pantry: once the free demo is out (April 2027).
