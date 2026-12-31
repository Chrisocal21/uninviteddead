# Real Sounds

*Belongs to Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

**What Chris wants (Dec 30, 2026, 9:30 PM):** real recordings for all sounds, from free sources we may use in a game that is sold one day. **And no new car or truck sounds for now.**

**Status: a plan. Nothing replaced yet.** Most of what you hear today is made in code.

## Where from

| Source | What for | May its files be in this public repo? |
|---|---|---|
| [BigSoundBank](https://bigsoundbank.com), Freesound (only what is marked CC0), Kenney | steps, doors, weather, wood, metal, clicks | Yes. CC0 is free for everything. BigSoundBank is in the game already |
| Freesound marked CC BY | where nothing CC0 fits | Yes, with a line in `CREDITS.md` for each |
| [Sonniss GDC bundles](https://sonniss.com/gdc-bundle-license), many gigabytes a year | guns, weather, places, bodies, machines | **No, not even cut or converted.** They are free to use in a game that is sold, but nobody may hand the sounds on as files, and in a public repo that is what they are |
| Anything marked non-commercial | nothing | Never |

## How we do it

1. **CC0 first,** for everything it is good enough for. Those go into the repo like every other asset, with their line in the credits.
2. **Sonniss for what is left,** mostly guns and the dead. The originals stay on Chris's computer in `assets-originals/`, which is ignored. The cut files go into a private storage bucket, and the build fetches them from there, so the finished game has them and the repo does not. That step has to be built before the first of them is used.
3. **Voices are the gap.** The groans of the dead can be recorded at home. Nora and Wes stay silent, with their lines in writing, until Chris decides otherwise.
4. One group at a time, on Chris's ears, in the game itself ([TRY_OUT.md](TRY_OUT.md)): steps, doors and drawers, wood and metal, weather, the guns, the dead.

**Not a lawyer's answer.** The license text above was read on Dec 30, 2026. The one that counts is the one on the day of the download, so save a copy of it next to the files.

## Where a sound comes from (Dec 31, 2026)

**Chris, 1:11 PM:** yes to sound with a direction, as long as it takes nothing from what is already being built.

What happens somewhere in the world is heard from there: the dead, animals, doors, windows, boards, trees that fall, fires, cans on a string, the generator, the other player's shots and truck, and the river from "Try things out". Your own hands, steps, gun and menus stay in the middle.

- **No louder than before.** How loud something is by how far off it is did not change. Straight ahead it is as loud as it was, or up to 2 dB under it.
- **The six nearest** of the ones that matter (the dead, beasts, things breaking, shots) get the exact kind of direction, made for headphones. The rest get a left and a right.
- **Behind you** a sound is a little duller, so plain speakers tell it apart too.
- **A wall** takes the high notes and a bit of the loudness. An open door or a broken window lets more of it in, glass takes a little.
- **Rooms answer:** a wooden room for a third of a second, a shop for longer, the fire hall longest. Out in the open nothing answers. There is one for a cellar too, for when the game has cellars.

The rules are in `game/src/sound/rules.ts` (tests: `tests/sound.test.ts`), the sound itself in `game/src/sound/stage.ts`. Something new that makes a noise in the world: `sounds.at(where, () => sounds.crack(0.5))`, with `true` at the end if a player has to be able to place it.
