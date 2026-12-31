# The eighteen years, from the first day on

*Belongs to Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md). Goes with [NIGHT_IDEAS.md](NIGHT_IDEAS.md) ("Eighteen years on it"), [WHAT_BREAKS.md](WHAT_BREAKS.md) and [REAL_VALLEY.md](REAL_VALLEY.md).*

**Chris, Dec 31, 2026, 1:39 PM:** "Research on what happens day one, day two, day three. Not just 18 years after, but within those 18 years. So if this would actually happen in real life, we would literally see these things. We can paint this knowledge into the world and make it real." And: it may change what is being built right now.

## The one idea: everything has its year

Until now everything in town is simply "eighteen years old". From now on each trace has **a day on which it got there,** and what came later lies on top of what came earlier. A suitcase dropped in the first week is under eighteen autumns of leaves. A board nailed on in the ninth year is less gray than the one next to it. Nobody has to notice. It is why a place feels true.

**We have the tool already:** `age.ts` runs from 0 (2019) to 1 (today). One year is 0.056. So "since year 5" is `since(age, 0.28, ...)`. The numbers below go in there.

**And a present:** with everything on its year, the town can be shown in **any** year with that one number. So the photos you find and develop in the darkroom can be real pictures of our own town, taken in 2019, in the first winter or in year six. Suggested by Claude.

## The calendar

Marked with a link: looked up. Without one: common sense, or as far as Claude knows. Change it when you find better.

