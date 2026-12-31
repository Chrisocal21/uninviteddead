# What breaks when nobody looks after it

*Belongs to Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md). Goes with [REAL_VALLEY.md](REAL_VALLEY.md).*

**Chris, Dec 31, 2026, 1:35 PM:** "Let's use everything we can use. Is there anything that could be a guide to what happens when things are not being maintained? Things they've tested, that we can pull and use in this game to make it more eventful."

Yes. Engineers write down how things fail, so that others notice in time. We turn that around: **the player learns to read the signs, and whoever reads them gets out, or uses it.**

## They are not events, they are the world

**Chris, 1:38 PM:** "Not necessarily events. They make the world, they make it realistic. Rain, snow, earthquakes, they happen when you're least expecting it. That's a natural disaster, quote unquote."

So **yes to the snow, the road and the earthquake,** and this is how they work:

1. **The game never announces them.** No message, no marker, no name, no countdown, no reward, nothing in the goals. A [world event](WORLD_EVENTS.md) like the supply drop is something somebody does. This is just weather and ground.
2. **They have causes, not a timer.** The roof gives in because it is rotten, and it snowed for three days. The road goes because it rained for a week and the pipe was clogged. Only the earthquake has no cause you could see. It simply comes.
3. **It happens whether you are there or not.** Often you only find what is left: you come home and the road is gone, or a house you know has no roof any more.
4. **The signs are there for whoever looks,** and nobody points at them: a ceiling that hangs lower, a pond on the wrong side of the road. For an earthquake there are a few seconds at most, when the birds go up.
5. **You can do something about it,** with things you have anyway: a shovel, a post, a saw.
6. **It stays.** What came down is down, also after loading, and for both players the same.
7. **It is loud,** so the dead have an opinion on it.
8. As rare as it is in real life, only a little more often. Two quakes in a year you can feel are plenty. **Your own house never comes down without days of signs,** or people lose what they built and do not know why.
9. **But it can come down, if you ignore the signs for days** (Chris, 1:39 PM: yes). What was inside can be dug out of the pile.

## Your homes, and the box that keeps them standing

**Chris, Dec 31, 1:44 PM: "a definite must."** If nobody lives in your house, it goes down over time, like everything else in the world, and all of them equally: the first house, a camp, a place in another town.

- **The box.** You put in what the house needs, and it holds its state as long as the box is not empty. "100%" does not mean it looks new. It means it stays as good as you made it.
- **The box says for how many days it lasts.** Fill it well and go away for a long time without worrying. That is the point of it.
- Every home has its own. It is not the resupply box for your pack ([NIGHT_IDEAS.md](NIGHT_IDEAS.md)).
- What goes in (suggested by Claude): boards, nails, tarps, a bucket of tar. A big house needs more, a leaking roof needs more, a wet fall needs more.
- When it is empty (suggested by Claude): nothing for some days, then gutters and boards, then a leak, and only weeks later a ceiling. The same rules as for every house in town, so you know the signs.
- Nobody has to be near it for that: it is worked out when you come back, from the hours that have passed.
- Somebody who stays at home, for example your companion, keeps it up without the box (suggested by Claude).

**Open: which days?** Chris said real ones: 100 days in the box, 100 days on the calendar, whether you play or not. Claude's advice: **the clock only runs while somebody is playing in that world.** A day in the game is 24 minutes, so 100 days are 40 hours of playing.

- A save is one moment. When you load it, the fire still burns and the food is as fresh as it was. If only the house got older meanwhile, that would not fit.
- Somebody who has no time for half a year comes back to a ruin and does not come back a second time. On Conan's own servers a base [falls apart after one to two weeks](https://www.pcgamer.com/games/mmo/dune-awakening-base-decay), because many strangers share one map there. We do not have that problem.
- A save file that lay in somebody's mail for a month would lose a month.
- Whoever wants it anyway can turn it on: "The world goes on without you".

## What the tests and guides say, and what we make of it

