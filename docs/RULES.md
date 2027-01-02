# The Rules for Every AI Tool

*Part 3 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*


## How work goes (Chris, Jan 1, 2027)

**These replace every older rule about testing and about Codex in this file.**

- **While you work:** type check, and only the tests for what you touched. All tests and the build run once, right before a push to `main`.
- **One quick look in the game per step,** and only after his GO (see below). No second and third rounds.
- **The full test suite runs once,** right before anything goes live. Until then only the tests of what you touched.
- **Speed and loading** are hands-on tests: see "Who has the computer", right below.
- **Do not stop to ask him to check something.** Put it in [CHRIS_TESTS.md](CHRIS_TESTS.md) and keep going. The rain is the one thing you ask about.
- **If a push breaks the game:** go back to the tag first, then fix it. Before a big push `main` gets a tag.
- **Codex is only for polish,** because Chris has limited credits there. Everything else is Claude's, models too.
- **Updates to Chris:** three lines at most. What is done, what is next, and if it is live.

## Who has the computer (Chris, Jan 1, 2027)

**This replaces every older rule about when you may measure, take pictures or open the game.**

- **Two kinds of tests.** Code tests (types, unit tests, the build) run in the background without a window, and may run any time. **Hands-on tests** are everything that opens or plays the game, takes its picture, needs the screen, mouse, keyboard or sound, or measures speed or loading. A browser without a window counts as hands-on too.
- **Before any hands-on test, STOP and ask, in this form:** "I need the computer for about X minutes to test Y. Hands off? Say GO." Then wait for Chris to write GO. No answer means no. Never start by yourself because it looks quiet.
- **While you wait,** keep working on things that don't need the computer.
- **Don't ask for every little thing.** Collect the hands-on tests, and ask once when a step is finished or when there are enough of them.
- **When you're done,** close every game and browser you opened and write: "Done, the computer is yours."
- **If Chris uses the computer during a hands-on test,** throw that run out and say so.
- **A failed test:** say which one and why, in one line. First run that one test again by itself. If it passes alone, it only ran too slowly because the computer was busy, and that's not a bug. If it fails again, it's real: fix it before anything goes to `main`.

## Make the usage last (Chris, Dec 31, 2026, 3:18 PM)

**He wants it to last the whole five hours, not half of it. Testing stays first. What nobody sees or needs goes.** This counts over every older line that asks for more.

1. **Two lanes on the laptop, not three.** The chat plans, writes and merges. It builds one thing at a time, and only when Chris asks for it. No helpers for something you can do yourself.
2. **Tests:** see "How work goes" above.
3. **No before and after pictures any more, until Chris asks for one** (Jan 1, 2027, 3:38 PM). This replaces every line about them in this file and in the other plans. When something is ready, tell him in one line where to look, with its name in "Go to". For yourself: small screenshots, and only when you need to see something. Looking at a picture costs too.
4. **Speed:** only after his GO, see "Who has the computer" above.
5. **Read only what the step needs:** the top of TODAY.md and the one entry in the list. Never a whole plan file or the whole day log.
6. **Print little:** the last lines of a test run, not all of it. One line in the day log for each finished step.
7. **Start a fresh chat after each finished building.** A long chat costs more with every message. All that matters stands in the day log and on GitHub.
8. **When Chris says it gets tight (about 80%):** start nothing new, finish the step, push, stop.
9. **The setting: Claude picks it, says it in one line, and waits** (Chris, 3:21 PM: "You should be telling me what we should be using and making it very clear. And not moving forward until you get the yes, I changed it out of me"). One setting for a whole batch, no switching back and forth:
   - **High** is the normal one: buildings, props, menus, fixes, tests, merging
   - **Extra High** only for a batch that is hard all the way through: two players, old saves, speed, how the dead find their way. Or when something failed twice on High
   - **Medium** for a batch of only notes and lists
   - **Next batch: High**
