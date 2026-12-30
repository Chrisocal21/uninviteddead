# Little jobs for Claude Duet

Written Dec 29, 2026, looked over Dec 30. Pick one at a time. Paste the start text, then the job.

## Start text (paste this first)

> You are helping on Uninvited Dead, repo `Chrisocal21/uninviteddead`. Read `docs/RULES.md` first, then "Start here" in `docs/PHASE_TRACKER.md`. Start a new branch from `origin/main` named `claude/` and a short name. Do one job only. Another Claude may be working at the same time, so do **not** touch `game/src/gun/`, `game/src/player/`, `game/src/zombie/`, `game/src/camp/` or `game/src/build/`. Keep changes in `game/src/main.ts`, `game/src/style.css` and `game/index.html` small and in one place. Run `npx tsc --noEmit`, `npx vitest run` and `npx vite build` in `game/` before you push. Do not merge, and do not delete branches. Do not add libraries or assets. The repo is public: no story spoilers, no real brands, addresses or street names. End with what changed and what Chris should look at, in under 10 lines.

## Job now: the first trader

He runs the closed-up clinic in Concrete and swaps medicine for meat and crops. No money. Tracker item 5.8, notes in [WHATS_NEXT.md](WHATS_NEXT.md), part 5.

**What the player does**

1. From the street the clinic looks shut, like the others. Small signs give it away, such as a light behind the boards.
2. The way in is the back door. Press the use key there, he looks you over, and lets you in.
3. He stands in the medicine room. Look at him and press the use key to trade.
4. A trade page opens: what he has, what he takes, and what you carry. You put meat and crops on one side and pick medicine from the other. The swap only goes through when your side is worth enough.
5. He has a few of each thing, and gets a little more every few days.

**Rules**

- The dead never follow you in and never attack him. Leading them there must not be a way to kill them. He cannot be hurt.
- The medicine on his shelves is his. The clinic no longer counts as a place to search.
- One table of values, in one place, with a test that no round of swaps leaves you with more than you started with.
- The rules go in new files in `game/src/trade/`, pure and tested, apart from what draws them.
- What he has left is saved. Old saves still load, also ones where the clinic was already searched, opened or boarded up, or where you sleep in it. Tell Chris how you handled those.
- No name for him yet. Call him "the trader". No backstory.

**Where things are**

- The clinic: `OPEN_AT` in `game/src/world/open.ts` (x 88, z 121), its rooms in `clinic()` in `game/src/world/plans.ts`
- Its doors and windows: `game/src/world/ways.ts` and `waysView.ts`
- His body: `game/public/assets/people/trader.glb` (52 bones, anchors listed in `docs/ASSET_ANCHORS.md`). His moves come from the shared library, `docs/ANIMATIONS.md`: `arms_folded` and `lean` are made for him
- Somebody to talk to already in the game: `game/src/friend/friend.ts` and `talk.ts`. The page with facts and buttons: `game/src/menu/pages.ts`
- Items, medicine and the pack: `game/src/loot/loot.ts`. Saving: `game/src/save/save.ts`
- What medicine and food are worth finding: `docs/BALANCE.md`

It works on keyboard, mouse and controller, like every other menu.

**Done when** you can walk round the back, get let in, swap food for medicine, leave, save, load, and find his stock as you left it.

## Other good jobs, best first

1. **Is there enough stuff?** Write a test or small script that adds up what can be found in Concrete: planks, nails, food, water, medicine, ammunition. Compare it with what the goals and one small house need. Put the table in `docs/BALANCE.md`. Change no numbers.
2. **Credits check.** Compare every file in `game/public/assets/` with `CREDITS.md`. List anything without a source and license in `docs/CREDITS_CHECK.md`. Delete nothing.
3. **Unused models.** List the models in `game/public/assets/` that no code loads, with size and what each could be used for. Same file style, `docs/UNUSED_MODELS.md`.
4. **The last silent limits.** Mostly done. Bags (200), homes (200) and cars (20) are still cut off when a save loads. Can a player get past any of them? Fix only those, each with a test. Campfires and storage boxes are fine: you cannot place more than a save keeps.
5. **Tests for long games.** A save from day 50 with a big base, many boxes and many searched places loads the same after saving twice.
6. **Slow spots, report only.** Find code that runs every frame and makes new arrays or objects. List file, line and a suggested fix in `docs/SPEED_NOTES.md`.
7. **Words check.** Read every text the player sees. List spelling mistakes, two names for one thing, and lines too long for the screen.
8. **Ideas to choose from,** in `docs/IDEAS_FROM_DUET.md`: 10 pairs of names for the two heroes, 5 traders (one per town, what they sell and want), 10 simple traps that fit a farm town, and 15 notes or cookbook pages to find in kitchens. Mark them all as not approved.

## Not for Duet

Cooking, crafting, boxes close up, fishing, hunting (H.30), hands and fighting (H.1b, H.31), Meshy, and merging into `main`.
