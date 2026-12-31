# Free things we may use, also in a game that is sold

*Belongs to Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

**Chris, Dec 31, 2026, 1:05 PM:** "Research on what real, commercial use free things we can get. We got weather, rain, sound, textures. What else is there that we can physically use to our advantage?"

Looked up on Dec 31, 2026. What counts is the license on the day of the download: save a copy of it next to the files. Not a lawyer's answer.

## The one question for each: may the file lie in this public repo?

| Color | What it means |
|---|---|
| **Open** | CC0, public domain, MIT, Apache, CC BY (with a line in the credits): into the repo like everything else |
| **Closed box** | Free in the game, but nobody may hand the files on. Originals on Chris's computer in `assets-originals/`, finished files in private storage, the build fetches them ([SOUNDS.md](SOUNDS.md) has the way) |
| **Never** | Non-commercial, "royalty free" without a real license text, or nobody knows where it came from |

## What helps most, in this order

| | What | For | License | Repo |
|---|---|---|---|---|
| 1 | **[Quixel Megascans on Fab](https://www.fab.com/sellers/Quixel%20Megascans)**, about 23,000 scans: walls, asphalt, ivy, rust, leaks, dead leaves, rubble | Everything the eighteen years did | Fab Standard License. Free again since Nov 2026 ([Quixel](https://quixel.com/news/update-megascans-are-going-free-again)). Any engine, also sold. Not to be passed on by themselves; sharing within the project through a private repository | **Closed box** |
| 2 | **[Poly Haven](https://polyhaven.com/license)** and **[ambientCG](https://docs.ambientcg.com/license)**: we use textures and some models, and there is far more (decals, leaves, HDRI skies, worn furniture) | The same, without the closed box | CC0 | Open |
| 3 | **[Universal Animation Library 1](https://quaternius.com/packs/universalanimationlibrary.html) and [2](https://quaternius.com/packs/universalanimationlibrary2.html)** by Quaternius, more than 250 moves, about two thirds of them free | Climbing through a window, the walk of the dead, fishing, farming, blows | CC0 | Open |
| 4 | **[CMU motion capture](http://mocap.cs.cmu.edu/)**, about 2,600 moves of real people | Falls, stumbling, climbing, slow walks | "May be copied, modified, or redistributed without permission." Take it from CMU itself: one converted copy elsewhere is marked non-commercial | Open |
| 5 | **[Sonniss GDC 2026](https://sonniss.com/gameaudiogdc)**, 347 sounds, 7.5 GB, plus the bundles of the years before | Guns, doors, weather, bodies | Royalty free, no credit needed, not to be passed on | **Closed box** |
| 6 | **Zombie moans on OpenGameArt:** [one](https://opengameart.org/content/zombie-moans), [two](https://opengameart.org/content/zombie-noises-and-moans), [three](https://opengameart.org/node/81246) | The voices we do not have | CC0 | Open |
| 7 | **[National Jukebox](https://www.loc.gov/jukebox/about)**, Library of Congress: real records from 1900 to 1925 | A record player, a music box, a radio that still plays | Public domain in the USA for what was published up to 1925; each January 1 another year is added. Other countries have rules of their own | Open, with title, year and label written down |
| 8 | **[Kokoro](https://huggingface.co/hexgrad/Kokoro-82M)**, a voice made by a computer, runs on Chris's own machine | A first voice for the radio loop, to try out | Apache 2.0 | What it says: open |
| 9 | **[Smithsonian 3D](https://3d.si.edu/cc0)**, real scans | Skulls (a white-tailed deer, for one), bones, shells for a cabin wall | CC0 for what is marked so | Open |

## Better than free

- **A real voice on the radio.** Chris, a friend or somebody with an old voice reads the loop into a phone. With crackle on it nobody hears the microphone. Get a yes in writing.
- **Chris takes the pictures himself:** cracked asphalt, moss, rust, peeling paint, leaves on a white sheet. His own photos have no license to check, and nobody else has them.

## Watch out

- **Never the real emergency tones.** The sound of the American alert system, or an imitation of it, may not be sent out for entertainment. TV stations and a zombie series paid for it. Our 2019 loop starts with crackle, a click and a voice.
- **"Free 3D model" sites:** ivy, bears and leaves there are mostly for sale, or nobody knows where they came from.
- **A free black bear with real fur was not found.** The ones that look right cost 20 to 550 dollars. Ours comes from WildMesh 3D (CC BY 4.0), and there is a newer version of it, with a free demo: read its license first.
- Mixamo: free to use in a game, but its files are not ours to put into a public repo. We do not need it with 3 and 4.

## Megascans in a browser game: not settled

The license wants a game to keep its players from pulling the files out. A browser game hands every picture to the browser, and anybody who knows where to look can save it. In 2025 somebody asked Epic about exactly that for a web app and was sent to read the license ([the thread](https://forums.unrealengine.com/t/can-i-use-3d-assets-from-fab-s-standard-license-in-a-revenue-generating-web-app/2453541)). So: the open ones (2) come first, and Megascans only after Epic says yes in writing. For a later version on Steam it is an easy yes.

Chris has an Epic account (Dec 31, 2026). Not on the laptop, and that does not matter: Fab is a website, no launcher needed.

## From the map people, what we have and what is still there

Already in the game: the shape of the land and the real roof heights (laser scans from an airplane, 2016), the aerial photo everything was traced from, rivers and lakes.

Still there, public domain: **the tops of the trees in the same laser scan.** Then the forest stands where it really stands, and as tall as it really is. The scan is from 2016, so eighteen years after 2019 every tree gets more on top.

The river, the weather and the animals of the real valley are in [REAL_VALLEY.md](REAL_VALLEY.md). **Chris said yes to all of it** (Dec 31, 1:11 PM).

## Next steps

1. First try in the game, with the open ones only: ivy, a leak below a window, asphalt, dead leaves.
2. If they are not good enough: ask Epic about the browser, then Chris claims what we choose on fab.com, so the license is his.
3. One private place for the closed box (Cloudflare R2, as planned for the sounds). Not before Chris says yes to it.
4. Moves for climbing through a window: look through both libraries before anybody makes one by hand.