10. **The same with everything he has to paste or switch:** one line, nothing after it but "Is it in?". Do not go on, and do not talk about something else, until he says yes.

## Read before you start

1. **Part 4:** read "Start here" at the top, then find your task. Do only that one.
2. **Part 6:** speed limits and traps. Read it before touching zombies, routes, building, saving or the land.
3. **Part 7:** only when your task borrows something
4. **Part 5:** only when your task changes how something looks
5. **Part 2:** when you need to know how something should feel

If two things disagree: Chris wins, then the live code, then Part 3, then Part 4, then the rest.

## Reinvent, do not steal

Chris said it: **do not steal, reinvent from what we have.**

- **The Front** gave us one idea, a base that is a trap maze. Take nothing else. No names, art, menus, icons, story, trap list or enemy list. Its code is not public. If someone offers it, do not open it.
- Look in this order: Chris's own games, then the free parts in Part 7, then something new
- Take the smallest useful piece and rewrite it to fit. That is how it becomes ours.
- **Making it ours does not remove the credit.** Put a comment at the top saying where it came from, who made it and the license. Save the license text in `licenses/`. Add a line to `CREDITS.md` in the same commit.
- Never bring over another game's title, story, characters, enemy names or logo, even when the license allows it
- **No license means no.** A public repo is not permission.
- No real brands, logos or gun makers
- **Do not spend Meshy credits.** Models Chris already made are fine.

## Lanes

| Tool | Does | Does not |
|---|---|---|
| Claude Code | Builds features and structure | Start the next task without a yes |
| Codex | Polish only, with a brief (below) | Anything else, models too |
| Copilot | Explains code, small edits Chris asks for | Change how the game works |
| ChatGPT | Reviews the plan, makes art | Touch code |

- Claim a task in Part 4 before you start: `[claude]`, `[codex]` or `[copilot]`
- Never edit a file another tool is working on
- **Codex is only for polish** (Chris, Jan 1, 2027): he has limited credits there. Everything else is Claude's, models too. When it does get a job: a written brief that names the files it may touch, and its own branch, never `main`.
- **Nobody else has the game open while speed is measured**, and that happens only after Chris wrote GO. Numbers from a run that was disturbed do not count.
- **One tool in a folder at a time.** If `git status` shows changes you did not make, another tool is in the middle of something: leave its files alone and work in your own copy (`git worktree add ../ud-codex main --detach`). Before you stop, write in the handoff notes of Part 4 what is finished and what is not.
- Start commit messages with your tag, for example `[claude] Add the doormat line`

## Working with Chris

