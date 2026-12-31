# The real valley: what was measured there, in the game

*Belongs to Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md). What may be used and how: [FREE_THINGS.md](FREE_THINGS.md).*

**Chris, Dec 31, 2026, 1:11 PM:** "I want to make the world seem like the world. I want to add things that are beyond most games. My goal here is to make this world livable and living. If we can use it and advance it and make it our own, then let's just 100% go with it."

So: **yes to everything here.** Two limits, also from him: it takes nothing away from what is being built right now, and the laptop's three lanes are not interrupted.

## Why this one valley can do what others cannot

Other games make up their weather and their river. Here the river has been measured since 1924, and there is a weather station in the very town we built (how far back its days go: look it up when fetching). And our year already runs at its real pace from October 25 on ([SEASONS.md](SEASONS.md)). So every day in the game can be a day that really happened there.

## What there is

| | What was measured | What it becomes | Source | Rights |
|---|---|---|---|---|
| 1 | **The river,** every day since September 1924, at the Dalles Bridge, 1.3 miles from Concrete | It rises after days of rain and falls again. At high water the low bank is gone, and so is what lay there. Driftwood, brown water, a louder river. Later a flood that cuts off a road (said yes to in [NIGHT_IDEAS.md](NIGHT_IDEAS.md)) | [USGS 12194000](https://waterdata.usgs.gov/monitoring-location/USGS-12194000/), [NOAA's page for it](https://water.noaa.gov/gauges/conw1) | Public domain |
| 2 | **The weather in Concrete itself:** warmest, coldest, rain and snow of each day | The rain, the frost and the first snow come on days on which they really came | NOAA, station USC00451679, "Concrete PPL Fish Stn" | Public domain |
| 3 | **The tops of the trees,** from the same airplane laser scan our ground and roofs come from (2016) | The forest stands where it stands, and as tall as it is, plus eighteen years | [NOAA 51853](https://fisheries.noaa.gov/inport/item/51853), the points and not only the bare ground | Public domain |
| 4 | **What grows where,** in squares of 30 meters | Fir on the slope, alder and cottonwood along the river, field where there was field. The blackberries and the grass take what is open | [LANDFIRE](https://landfire.gov/) | Public domain |
| 5 | **Animals, water and weather, recorded in national parks,** also in the North Cascades up the road | An elk far off, coyotes at night, the valley at first light. Chris picks by ear | [NPS sound gallery](https://www.nps.gov/subjects/sound/gallery.htm), [North Cascades](https://www.nps.gov/noca/learn/nature/sound-clips.htm), [Rocky Mountain](https://www.nps.gov/romo/learn/photosmultimedia/soundlibrary.htm) | Public domain where the page says so. Credit: National Park Service |

And three things that need no data:

- **You hear where a sound comes from,** and a room sounds like a room. Being built since 1:15 PM, branch `wip/sound`, with the sounds we have.
- **A director in the background:** it sees how you are doing, gives you a breather after a close call, and sends something when it has been quiet for too long. It uses what is really around you and never puts anybody behind your back. Off for people who want it hard.
- **The old records** for a radio or a record player ([FREE_THINGS.md](FREE_THINGS.md), 7).

## How we make it our own

- **Eighteen years on top.** The data says how it was. The game says what became of it.
- **The dam in Concrete stands** (Chris, Dec 31, 1:24 PM: what was planned for it stays). One day a turbine turns there again, and the lamps on Main Street come on ([POWER_AND_WATER.md](POWER_AND_WATER.md)). It is full to the top, because nobody has opened a gate since 2019.
- **There was one big flood in those eighteen years** (suggested by Claude, waits for Chris's yes, so nobody builds it yet). An invented one. The low streets by the river show it: a brown line on the walls, all at the same height, a boat in a tree, cars pushed into a heap, sand on the floors. Main Street up the hill stayed dry.
- **Every number is there to be felt, not read.** No charts and no dates of real floods on the screen. Nobody is reminded of a real disaster.
- **One year is picked** and mixed so that the first five days are fun: the first evening is dry, the first rain comes when you have a roof.

## In this order

| | What | Who | When |
|---|---|---|---|
| 1 | Sound with a direction, rooms that sound like rooms | The chat, `wip/sound` | Now |
| 2 | Fetch the data once and keep it small: the river and the weather as one short list for a year, the tree tops as places and heights | The laptop, with `tools/map/fetch.py`: the chat's computer cannot reach those sites | **After** its three lanes are finished |
| 3 | The forest from the tree tops. Chris sees both versions before one goes live, and the frame rate stays: fewer trees far away, not more than today up close | The laptop | February, "The real Concrete" |
| 4 | Night and morning sounds from the parks, in "Try things out" | The chat builds it, Chris picks | August, or whenever there is a gap |
| 5 | The director | The chat | August, "Something is out there" |
| 6 | Weather and river, day by day | The chat | September, "Rain and a calendar" |

### For whoever fetches it

- River: daily values, both the flow and the height, for site 12194000. Look at which of the two really goes back to 1924, and write down the gaps.
- Weather: daily file for USC00451679. Days that are missing get filled from the nearest station, and that gets written down, too.
- Trees: the classified points of the tiles around Concrete. Highest point minus ground, one entry for each tree top, nothing on roofs. How much a fir grows in eighteen years: look it up, with a source.
- Only the small finished lists go into the repo. The raw files stay on the computer, as with the aerial photo.