| | What really happens | What it is in the game | Source | Basket |
|---|---|---|---|---|
| 1 | **Wood rots only while it is wet.** Above about 30% water it decays, below 20% it does not. Floors and roofs under a leak have rotted through in two or three years, dry ones last for centuries | **A house dies from the hole in its roof downward.** Hole in the roof: the floor below is soft, the ceiling hangs, the stairs give way. Roof whole: after eighteen years dusty, and fine. So you see from the street whether a house is worth it, and it tells us which houses cave in and which do not | [Forest Products Laboratory](https://www.fpl.fs.usda.gov/documnts/pdf2002/morri02a.pdf), [Canadian Building Digest 111](https://web.mit.edu/parmstr/Public/NRCan/CanBldgDigests/cbd111_e.html) | February, with the caved-in roofs |
| 2 | **A roof with too much snow on it warns you.** Ceilings sag, and it can be seen before it fails | **Snow night.** The ceiling hangs lower than yesterday, it creaks, a door sticks. Shovel the roof, put a post under it, or get your things out. Or leave it to the dead inside | [FEMA P-957](https://www.govinfo.gov/content/pkg/GOVPUB-HS5_100-PURL-gpo59955/pdf/GOVPUB-HS5_100-PURL-gpo59955.pdf) | December, "The whole winter" |
| 3 | **A pipe under the road clogs, and the stream takes the road.** The Forest Service studied it on roads in Washington and Oregon | **The road that goes.** After days of rain there is a pond on the wrong side of the road. Pull the branches out of the pipe and it drains, loudly. Leave it, and one morning the road is gone and you drive around. Little work, and it saves your way home | [Forest Service](https://www.fs.usda.gov/t-d/pubs/html/wr_p/98771807/98771807.htm) | September, "Rain and a calendar" |
| 4 | **Bridges mostly fall because the river digs out their feet.** The most common cause in the USA | A bridge that hangs crooked at one end. On foot yes, with the truck no. No rebuilding (Chris) | [Forest Service and FHWA](https://www.fs.usda.gov/eng/pubs/html/98771207/98771207.html) | May, "Roads and wheels" |
| 5 | **There is an active fault** between Darrington and Mount Vernon. USGS has worked out how hard a quake of about 7 on it would shake each place | **The ground shakes.** The birds go up first, then it goes quiet, then ten seconds. Shelves empty themselves, weak roofs come down, one shut place stands open. Every one of the dead starts walking. An invented quake, no real one | [USGS scenarios](https://earthquake.usgs.gov/scenarios/catalog/wa22/) | August, "Something is out there" |
| 6 | **Dams:** plants block the overflow, gates stop working, the water goes over the top | The one flood, and the full lake above Concrete ([REAL_VALLEY.md](REAL_VALLEY.md)) | [FEMA](https://fema.gov/sites/default/files/2020-08/fact-sheet_dam-awareness.pdf) | February |

**Status:** 2, 3 and 5 are a yes from Chris (1:38 PM), as part of the world and not as events. 1 says how the caved-in houses are picked, and they are in the plan already. 4 is a suggestion by Claude. How each one plays is a suggestion, too.

## Papers and marks that look right

- **What we may take:** the words and the pictures of most FEMA and CDC guides, for evacuation notices, shelter rules, "boil your water".
- **What we may not take: their logos and seals.** FEMA, Homeland Security and the health department (CDC) all want to be asked in writing first. So our notices get a made-up office of the county, with its own stamp. Red Cross: neither the words nor the sign.
- **The X on the door.** Search teams spray one line when they go in and the second when they come out. Left: who. Top: when. Right: what is dangerous. Bottom: how many people. In the game the first weeks have these, neat and in orange. Later marks are painted by hand, by people who had no code. So you see where the official help stopped. Never with a number of dead children, and not copied from a photo of a real disaster. ([Field guide](https://webarchive.library.unt.edu/web/20161122182233/https://www.fema.gov/pdf/emergency/usr/usr_23_20080205_rog.pdf))
- **The CDC really published a zombie comic** in 2011, "Preparedness 101: Zombie Pandemic", to get people to pack an emergency kit, and it is [public domain](https://stacks.cdc.gov/view/cdc/6023). It can lie in a house, a clinic or the school, without the department's logo. Nobody in town had taken it seriously.
