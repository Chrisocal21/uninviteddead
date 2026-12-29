# Little jobs for Claude Duet

Written Dec 29, 2026. Pick one at a time. Paste the start text, then the job.

## Start text (paste this first)

> You are helping on Uninvited Dead, repo `Chrisocal21/uninviteddead`. Read `docs/RULES.md` first, then `docs/PHASE_TRACKER.md`. Start a new branch from `origin/cooking` named `claude/` and a short name. Do one job only. Another Claude is working on cooking at the same time, so do **not** touch `game/src/main.ts`, `game/src/style.css`, `game/index.html`, `game/src/camp/` or `game/src/build/`. If a job needs one of those, write down what to change and stop. Run `npx tsc --noEmit` and `npx vitest run` in `game/` before you push. Do not merge, and do not delete branches. Do not add libraries or assets. The repo is public: no story spoilers, no real brands, addresses or street names. End with what changed and what Chris should look at, in under 10 lines.

Your branch `claude/small-fixes` is already joined into `cooking`. Do not go on with it.

## Good jobs, best first

1. **Is there enough stuff?** Write a test or small script that adds up what can be found in Concrete: planks, nails, food, water, medicine, ammunition. Compare it with what the goals and one small house need. Put the table in `docs/BALANCE.md`. Change no numbers.
2. **Credits check.** Compare every file in `game/public/assets/` with `CREDITS.md`. List anything without a source and license in `docs/CREDITS_CHECK.md`. Delete nothing.
3. **Unused models.** List the models in `game/public/assets/` that no code loads, with size and what each could be used for. Same file style, `docs/UNUSED_MODELS.md`.
4. **The last silent limits.** Mostly done. Bags (200), homes (200) and cars (20) are still cut off when a save loads. Can a player get past any of them? Fix only those, each with a test. Campfires and storage boxes are fine: you cannot place more than a save keeps.
5. **Tests for long games.** A save from day 50 with a big base, many boxes and many searched places loads the same after saving twice.
6. **Slow spots, report only.** Find code that runs every frame and makes new arrays or objects. List file, line and a suggested fix in `docs/SPEED_NOTES.md`.
7. **Words check.** Read every text the player sees. List spelling mistakes, two names for one thing, and lines too long for the screen.
8. **Ideas to choose from,** in `docs/IDEAS_FROM_DUET.md`: 10 pairs of names for the two heroes, 5 traders (one per town, what they sell and want), 10 simple traps that fit a farm town, and 15 notes or cookbook pages to find in kitchens. Mark them all as not approved.

## Not for Duet

Cooking, crafting, boxes close up, fishing, hunting (H.30), anything you have to see on screen to judge, Meshy, and merging into `main`.