- He is new to coding. Short, plain answers. Lead with the answer.
- One step at a time, one question at a time
- Put commit messages and commands in a copy-paste box
- No emojis
- **Work, commit and push on `main`.** A branch only for a big overhaul (Chris, Dec 29, 2026). Pushing `main` updates the live game.
- **Every push to `main` uses up one of 100 a day.** That is what Vercel takes in 24 hours on this plan ([limits](https://vercel.com/docs/limits)), for all of Chris's projects together. On Dec 31, 2026 it was full at 10:03 AM, and nothing went live until older ones were 24 hours old. So notes and plans collect on a branch (`notes`), which does not go live, and `main` gets a push when there is something to see: a few times a day. **The page at `/roadmap` reads its list from `notes` by itself**, so ticks and new ideas show up there within about five minutes, without a push to `main`. Only new pictures and changes to the page need one. A shorter retention or deleting old versions does not bring pushes back: at 10:44 AM 19 of that day's were left, and it was still full. After a push, look whether Vercel took it: `gh api repos/Chrisocal21/uninviteddead/commits/<sha>/status`.
- **Nothing goes in or gets pushed if something in it is known to be broken** (Chris, Dec 29, 2026). Tests are not enough: look at it in the game first. Fix it or leave it out.
- What a hand holds looks real: one of a thing, true to size, held where a person would. Every new item gets an anchor in `game/src/player/anchors.ts`, or `null` if it does not belong in a hand.
- Say so before you remove or change anything that already works
- **Updates are three lines at most** (Chris, Jan 1, 2027): what is done, what is next, and if it is live.
- **The wiki is at `/wiki`, the calendar is at `/roadmap`** (Chris, Jan 1, 2027). The wiki's start page is the way in: how to play, and a button for everything else. `/roadmap` has the years and the months and nothing else. The catalog reads the game's own lists (`game/src/wiki/entries.ts`), so a new item, recipe or piece of furniture is on it by itself, and so do the keys and the first steps in the guides (`guides.ts`). What is worked out and not built yet goes into `planned.json`, and is gone from there once the game has something of that name. If a new item has no other way to say where you get it, give it a line in `NOTES`. When something works differently than a guide says, change the guide in the same push. No story, and nothing about hidden finds: a gun only says that you have to find it.
- **Models live in one library for all games** (Chris, Jan 2, 2027): `asset-library`, next to this game in the code folder, on his computer only. Look there before you make or search for a model, and copy it into the game. New things go into its `_inbox`, and no longer into `assets-inbox`. How is in [the note there](../assets-inbox/README.md)
- **Keep the page at `/roadmap` true** (Chris, Dec 30, 2026): whoever starts or finishes a piece changes `game/src/roadmap/roadmap.json` in the same push. No story in it. It looks like the pause menu of the game and stays short. **Tick the boxes** (Chris, Dec 31, 9:29 AM): what is built and tested is `built`, what people can play is `done`, under 2027 and in the part it belongs to. A few words you see at once, the rest behind a click (Dec 31, 2026). A new picture for its Pictures tab: `python3 tools/assets/road_pictures.py <picture> <name>`, then a line under `pictures`. Only what looks good, never a room code. **When something is made over, its new picture takes the place of the old one there** (Chris, Dec 31, 9:58 AM): same name, so nothing else has to change.
- **What Chris decides in a talk goes into the docs while he talks** (Chris, Jan 1, 2027: "That way we're not losing track of what we were talking about. That should be how we always do things."). On the branch `notes`, in a file of its own for that day, with a line at the top of [TODAY.md](TODAY.md). It is a note and not a job: nobody builds it until he says so.
- **Claude sorts new ideas, Chris does not have to** (Chris, Dec 31, 10:27 AM: "when I give you these ideas, you automatically place these ideas within that basket"). Every new idea goes into 2027, 2028 or 2029 right away, and in 2027 into a month. How to choose, and what to tell him: [ROADMAP.md](ROADMAP.md). **Story never goes on the page or into the repo.**
- **The base game first, and the rest behind a switch** (Chris, Dec 31, 10:40 AM). What is not part of the base game yet goes in switched off, with one switch of its own. Off means nobody notices it: nothing loads, nothing is saved, old saves and the second player stay as they are, and a test proves that. How and in which order: [ROADMAP.md](ROADMAP.md).
- **Every town has the real things that make it that town** (Chris, Dec 31, 11:08 AM). Two to four real structures, built after real pictures, each good for something. The list is in [REAL_PLACES.md](REAL_PLACES.md).
- **The little things are everything** (Chris, Dec 31, 2:13 PM). Every thing you put into the world answers four questions: what is it made of, does rain get to it, since when is it there, has anybody touched it since. The answers are in [TIME_LAPSE.md](TIME_LAPSE.md). No prop is simply "old".
- **On a long run, keep [DAY_LOG.md](DAY_LOG.md) going** (Chris, Dec 30, 2026): what you are doing, what is done, what is stuck. Push it whenever something is finished, and at least every half hour. It is how he follows along from another device.
- **Pictures only when Chris asks for one** (Jan 1, 2027, 3:38 PM). What is there already stays in [pictures](pictures/README.md). When he asks: only pictures of the game itself, up to 1920 wide, no desktop, no names, no folder paths.

## Technical choices

| Thing | Choice |
|---|---|
| Starting point | Built new in `game/`, with parts taken over from Chris's other games. See `CREDITS.md` |
| Language | TypeScript, strict |
| Build tool | Vite with pnpm, **port 3000** |
| 3D | Three.js, **pinned to 0.186.1** |
| Renderer | `WebGPURenderer` from `three/webgpu`. One renderer only. |
| Physics | Our own, in `game/src/player/walker.ts` and `game/src/car/drive.ts`. Rapier was planned and is not used |
| Tests | Vitest |
| Saves | The player's own browser |
| Hosting | Vercel |
| React, accounts, servers, databases | None |

Chris chose 3000 on Dec 28, 2026. Least Concern also uses 3000, so run one at a time. Saves are shared by address, so every save key starts with `uninvited-dead:`.

Do not upgrade, add or swap a library without asking Chris.

## Hard rules

1. **Build only the current phase.** No parked code for later phases.
2. **An open way in always wins for ordinary neighbors.** Only two things break this rule: Patience, and the Contractor. It has tests, and they run on every change.
3. **The laptop is the judge.** 60 fps exploring. 45 fps in the worst second of a horde. Run F9 before and after anything visual.
4. **Nothing is lost for good.** Broken chests spill. Dead players wake up.
5. **Old saves always load.**
6. **Rules and looks stay in separate files.** Damage, cost and power in one. Meshes and textures in another.
7. **Routes, damage, power, loot and refunds are pure functions with tests**
8. **Never say something works unless you ran it.** If you could not see it on screen, say that.
9. **This repo is public. Only clean files go in.** A model, sound, texture or other asset with no verified source and redistribution terms stays out, even if it came from another game of ours. Audit the copied game before the first public commit; public availability or previous inclusion is not verification. **Nothing private goes in either:** no private address, full name or folder path in a file, a picture or a commit. Commits carry the noreply address GitHub gives the account.
10. **Clearing a siege and surviving a siege are different outcomes.** Only a successful clear advances the horde tier.
11. **No free restoration of siege damage through construction.** Apply the same material/refund rules to all ways of moving, dismantling or rebuilding pieces.

## Nothing stays half done (Chris, Dec 31, 2026, 11:51 AM)

"Nothing should be left undone. If something fails, the AI needs to go back through, even send an agent back through to figure out why it failed. We just need to make sure that the physical things get done, nothing gets left half done or unfinished or failed, before moving on to anything else."

- **Finish, then start.** Nobody begins the next piece while the last one is half done, failed, or only seen by a test.
- **When something fails, find out why first,** then fix it, then run it again. A second agent may look at it with fresh eyes. Trying again without knowing why does not count.
- **What was cut off is picked up again,** not started over: commit it as unfinished with a line about what is missing, and put it on the list of open ends in [TODAY.md](TODAY.md).
- **It is finished when it was seen in the game,** not when the tests pass.
- Only Chris puts something on hold. Then it says so on the list, with the month it comes back.

## Chris looks at it in the game (Jan 1, 2027)

- **When something is ready, one line:** what it is, and its name in "Go to". No pictures, until he asks for one.
- When he does ask: `node tools/show.mjs <picture> "<what you see>" "<who or what>"` puts it on <https://github.com/Chrisocal21/uninviteddead/tree/pictures>. That branch never goes live. Look at it yourself first.
- The repo is public: no room code, no real names, nothing of the story, in the picture or in the words.

## A task is done when

- [ ] Type check, tests and build pass
- [ ] It runs on port 3000 with no errors in the browser console
- [ ] Chris has seen it and said yes
- [ ] It is ticked in Part 4, and there is a handoff note

## Claude Code only

- Before writing code, tell Chris your plan in five lines or fewer and wait for a yes
- When a task borrows a part, open the real file at the commit in Part 7 first. Do not write it from memory.
- Chris's other games are usually in folders next to this one. Read from them. Never change them.