| When | `age` | What happens | What you still see today |
|---|---|---|---|
| **First hours** | 0 | The power goes. Cell towers run on batteries for [about eight hours, many for less](https://www.govinfo.gov/content/pkg/FR-2007-10-11/pdf/E7-20061.pdf). A fridge is cold for [four hours, a full freezer for two days](https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/emergencies/keep-your-food-safe-during-emergencies) | **Every clock that was plugged in stopped at the same minute, all over town.** Clocks with a battery stopped whenever theirs was empty. Candle stubs on plates. Coolers with nothing but a brown line inside |
| **First days** | 0 | The pumps stop. Pressure drops, [water is not safe any more, and sewage comes back up](https://www.epa.gov/system/files/documents/2023-05/PowerResilienceGuide_2023_508c.pdf). Stores are empty | Bathtubs, pots and trash cans that people filled with water, with a ring for each year it sank. A bucket next to every toilet. What people grabbed first is gone, the rest still lies there |
| **First weeks** | 0 to 0.01 | People leave. Pets and farm animals stay behind, that happened with [thousands of them in Fukushima](https://www.washingtontimes.com/news/2011/may/15/thousands-pets-abandoned-japan-nuke-zone/) | Official notices, painted arrows, suitcases. Doors left open for the dog, a big bag of dog food torn open on the porch. Orange X marks. Boards from inside, in a hurry, with whatever wood there was |
| **First fall and winter** | 0.02 to 0.05 | Leaves fill the gutters, water runs down the wall. At [about 20 °F](https://multco.us/file/46297/download) pipes burst. Mold starts [within one or two days](https://www.servicemasterrestore.com/servicemaster-recovery-on-demand-columbia/why-us/blog/2025/december/frozen-pipes-what-temperature-they-burst-and-how-to-stop-it) where it is wet | A stain below every bathroom, not a flooded house: there was no pressure left in the pipes. Furniture burned for heat, so chairs are missing at some tables. Beds pulled together around one stove |
| **Year 1 to 3** | 0.05 to 0.17 | Blackberries grow [15 feet high and up to 40 feet long in their first year](https://extension.wsu.edu/whitman/2013/11/himalayan-blackberry/) and root wherever a tip touches the ground. Moss on every shady roof. Animals move in: in Fukushima [monkeys broke into houses to stay warm](https://www.nationalgeographic.com/animals/article/wildlife-abounds-in-fukushima-nuclear-exclusion-zone), others [had their dens in them](https://news.uga.edu/?p=70261) | Fences are gone under green, not beside it. A nest in the couch. Animals that are not afraid of a house |
| **Year 3 to 7** | 0.17 to 0.39 | Moss [lifts the shingles](https://extension.oregonstate.edu/news/maintaining-moss-free-roof-takes-some-effort), the first roofs leak. Red alders are [30 feet high after five years](https://research.fs.usda.gov/treesearch/25470) on good ground | The first caved-in roofs are from here. What stood below has rotted away long ago and is green |
| **Year 8 to 12** | 0.44 to 0.67 | Alders reach [50 feet at ten](https://research.fs.usda.gov/treesearch/25470). Big animals grew in number [in the first ten years](https://www.ted.com/ideas/after-a-nuclear-disaster-then-what-a-surprising-look-at-the-animals-of-chernobyl-and-fukushima/) around Chernobyl. **The flood, in the tenth winter** ([REAL_VALLEY.md](REAL_VALLEY.md)) | The line on the walls in the low streets. Places where people held out for years: repaired twice, with different wood each time |
| **Year 13 to 18** | 0.72 to 1 | Roofs west of the Cascades look [seriously worn after 15 years](https://constructionreviewonline.com/knowhow/why-pacific-northwest-roofs-fail-early-the-moss-algae-and-ventilation-mistakes-that-cost-homeowners-years/). Most of the caving in happens now. Alders [near 80 feet at twenty](https://research.fs.usda.gov/treesearch/25470) | Fresh breaks: light wood, wet insulation on a bed that was dry two winters ago. Some of it comes down while you live there |

For comparison, real towns: in Pripyat the lawns between the houses [turned into woods within 27 years](https://file.scirp.org/Html/6-1620582_94052.htm), and after 33 the trees [reach almost to the rooftops](https://assets.atlasobscura.com/articles/pripyat-before-after) of its high apartment blocks. Many street trees are still fine.

## What this changes in what is being built now (for the laptop)

1. **The young alders are not young.** Today's plan says young alders in yards. After eighteen years they are **thin, straight trees of 40 to 70 feet, twice as high as the houses,** with a bare trunk and a small crown. That is the one thing that changes the skyline of the town, and it is the strongest sign of time we can show. **The game has the tree already:** its red alder (`land/plants/species.ts`) is 14 to 25 m high, which is just right. In a yard it only needs a thinner trunk and more of them close together.
2. **They only stand where the ground was bare:** gravel lots, garden beds, driveways, building sites, along a ditch. [Alder needs open soil to sprout](https://dendro.cnre.vt.edu/dendrology/USDAFSSilvics/191.pdf). In thick grass and under blackberries there are none. So a few groups, not one in every yard, which is good for the frame rate as well.
3. **The flooded streets are an alder wood.** Fresh mud is the best bed there is. They all sprouted in the same spring, eight years ago, so **they are all the same height, about 40 feet.** Whoever knows trees can read the year of the flood from them.
4. **Blackberries are taller than you,** up to 15 feet where they have something to climb, and in October they still have leaves.
5. **A hole in the roof decides what the room below looks like** ([WHAT_BREAKS.md](WHAT_BREAKS.md), 1). An old hole: plants on the floor, no furniture left. A new one: wet, dark, everything still there.
6. **Every plugged-in clock stopped at 4:20** (Chris, 1:46 PM). One number for the whole town. The power went before dawn, while everybody slept.
   - **Only clocks with hands and a cord:** kitchen, classroom, barber, old alarm clocks. The hands stay where they were.
   - Anything digital is simply dark: stove, microwave, clock radio (Chris noticed that).
   - Clocks with a battery ran on until theirs was empty, so each shows another time.
   - Nobody says a word about it.
7. Trees: Chris sees both versions before they go live, as always.

What each material does over the years, and the time lapse we check it with: [TIME_LAPSE.md](TIME_LAPSE.md).

**Order:** 4, 6 and the layers go in with what is being built anyway. 1 to 3 come right after the three lanes, with the tree tops from the laser scan, or the same trees get planted twice.
