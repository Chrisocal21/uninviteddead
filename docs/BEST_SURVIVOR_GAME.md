# How we make this the best survivor game
*The map of all parts of the plan is in [MASTER.md](../MASTER.md).*

Research and plan, Dec 29, 2026. Nothing in here is approved or started: it is what to choose from. Chris asked how the best games do traders, open worlds and building, and how to blend it all into one game that looks clean, feels lived in and lets people create.

**How to read it**
- A line with a link is a fact from a page we read. The year or version is there when it could have changed.
- Everything without a link is our own judgment. That goes for all of "Our trader", the list of things to place, the tools and the order of work. Numbers there are first guesses to test.
- "Now" means what is on `main` at commit 69b4a62, checked in the code or the docs.
- Other helpers are already on buildings, roads, cars, props, trees, weapons, shop insides, the drive between the towns and speed. This file says what to aim for there and does not plan it again.

## 1. The short version
The 10 things that matter most, in order.

1. **Finish the day we already have.** Cook, eat, sit, sleep, light a lamp: all of it should work and feel good. We have 12 tested recipes and 4 good effects that the game does not use yet. Proof: VEIN's promise is "You can interact with nearly everything you can see", and 88% of its 9,168 English reviews are positive ([Steam](https://store.steampowered.com/app/1857950/VEIN/)).
2. **One tool that picks up and puts down anything.** A home is yours when the sofa stands where you want it. Proof: The Long Dark added this in December 2024, in over 100 places ([GamingOnLinux](https://gamingonlinux.com/2024/12/survival-game-the-long-dark-gets-a-big-update-with-a-deep-safehouse-customization-system)).
3. **From ruin to home.** Sweep it, mend it, light it, and see the before and after. Proof: the big building spot in Forza Horizon 6 is an abandoned country home you are asked to restore ([Xbox, 2026](https://news.xbox.com/en-us/2026/01/22/forza-horizon-6-developer-direct-breakdown-interview/)).
4. **A trader you visit, not a list you open.** Real things on real shelves, a face, a place with hours. He never sells the shortcut. Proof: in Red Dead Redemption 2 you "buy out of the catalogue or browse the shelves" ([Red Bull](https://www.redbull.com/us-en/red-dead-redemption-2-cool-details)).
5. **Two towns that need each other.** Each trader wants what the other town has, so the truck, the road and the load all matter. Proof: 7 Days to Die ties each trader to one kind of land ([V1.0 notes, 2024](https://7daystodie.com/v1-0-official-release-notes/)).
6. **Light, fog and sound before more shapes.** They cost little and change every picture. Proof: in GTA V the far city lights are small glowing stickers, and a whole far district is one single draw ([frame study](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study-part-2/)).
7. **The truck is somebody you look after.** Proof: Pacific Drive, "You take care of the car, and it's going to take care of you" ([Game Developer](https://www.gamedeveloper.com/business/how-pacific-drive-uses-a-diegetic-ui-to-help-players-fall-in-love-with-a-car-)).
8. **The world goes on without you, and remembers you.** Proof: a GTA VI review calls it "just the world responding to what I did" ([GamingTrend, 2026](https://gamingtrend.com/reviews/grand-theft-auto-vi-review/)).
9. **Good reasons to start again.** Several saves, start situations, your own rules. Proof: 7 Days to Die V3.0 has 150 settings and 11 ready-made ways to play ([Nodecraft, June 2026](https://nodecraft.com/blog/game-news-tips/7-days-to-die-v3-0-brings-big-sandbox-changes)).
10. **Every action feeds two others.** If a new thing does not, leave it out. Proof: in Valheim a nicer home makes you last longer outside it ([PC Gamer](https://www.pcgamer.com/increase-valheim-comfort-level-max)).

## 2. Where we stand
| Part | Ours now | How the best do it | What closes the gap |
|---|---|---|---|
| Trading | None. His body and two moves are ready | RDR2: shelves and a catalogue. 7 Days to Die: hours, stock, jobs | Part 3 |
| Placing things | 14 house pieces and 89 things for the home, moved with all that is in them, with undo (Dec 30, 2026) | The Long Dark, VEIN: move what is there | Sit and lie on them, save a design (part 6) |
| Fixing a mistake | Take down, turn, copy, rows up to 10, change a piece where it stands, undo and redo (Dec 30, 2026). No nudge | Satisfactory: nudge by 1 m or 0.5 m, take down 50 at once | Nudge (3.5) |
| Using things | Fridge, sink, toilet, taps and chests open. You cannot sit or lie on furniture | VEIN: nearly all of it works | Sit, lie, switch, wind up |
| Cooking | 12 recipes over any fire, raw to burnt, and 4 effects you feel for hours | Valheim: an effect you feel for minutes | H.21, H.30 step 2 |
| A home | Shut the doors and sleep there: yours. 30 shared places | Valheim: a nicer home gives a longer effect | "Home feeling" (part 5) |
| Cleaning up | None. Taking over a town house is planned (3.0d) | Forza Horizon 6, The Long Dark | Ruin to home (part 5) |
| Sharing builds | None. Each piece is already saved as a short row of numbers | Forza: number codes. Dune: copy a whole base | A text code (part 6) |
| Starting again | One save, 3 levels of difficulty | 7 Days to Die: 11 presets and your own | Saves, starts, rules (part 4) |
| After the goals | 23 goals, the last is 10 hordes. Then nothing | GTA VI: gyms, golf, hunting, a life beside the story | "Pick a dream" (part 4) |
| Things that find you | A horde every fifth night, strays, animals | GTA VI: one event sets off the next | 10 small events (part 4) |
| Finding your way | Compass, round map, phone map. No marks of your own | Zelda: landmarks. Ghost of Tsushima: wind | Smoke, lights, paint marks, M.6 |
| Light and weather | Day, night, fog, woods mist. No rain, no wind you can see | RDR2: fog, clouds and light beams stand out | Part 5 |
| Sound | Birds, woods, lake, river, night, owl, wind. No music | Not researched | Rooms, floors, far sounds (part 5) |
| Driving | 3 trucks, weight in the bed, wheelspin, dust, lights, noise the dead hear. No fuel use, damage or horn | Pacific Drive, DiRT Rally 2.0, GTA VI | Part 7 |
| Menus | Being redrawn as real worn things (MENU_LOOK_BRIEF) | Pacific Drive: do it by hand, not in a menu | On the right track |
| Speed | High: 35 to 37 fps on the strong chip. Low: 43 to 64 on the small one | 60 | The speed helper is on it. Nothing here may undo it |

## 3. Traders
### What the best do
| Game | How it works | What we take from it |
|---|---|---|
| 7 Days to Die | Open 4:05 to 21:50, then you are put outside ([help page](https://help.freakhosting.com/games/7-days-to-die/trader-protection-and-opening-hours)). Restock every 3 days. 10 jobs a step, and each step pays 2,000 coins and one item you pick ([fan guide, V3](https://wiki.7d2d.net/guides/restore-classic-feel-v3-sandbox-settings.html)). Each has a specialty: food, medicine, tools, guns, armor ([guide, 1.0](https://bisecthosting.com/blog/7-days-to-die-1-0-traders-locations-quests-rewards)) | Hours, a small stock, a specialty, a reward you choose |
| Red Dead Redemption 2 | A keeper you hurt still wears the bandage on your next visit ([Red Bull](https://www.redbull.com/us-en/red-dead-redemption-2-cool-details)). The trapper only takes perfect hides and makes clothes of them ([Shacknews](https://www.shacknews.com/article/108141/trapper-locations-in-red-dead-redemption-2)). Camp upgrades cost $30 to $325, and 20 camp decorations are made from hides ([RDR2.org](https://www.rdr2.org/guides/camp-upgrades-guide/)) | He remembers. What you hunt becomes something for your home |
| Resident Evil 4 | A warm face in a hostile place. In the 2023 version he cannot be hurt and your gun lowers. Players made a mod to stop him hurrying them ([Wikipedia](https://en.wikipedia.org/wiki/Merchant_(Resident_Evil))) | Cannot be hurt. Never rush the player |
| Escape from Tarkov | 4 trust levels, from your level and your standing. Having to trade a set amount was dropped in August 2026: it had been a bottleneck ([GamesLikeFinder](https://gameslikefinder.com/article/tarkov-level-traders/)) | Trust comes from what you do, not from how much you buy |
| The Long Dark | "A voice on the radio." Some new things for your home only come from him, and you can turn him off ([dev diary, 2024](https://www.thelongdark.com/?p=4737)). Trust opens his story ([Shacknews](https://shacknews.com/article/142391/the-long-dark-raphael-van-lierop-interview-2024)) | The trader and decorating belong together |
| Vintage Story 1.21 | 9 kinds of trader, 8 to 14 things each. A delivery every 7 days with the time shown, and a red cross on what is sold out ([wiki](https://wiki.vintagestory.at/Trader)) | Small stock, a clear next date, honest gaps |
| Satisfactory | Turns surplus into coupons ([Sink](https://satisfactory.wiki.gg/wiki/AWESOME_Sink)). The shop sells mostly looks: street light 1, signs 2, catwalks 5 ([Shop](https://satisfactory.wiki.gg/wiki/AWESOME_Shop)) | Too much of something should buy beauty, not power |
| Dune: Awakening | A saved base is an item you can give away or sell ([official](https://duneawakening.com/?p=7758)) | Designs are worth something |
| VEIN | No traders yet: they "have yet to be developed" ([Steam](https://store.steampowered.com/app/1857950/VEIN/)) | The game closest to ours has not done this |

### What goes wrong
- **He is too good.** Conan's trade caravans: "loot doesn't really matter" and "the game was more fun when it was harder" ([forum, 2023](https://forums.funcom.com/t/im-bored-due-to-caravans-making-it-too-easy/228219)). They were taken out with the Age of War Chapter 2 update ([Gamer Guides](https://www.gamerguides.com/conan-exiles/guide/getting-started/basics/merchant-locations-age-of-war-conan-exiles-update)). Before 1.0, 7 Days to Die players said traders made crafting pointless ([Steam, 2024](https://steamcommunity.com/app/251570/discussions/0/4417550166392300429)).
- **He becomes the game.** Players call it a "trader quest treadmill", and buildings that refill for jobs kill the wish to explore ([official forum, 2025](https://community.7daystodie.com/goto/post?id=596769)).
- **He is always there.** Every store in GTA VI is open 24 hours, and a reviewer found that it stood out in a world this lifelike ([Kotaku, 2026](https://kotaku.com/grand-theft-auto-6-the-kotaku-review-2000757842)).
- **He is a list.** Two long columns and a number. You forget the place the moment you leave.

### Our trader
**Who.** One in each town, called "the trader" until Chris names them. No backstory until Chris wants one.
- **Concrete: the closed clinic** (as planned in WHATS_NEXT). The man with the gray beard and work vest, `people/trader.glb`. He has medicine, seeds, paint, glass, curtain cloth and recipe pages. He is always short of fresh food.
- **Changed again, Jan 1, 2027: she is parked,** out for now and kept for later. The first trader is the man with the camp by the dirt road ([CAMP_AND_CRAFTING.md](CAMP_AND_CRAFTING.md), number 8). What stood here before:
- **Changed by Chris, Dec 31, 2026, 9:27 AM ("Definitely"): the first trader is a grumpy old woman with a barge on the Skagit.** She ties up at the landing by Concrete every few days, and only on those. She trades hard, remembers whether you were fair, warms up slowly, and keeps the good things for you when you brought what she was short of. She hears what goes on up and down the river, so she is also how you learn what is out there. Everything below about fair swaps, five signs and never being too good holds for her too. We have no old woman among our people yet (`people/` has one woman, with a white shirt), and no barge.
- **Rockport: the river trader.** Our `people/fisherman.glb` has 52 bones with fingers, so he can use the same moves. He has rounds, smoked fish, hides, rope, lures and truck parts. He is short of medicine, tins and tools.

**Where.** From the street it is a dead building. Five small signs give it away: light between two boards, swept steps, a worn path to the back, a camera, a clean lock. Round the back: a gate, a steel door, a hatch at eye height.

**When.** 7:00 to 19:00, about 12 real minutes of each 24. A shut door is never a dead end: at night there is a drop box. Leave goods, chalk what you want, and it is ready in the morning.

**Paying: barter you can see**
- You put things in a crate on the counter. An old kitchen scale beside it tips as your side gets heavier. When it is enough he nods.
- Point at a thing on a shelf and its paper tag turns to you. It shows no number. It shows two fair swaps from what you carry: "2 trout, or 1 pack of painkillers". One key takes the swap. That is quicker than any list.
- Too much on your side? He gives small change: matches, twine, a bandage.
- Start values to test, with a fresh trout as 4: plank 0, nail 0, crop 1, tin 3, raw meat 4, cooked meat 6, stew 10, bandage 4, painkillers 6, first aid kit 14, 6 pistol rounds 8, 2 shells 8, seeds 5, full gas can 12, truck part 30. Planks and nails are 0 because the map has 13 to 20 times what you need (BALANCE.md).
- He gives half of that at first, then 60%, 70% and 80% as trust grows.

**Prices that depend on need**
- A chalkboard names two things he is short of. They count one and a half times, until he has enough.
- Each more of the same counts for less: 3 at full, 3 at three quarters, then half. After 10 he says no until the next delivery.
- **The rule to test:** what he gives for a thing is never more than 95% of what he asks for it. So no round of swaps at one trader leaves you with more. Between the two towns you can gain, but only as much as one chalkboard asks for, once per delivery. That is the pay for the drive.

**Stock and restock**
- 10 to 14 kinds of thing, 1 to 6 of each. You see all of it. Take the last one and the shelf is empty there.
- A full delivery the morning after a horde, a small one two days later. That is about every two hours of play, and once between. A tag on the door says when.
- Rounds come only with the full delivery: at most 12 for a pistol and 4 shells. With all there is to find, that makes about 340 to 550 shots over 10 hordes. Their 320 dead take 320 perfect shots, or up to 1,280 (BALANCE.md). So boards, blades and shoves stay needed.

**Trust in four steps, shown in the place and never as a bar**

| Step | How | What changes |
|---|---|---|
| Stranger | From the start | You trade through the hatch: a tray with 6 things |
| Known | Fair swaps on 3 different days | The door opens. Front room, scale, chalkboard, corkboard with jobs |
| Regular | 2 jobs, or swaps on 8 days | The back shelves: truck parts, recipe pages, better seeds. One shelf is yours: ask for a thing and it comes with the next delivery |
| Friend | 4 jobs | Small credit. You may park in his yard. He gives you a thing for your home that nobody else has, and a note that makes you Known in the other town |

Trust never fades because you were away. You lose a step only by taking things without paying.

**Jobs.** Slips on the corkboard, two at a time, no clocks. Pick one of two rewards. Never needed for a goal, and a job never refills a house.
- *Bring:* 3 hot meals, a clean hide, a wall clock that works.
- *Mend:* board his window, get his generator going, put a bulb back over his door.
- *Carry:* a crate to the other town in your truck bed. It rattles, and it can break if you drive badly.

**Walking in.** One room, a bell on the door, warm light, a stove, shelves to the ceiling on two sides. He looks up. He says one short line in text about what you did: the horde last night, how long you were gone, the deer on your shoulder. About 20 lines are enough if they are true. The shop insides now being made can already stand goods on a shelf (`fillShelf` and `putGood` in `goods.ts`): use that, so the shelf is the stock.

**The dead and the horde**
- If any of the dead are after you, the hatch stays shut: "Not with company." So he is no hiding place, and nobody can use his door to kill them.
- The dead never go for his building. Your gun lowers when you look at him.
- On horde day he shuts at 15:00 and chalks "After." His light goes out. The next morning he opens early and is short of everything, so what you bring counts more.

**What he ties together**
- *Food:* a cooked meal is worth more than what went into it. Cooking becomes money.
- *Building:* he sells what makes a house yours (paint, glass, cloth, odd things for the wall), never walls.
- *Driving:* the other town's shortage is your load. His parts fit your truck.
- *Weapons:* a few rounds, a sling, a whetstone. Never the best gun.
- *The other town:* notes and crates go both ways.

**The smallest first version that is already good**
1. The clinic, Concrete only. The back door opens in the daytime. No hatch, trust or jobs yet.
2. One room with 12 kinds of thing really on the shelves. Point at one, see two fair swaps, press one key.
3. The scale and the crate for your own offers, and the falling worth of "one more".
4. Hours, the delivery after a horde, "Not with company", cannot be hurt.
5. Values, stock and deliveries as plain rules in `game/src/trade/`, with the "never more than you started with" test. All of it saved.

**Then, in this order:** chalkboard, hatch and trust, drop box, jobs, the river trader, carry jobs, the shelf that is yours.

## 4. Hooks that respect the player
A hook is a question the player wants answered: what is behind that hill, will the wall hold, what will this room look like with a lamp in it. Nothing else.

**What the best do**
- Zelda's makers used three sizes of shapes: big ones as landmarks, middle ones to hide things behind, small ones for rhythm. When a row of towers led the way, testers felt pushed along. Places that pull in different ways fixed it ([notes from their 2017 talk](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399)).
- Forza Horizon 6 opens with about 10 minutes of its best moments. Then you start as a tourist, not a star ([Xbox, 2026](https://news.xbox.com/en-us/2026/01/22/forza-horizon-6-developer-direct-breakdown-interview/)).
- An early mission in GTA VI is tidying a living room and moving a TV ([Kotaku](https://kotaku.com/grand-theft-auto-6-the-kotaku-review-2000757842)). Quiet work is a hook too.
- 7 Days to Die swapped its tutorial for a list of over 120 small challenges ([V1.0 notes, 2024](https://7daystodie.com/v1-0-official-release-notes/)).
- Ghost of Tsushima lets the wind point the way, to "keep the screen as clean as possible" ([Android Central](https://www.androidcentral.com/ghost-tsushima-creative-director-interview)).
- Rockstar wanted RDR2 to feel "like this was a place to live" ([Wccftech](https://wccftech.com/rdr2-intimate-grounded-you-can-get-lost/)).

**First 10 minutes.** No wall of text. One line at the top left, as now.
- Minute 1: a view with three things to be curious about: smoke, a light in a window, the old bridge.
- Minutes 2 to 5: the first house. A fridge, a tap, a drawer. One of the dead behind a door you can shut.
- Minutes 5 to 8: a fire, a hot meal, a warm sound. The first nice moment comes early, not only the first scare.
- Minutes 8 to 10: dusk begins, and the clock says how long you have. You choose a house.

**First hour.** The first night in a boarded room. In the morning it is yours, and the game asks one question: where do you want the bed? That is the first use of the move tool. Then the truck, and a chalk mark that leads to the back door of the clinic.

**First week.** The five-day beat is about two hours of play: find, build, trade, horde, morning after. Each sitting of 30 minutes should finish one thing and start one. Always show three sizes of goal: the next step, this horde, your dream.

**Pick a dream, for when the 23 goals are done.** Choose one, change it any time. Each is 8 to 10 things you can see in the world, not a counter.
- *The farm:* feed a full table for a week from your own ground.
- *The street:* five houses clean, painted and lit.
- *The workshop:* every bench, and a truck built your way.
- *The river house:* a home in Rockport with a dock.
- *The shop:* your own stand, full, with a sign (5.7).
- *The stronghold:* the maze and the Open House (phases 0, 1 and 3).

**Ten small things that find you.** Smoke on a hill. Birds going up where the dead walk. A deer that runs from something. Knocking inside a shut house. A light that was not there yesterday. A car alarm far off. A tree down across the road. Strays that followed your engine home. A parcel on your porch from the trader. A door you shut, standing open. One every 6 to 10 minutes at most, never two at once, never in the middle of building.

**Why start again.** Project Zomboid has presets, plus challenges with fixed starts such as wounded or in the middle of winter ([guide, 2026](https://build42guide.wiki/start/build-42-game-modes)). In State of Decay 2 a finished group leaves a gift for the next one ([Gamepressure](https://www.gamepressure.com/state-of-decay-2/legacy-boons/z0afcf)). In 7 Days to Die players name and share their own rules ([Nodecraft](https://nodecraft.com/blog/game-news-tips/7-days-to-die-v3-0-brings-big-sandbox-changes)).
- **First of all: several saves.** Today there is one, so starting again costs you your home.
- **Start situations:** 1. The usual morning. 2. Rockport first. 3. One hour before dark. 4. Nothing in your hands. 5. A truck and an empty tank. 6. The house is yours, and the horde comes tonight. 7. Locked in a shop, the dead outside. 8. A garden and no guns. 9. The trader's helper, with a job. 10. Alone, no companion.
- **Ways to play,** all from the plain numbers in `life/level.ts`: *Builder* (free pieces, the dead only if you want them). *Quiet valley* (hardly any dead, hunger as normal). *Loud valley* (a horde every third night). *Scarce* (half the finds). *One life* (the run ends, its photos and designs stay). *My rules* (8 sliders, and a code to share).
- **Challenges, each with a clear end:** Ten days without a shot. Only food you grew, caught or hunted. All 12 dishes. Walk to Rockport and back in one day. A horde with no board broken. A photo of every animal. Swap one trout up to a ram bumper. One house from ruin to home before the first horde. A whole street lit. Fifty nights.
- **What carries over:** saved designs, the recipe book, photos. Never strength or loot.

## 5. What makes a place feel livable
**Home feeling.** In Valheim the rested effect lasts 7 minutes, plus 1 for each point of comfort. Points come from things within 10 m, and a second chair adds nothing ([PC Gamer](https://www.pcgamer.com/increase-valheim-comfort-level-max)). Ours, in words: "Bare", "Livable", "Cozy", "Home". Each step makes the *rested* and *warm* effects last longer (both are in `camp/recipes.ts`). Dirt and holes take away, light and a fire add.

**Somebody lives here.** Conan Exiles has helpers who look for a seat, a fire, a bed and their work once the day's job is done ([official](https://conan-exiles.com/blog/1288/exiles-breathe-life-into-your-stronghold-with-living-settlements/)). We have one companion, so do it well: they sit, cook, sweep, play darts, and use what you placed.

### From ruin to home
The makers of PowerWash Simulator hear one word most, "Satisfying", and let players work "at their own pace" ([Kotaku](https://kotaku.com/powerwash-sim-devs-on-making-cleaning-fun-advanced-cro-1847319502)). So nothing attacks because you scrub, and there is no timer.

1. **Air.** Open the windows. The dust in the light moves, the sound changes.
2. **Bag the junk.** Paper, cans, broken chairs. Some of it is scrap you keep.
3. **Sweep.** Leaves and glass go, stroke by stroke, and the floor shows its real color.
4. **Pull the ivy and moss** off the front and the steps.
5. **Wash the windows.** Each one lets more light into the room. This is the best moment, so make it slow.
6. **Scrub** stains and mold. A patch gets lighter where your hand goes.
7. **Mend.** New glass, a hinge, a stair, the hole in the roof.
8. **Paint and paper.** Two walls change a room more than ten things in it.
9. **Bring it in.** The bed, the table, one lamp, a picture you took.
10. **First fire, first light.** The windows glow from the street. The room goes from hollow to soft.

- The last three spots light up softly when you ask, so nobody hunts for one missed stain. The phone takes a "before" picture by itself at step 1. At step 10 it lays the two side by side.
- Dirt is a painted layer with holes wiped into it, one small picture per room, so it costs almost nothing.
- Never needed. A dirty house keeps the dead out just as well.

### Looks: what gives the most for the least
One frame at 60 fps is 16.7 ms. Measured here: each separate thing drawn costs about 0.03 to 0.04 ms, every time it is drawn, and shadows draw it again. Others see it too: 4,000 separate shapes took twice as long in our drawing system as in the older one ([three.js forum, 2026](https://discourse.threejs.org/t/webgpurenderer-2x-slower-cpu-and-5-10x-slower-first-frame-than-webglrenderer-on-many-mesh-scenes-r183-same-on-both-backends/91904)). "Free" means under 0.2 ms by our guess. Measure each one.

| # | What | Why it works | Cost |
|---|---|---|---|
| 1 | One table for each hour: sun, sky, fog, shade, brightness. Pick 8 good moments by eye | Everything agrees with everything else, so it looks meant | Free |
| 2 | Fog in layers, thicker in the valley, tinted by the sun | GTA V's fog hides how simple the far buildings are ([study](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study/)). It also fixes our flat far hills | Free |
| 3 | Glows as stickers: windows, lamps, fire, far lights | GTA V: dots of 32 by 32, drawn all at once ([study](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study-part-2/)) | 1 or 2 draws for all |
| 4 | A soft dark patch under each thing that stands on the ground | Without it things float | 1 draw, merged |
| 5 | Detail only near the eye: handles, sills, counters, the dash. Plain walls further off | You stand 1 m from a door and 40 m from a roof | Saves draws |
| 6 | Clean, with dirt only where there is a reason: under a sill, along a gutter, where feet go | Chris wants clean. Random dirt looks like a mistake | Free |
| 7 | Wind: curtains, leaves, smoke and signs move a little. Rain when Chris wants it | A still world looks like a photo | Free. Rain about 1 ms |
| 8 | Hands on everything: each use has a hand, a sound and a small view move | It sells every object. We have the anchors for it | Free |
| 9 | Sound that knows the room: hollow when empty, soft when furnished. Steps by floor | You notice a home with your ears first | Free |
| 10 | A last color step: slightly warm light, slightly cool shade | One look over all the helpers' work | One small step |
| 11 | Paths that wear in where you walk, at home only | RDR2 keeps a picture of the mud people walked in ([study](https://imgeself.github.io/posts/2020-06-19-graphics-study-rdr2)). Ours is one small one | 1 small picture |
| 12 | Soft shade in corners and mirrors in puddles (G.3) | Pretty, but it is work for the whole screen | 1 to 2 ms, High only |

- **Composition:** at each street corner ask what the one big thing is, what frames it, and where the light comes from.
- **Lamps:** only 3 real ones, for good reasons. Every lamp in part 6 is a bright bulb, a glow sticker and a painted pool of light. The real "home" lamp goes to the one nearest to you.
- **Out of reach, so do not chase it:** light that bounces for real, clouds you fly through, filmed actors for every move, thousands of different objects in view. One GTA V frame has over 4,000 draws ([study](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study/)). We have room for a few hundred.

## 6. Building and things to place
**Rules for everything you can place**
1. **It does something.** Even a gnome does one small thing.
2. **It moves with what is in it.** VEIN added this in December 2026 ([Supercraft](https://supercraft.host/blog/vein-0-026-homesteading-servers/)). In Project Zomboid you had to empty it first ([guide, 2023](https://gamerempire.net/project-zomboid-how-to-pick-up-and-move-furniture/)).
3. **You always get it back.** Forza Horizon 6 returns what a prop cost when you delete it ([Xbox](https://news.xbox.com/en-us/2026/01/22/forza-horizon-6-developer-direct-breakdown-interview/)).
4. **Big things take two hands,** the companion or the hand truck. True size, true weight.
5. **Same things are drawn together.** A home holds about 300 things, and the game shows how much room is left.

### The build tools we need
What others have. Satisfactory holds the ghost still so you can look at it, nudges it, copies with one click and takes down 50 at once ([wiki, Dec 2026](https://satisfactory.wiki.gg/wiki/Build_Gun)). Conan Exiles Enhanced builds straight from boxes nearby and relaxed its rules on overlap ([notes, May 2026](https://forums.funcom.com/t/conan-exiles-enhanced-patch-notes/296991)). In Dune: Awakening a saved base goes up as a ghost, and you still bring the materials ([official](https://duneawakening.com/?p=7758)).

1. **Undo and redo,** 20 steps. The first thing people miss.
2. **Move:** look at a thing, hold a key, and it is in your hands with all that is in it. Put it down or cancel. Nothing is ever lost.
3. **Free placing** with soft snapping: its back finds the wall, its feet the floor, small things find table and shelf tops. X turns snapping off, as now.
4. **Turn** with the wheel, 15 degrees a step, 1 degree with Shift. **Nudge** by 5 cm and 1 cm for the last bit.
5. **Copy** (we have "the same again"), also a whole table with what stands on it.
6. **Swap in place:** a wall becomes a window, one sofa becomes another (3.5).
7. **Paint** walls, wood and cloth. One brush, all the colors you own.
8. **From the boxes,** within 30 m, as now. **Clear reasons,** never only red: "Too close to the door." "Needs a floor."
9. **Save a design:** mark a corner, walk to the other, give it a name. Up to 15 by 15 m. It goes up as marked-out pieces that still cost what they cost.
10. **Share it:** a line of text to copy and paste. Forza players share with short number codes ([community page, Oct 2026](https://forza.net/news/forza-horizon-6-community-spotlight-october-26)), which need a server. We have none, so our code holds the design itself: about 4 letters a piece, so a 60 piece house is roughly 250 letters (our sum, from the rows `pack()` already saves).

### The list
**Since Dec 30, 2026 you can place 89 things** (`game/src/build/furnish.ts`): most of what has an f:, a p: or "code" below. What many of them still lack is the second column: what they do.

Models: **now** = you can place it today. **f:** is in `world/furniture.ts`. **p:** is in `world/props.json` of the shop insides work. **a:** is in `game/public/assets`. **code** = simple enough to make in code. **none** = still needed.

| Thing | What it does | How you get it | Model |
|---|---|---|---|
| **Living room and bedroom** | | | |
| Sofa, armchair | Sit or lie. Energy comes back, an hour can pass. By a fire they warm you too | Found | f: sofa; f: armchair, p: armchair_modern |
| Rocking chair | Sit still on the porch and hear far sounds better | Found | p: rocker |
| Coffee table | What you put on it stays where you put it | Found | f: coffee_table |
| Rug, quilt | Quiet steps and a warmer room. Rested lasts longer. You pick the colors | Sewn, traded | code |
| Bed | Best sleep, and it saves | Found | f: bed |
| Bedroll | Sleep and save anywhere | Made | now |
| Nightstand, dresser | A lamp and small things by the bed. Clothes and bandages | Found | f: nightstand; f: dresser |
| Wardrobe | Change what you wear | Found | f: cabinet |
| Bookshelf, books | Recipe pages to walk up to and read. One evening, one tip about fish, seeds or tracks | Found | f: bookshelf, p: bookshelf; p: books_row |
| Mirror, coat rack | See yourself, change hair and beard. Swap coat and pack at the door | Found, built | p: mirror; code |
| Picture frame | Shows a photo you took with your phone | Found, made | p: frame |
| Wall clock, mantel clock | The hour without your phone, if you wind it. The mantel clock strikes one hour before the horde | Found, wind it, traded | p: wall_clock; p: mantel_clock |
| Curtains | Shut, nobody sees your light from the street | Sewn | code |
| Table lamp, ceiling globe | A warm corner, or a whole room from the switch by the door. Both need power | Found, wired | p: lamp_shop; p: lamp_globe |
| Oil lamp, candle | Light with no power. They burn down | Found, made from fat | p: oil_lamp; code |
| Wood stove | Heats the house, cooks, dries clothes. The smoke shows | Found, two people | p: barrel_stove |
| Old television, boombox | Snow and hum, or free songs. The dead come to both, so they are lures as well | Found, needs power, batteries | f: tv, p: tv_old; p: boombox |
| Dartboard | Three darts and a score, also against the companion | Found | p: dartboard |
| House plant | Water it and it grows. Forget it and it dries | Found | p: plant, a: potted_plant |
| Antlers, a fish on a board | Your best hunt and your biggest trout, with the day and the weight | Made after a hunt, made after a catch | code; a: trout |
| **Kitchen and bath** | | | |
| Kitchen stove | Cook indoors, up to four things at once | Found, wood or propane | f: stove |
| Refrigerator, microwave | Food stays fresh, and you see what is really inside. Warm food in seconds. Both need power | Found | f: fridge; p: microwave |
| Sink cabinet, wall cabinet | Wash hands and pots, from a barrel. Pans, jars, tins | Found, paint it | f: counter; p: cabinet_painted |
| Kitchen table, long table | A meal eaten sitting does more than one eaten standing. At the long one it works for everybody | Found, built | f: table, p: table_round; p: table_long |
| Dining chair, stool | Sit to eat, or at a bench. The stool is a step to a high shelf | Found | f: chair, p: chair_dining; f: stool, p: stool_metal |
| Pot, frying pan | Soup, stew, clean water. Fish and meat. The pan also hits hard | Found | p: pot, a: cooking_pot; a: frying_pan |
| Shelf of jars, drying rack | Crops you put up never go bad. Meat and fish become jerky | Made, built | code; a: drying-rack |
| Rain barrel, water filter | Holds water by the house. Makes river water safe without a fire | Found, built | p: drum_blue; code |
| Bathtub, toilet | Wash off the blood, and the dead notice you later. It flushes when a barrel feeds it | Found | f: tub; f: toilet |
| Medicine cabinet, broom | Bandages and pills, seen at a glance. Take the broom and sweep | Found | p: medical_box; p: broom |
| Clothes line | Dries washed cloth and hides | Built from rope | code |
| **Storage you can see** | | | |
| Storage box | 24 places and your own label | Built | now |
| Wood crate, folding crate | 12 places, and they stack. Carry the folding one full, also in the truck | Built, found | p: crate_wood; p: crate_fold |
| Milk crate | A shelf, a seat or a step | Found | code |
| Steel shelves, shelves with bins | What you store stands on them. One bin for each kind of small part | Found | p: shelves_steel; p: shelves_bins |
| Tool chest, toolbox | A drawer for each kind of tool. Mend a far wall without walking home | Found | p: tool_chest; p: toolbox |
| Gun rack, pegboard | Guns and tools on the wall, one move to take, their outlines drawn | Built | code |
| Key hooks, glass case | Truck keys by the door. What you are proud of, behind glass | Found | code |
| Firewood rack, fuel shelf | Dry wood burns longer. Gas cans away from the fire | Built | code |
| Lumber rack | Builders take planks straight from it | Built | a: lumber_rack |
| Sacks | One crop, a lot of it | Sewn | p: sacks |
| **Workshop** | | | |
| Wood workbench, metal workbench | Furniture, shutters, planters. Guns and truck parts | Built, found | a: workbench_wood; a: workbench_metal |
| Vice, grinder | Holds the part, so mending takes less scrap. Sharp blades for a day | Found | p: vice; a: grinder_station |
| Table saw | Ten logs into planks at once. Loud | Found, needs power | a: table_saw |
| Drill press, tube bender | Sheet metal walls and doors. Roof racks and bars | Found, needs power | p: drill_press; a: tube_bender |
| Welder, welding table | Gates, bars, truck armor. Room for one big piece | Found, needs power, built | a: welder_cart; a: welding_table |
| Electronics bench | Switches, alarms, a radio lure | Found | a: electronics_bench |
| Sewing table | Curtains, quilts, a bigger pack | Found | none |
| Reloading bench | A few rounds from scrap and powder | Traded | code |
| Chalkboard, map table | Your plan, and what a marked-out build still lacks. Your own marks on the map | Found, built | p: chalkboard; p: table_small |
| Tool cart, hand truck | Tools roll to the work. Move a fridge alone | Found | p: tool_cart; p: hand_truck |
| Floor jack, compressor | Lift the truck, change a wheel. Fill tires, spray paint | Found, needs power | a: floor_jack; a: compressor_old |
| Paint shelf | Mix new colors from the ones you have | Built | p: spray_can |
| **Power and light** | | | |
| Generator | 6 hours a can. The dead hear it at 45 m | Found | now |
| Batteries on a shelf | Silent power for one night | Found in cars | a: car_battery |
| Cable, light switch | Joins two things, and you see it hang. One touch for the whole room | Copper wire, found | code |
| Fuse box | Shows what draws too much | Found | code |
| Tube light, desk lamp | Bright and a little cold, for a workshop. Light on the bench | Found | p: tubes; p: desk_lamp |
| String lights | A warm porch. The dead can see it too | Traded, found | code |
| Floodlight, street lamp | The yard lit for one fight. One corner of the street alive again | Built, mended | a: light_pole; p: lamp_post |
| Solar panel | Slow, silent power by day | Traded | code |
| Fan | Its hum covers small noises | Found | p: fan |
| **Garden and farm** | | | |
| Planter box | Four plants (H.7: also at your own home) | Built | a: planter |
| Low planter, tall planter | Herbs by the kitchen door. Corn on a porch | Built | p: planter_low; p: planter_tall |
| Garden plot | A whole bed of one crop | Dug with a shovel | a: garden_plot |
| Cold frame, greenhouse | Plants grow faster under old windows. Glass walls and roof for the house kit | Built from windows, traded glass | code |
| Compost bin, scarecrow | Scraps become good soil. Birds stay away, and the dead go for it first | Built, built from clothes | code |
| Chicken coop, bee box | Eggs each morning, and a little noise. Honey, and more from the plants near it | Built, catch a hen, found | a: chicken; code |
| Fish trap, smoker | Catches fish while you sleep. Keeps a whole catch for weeks | Built | a: fish_trap; code |
| Hay bale | A step, a wall, a soft place to land | Found | a: hay_bale |
| Root cellar, hand pump | Keeps crops cool with no power. Water at home | Big jobs | code |
| Berry bush | Dig one up, plant it by your door | Shovel | a: shrub |
| **Keeping them out** | | | |
| Boards, cans on a string | Three to a door or window. The cans rattle when one walks in | Built, made | now |
| Shutters, window bars | Close from inside in one move. See and shoot out, nothing climbs in | Built, welded | code |
| Peephole door | Look before you open | Built | code |
| Chain fence, gate | Slows them, and you see them. The gate opens for the truck (3.2) | Found, built | a: chain_fence; code |
| Sandbags, sawhorses | Cover to crouch behind. Shut a gap in a hurry | Sacks and dirt, found | code; a: sawhorses |
| Concrete barrier, spike row | Nothing breaks it, but it needs the truck to move. Spikes hurt what walks in, and wear out | Found, built | a: concrete_barrier; code |
| Bell on a rope, radio lure | Call them where you want them. The radio hisses for a minute | Found, electronics bench | code; a: radio |
| Catwalk, lookout tower | Walk above them (3.3). See them come from far off | Built | code; a: lookout_tower |
| Ladder, roof hatch | A way up that you pull up after you. Fight from the roof, and a way out | Built | code |
| Car wall, tire wall | Tow a wreck into a gap. Tires soak up blows | Truck, found | a: wreck_pickup; a: tire_stack |
| Fire barrel | Light and warmth for a night watch | Found | p: drum_green |
| **Camp** | | | |
| Campfire | Cook, warm up, see | Made | now |
| Fire grate, tripod and pot | Two pans at once. Stew in the open | Found, built | a: campfire_grate; a: cooking_tripod |
| Tent, tarp | Dry sleep that packs up again. A roof in one minute that keeps a fire going | Found, sewn | a: tent; a: tarp |
| Log seat, hammock | Sit by the fire together. Rest by day | A log, rope and cloth | a: logs; code |
| Picnic table | Eat outside, at its full effect | Found | a: picnic_table |
| Camper trailer | A small home where you find it | Cleared | a: camper_trailer |
| Lantern on a post | You find your camp again in the dark | Built | p: oil_lamp |
| Trail sign, paint mark | Write on it, and it shows on your map. An arrow on a tree or a wall | Built, spray can | code; p: spray_can |
| Buried box | Your things, safe, marked on the map | Found | a: supply_case |
| **Yard and street** | | | |
| Painted bench, tire swing | Sit and watch the street. The swing moves in the wind | Mended, rope and a tire | p: bench_painted; a: tire |
| Sign you write, entry arch | Name your house, your farm, your shop. Your name over the gate | Built, welded | code; a: entry_arch |
| Flag, mailbox | Your colors, and which way the wind blows. The trader leaves word here | Sewn, found | a: flag; code |
| Trash can, picket fence | Bagged junk goes in, and the street stays clean. The fence keeps nothing out, but it looks like home | Found, built | p: trash_can; code |
| Hydrant, road sign | Water for a street, once it is mended. Marks a road you cleared | A big job, found | p: hydrant; a: road_arrow_board |
| Garden gnome, bird box | The gnome seems to have moved when you come home. Birds near the box fall silent when the dead are close | Found, built | a: garden_gnome; code |
| Picnic shelter | A roof for a street kitchen | Built | a: picnic_shelter |
| Market stand, register | Leave what you have too much of, and swaps happen overnight (5.7). The bell of your own shop | Built, found | code; p: register |
| Barber chair | Sit, and the companion cuts your hair | Found | p: barber_chair |
| **On the truck** | | | |
| Bed box | Locked storage that rides along | Welded | code |
| Can rack, spare wheel | One more can of gas. A flat tire is a pause, not the end | Built, found | a: jerry_can; a: tire |
| Light bar, traction boards | A wide beam. Out of the mud | Found, traded | a: car_light_bar; a: traction_boards |
| Tailgate bench, charm on the mirror | Mend and make on the road (8.6). The charm swings in the turns, a gift from the trader | Built, trust | code |

## 7. Driving
A slow, heavy truck is fun when the ground is the opponent.

What others do. DiRT Rally 2.0: the road changes with each car, loose stones first, ruts later ([GamingBolt](https://gamingbolt.com/dirt-rally-2-0-interview-track-degradation-weather-system-and-more)). Forza Horizon 5 rebuilt its springs and brakes to be more real, and its maker says that also made it easier to drive ([Jalopnik](https://jalopnik.com/forza-horizon-5-will-handle-better-have-a-more-engagin-1847526912)). GTA VI: a wrecked car pulls to one side, and dark means dark ([GamingTrend](https://gamingtrend.com/reviews/grand-theft-auto-vi-review/)). Pacific Drive: you pull off panels and swap tires by hand, not in a menu ([Game Developer](https://www.gamedeveloper.com/business/how-pacific-drive-uses-a-diegetic-ui-to-help-players-fall-in-love-with-a-car-)).

Ours, best first:
1. **Weight you see.** The nose dips when you brake, the body leans, the back sits lower with 350 lb in it. The view follows a moment late.
2. **Four grounds you hear and feel:** pavement, gravel, grass, planks of the bridge. Each has its own sound, grip and dust.
3. **The load talks.** Cans clink, planks thump, and glass makes you careful.
4. **Gas** (6.3). A tank, a needle, cans from old cars. Never stranded: a slow last mile.
5. **Damage with a voice.** A bent wheel pulls left. One dead light. Smoke. Mended by hand, never a lost truck.
6. **A horn.** It calls the companion, opens the trader's gate, and calls the dead.
7. **Roads you open.** Tow a wreck away or saw through a tree, and that street is open for good.
8. **The drive to Rockport.** A helper is making this now: you follow the real highway while the town loads. Worth adding later: the time of day, your load, one line about the road.

Not: drifting, races, points, speed blur.

## 8. One fluid game
Rockstar on RDR2: "a simple conversation with an NPC can result in a bank robbery" ([Wccftech](https://wccftech.com/rockstar-talks-about-rdr2-evolved-npcs/)). One thing leads into the next, with no menu between. Ours in one table:

| Part | Feeds now | Should also feed |
|---|---|---|
| Looting | Food, tools, planks | Things for the home, goods for the trader |
| Hunting and fishing | Food | Hides for rugs and seats, a trophy, the best barter |
| Garden | Food | The trader's shortage, dishes with strong effects |
| Cooking | Hunger | The effect you fight, build or drive with. The best thing to trade |
| House | Safe sleep, storage | Longer good effects, a reason to come home |
| Building | Keeping them out | Work places, looks, designs you share |
| Truck | Moving, a little storage | The trade between towns, towing, clearing roads |
| Power | A work light, the phone | Fridge, saw, lamps, floodlight. The noise that costs you |
| Noise | Brings the dead | A tool: lure them where you want them |
| Horde | Danger, loot, more pack room | The trader's delivery, scrap, one story to tell |
| Phone | Photos, notes | Frames on the wall, before and after, a photo challenge |
| Companion | Building, carrying, fighting | Sits, cooks, plays darts: a home with two in it |

**The 10 links to add first**
1. A hot meal gives an effect, and the effect helps the next job (the recipes go live).
2. Eating at a table makes that effect last longer.
3. A nicer room makes *rested* last longer.
4. A photo from the phone goes in a frame.
5. A hide becomes a rug or a seat.
6. Food you cooked buys what you cannot make.
7. The horde decides when the trader is full.
8. The truck bed decides how much you can trade in one trip.
9. The generator runs the fridge and the saw, and its noise brings the dead: power is a choice.
10. What you clear stays clear: a clean street has fewer places for them to come from.

**Moving between things without stopping**
- The world keeps going behind every small menu. Only the pause menu pauses.
- Build, cook, sort and trade from where you stand, with the thing itself in view.
- No list for a thing you can point at. Point, one key, done.
- Use the same three moves everywhere: look and press (use), look and hold (pick up), wheel (choose).

## 9. What not to do
- No money. No trader who sells the best gun, a finished base or a whole meal plan.
- No jobs needed for the goals. No houses that fill up again.
- No bars for trust or home feeling. Words, and what you see.
- No daily rewards, streaks, real-time timers, or things that vanish if you do not play. No ads, accounts or paid extras.
- No object that only stands there. No object you cannot move, unless a mission needs it.
- No losing a whole home in one night. No losing a saved design, ever.
- No crowd of people who only walk about. Two who do real things beat twenty who pace.
- No thin end. VEIN's makers say their own late game is thin ([report, Oct 2026](https://respawnhost.com/en/news/vein-early-access-one-year-review-roadmap/)). Dreams, streets and the maze are our answer.
- No new real lamps, no hiding lamps, no shadows for small things.
- No twenty half-done things. One at a time, looked at in the game, then the next.
- Nothing copied from these games: no names, words, pictures or sounds. We take the reason it works, not the thing.

## 10. What to do first
It starts with the core loop, as Chris wants. Numbers are the tracker's own. "New" ones are suggestions.

| Step | Fits in | Done looks like this for the player | Needs first |
|---|---|---|---|
| 1. Cooking goes live: **done Dec 30, 2026** | H.21, H.30 | You see the food brown, take it off in time, and feel what it does for you | Later: the close-up screen |
| 2. Sit, lie, switch | H.30 (3b) | You sit on any sofa, chair or bench, eat there, and an hour passes if you like | The moves exist |
| 3. The move tool | new H.33 | You carry the bed to the window, with undo. It is there when you load again | Same things drawn together |
| 4. Trader, first version | 5.8, M.4 | You find the back door, point at a thing on a shelf and swap two trout for it | 1. Better with the shop insides |
| 5. Home feeling | new S.13 | The room is called "Cozy" and *rested* lasts longer the next day | 1, 2, 3 |
| 6. Looks, rows 1 to 4 | new G.4 | The same street, and you stop to take a photo | The speed work |
| 7. Several saves | new H.34 | Three playthroughs side by side, each with a photo and its day | Nothing |
| 8. From ruin to home | new S.14 | One house, ten steps, a before and an after picture | 3, 5 |
| 9. The truck you look after | new 8.9, 6.3 | It leans, needs gas, and you mend it by hand | Better with 4 |
| 10. Trust, jobs, the river trader | 5.8, new 5.9 | He lets you in. You load the truck in one town because the other one needs it | 4, 9, a truck in Rockport |
| 11. Starts, rules, challenges | new H.35, S.10 | You pick "One hour before dark" and play a very different first day | 7 |
| 12. Save and share a design | 3.7, new 3.8 | You paste a friend's porch and hammer it up | 3 |
| 13. Things that find you, dreams | new 6.7 | You set out for nails and come home with a story | 4, 9 |

After that: workshop and power (phase 4), your own garden (H.7), and the maze (phases 0, 1 and 3), where all you learned about placing holds back a real crowd.

**If only three get done soon: 1, 3 and 4.** Cooking gives the day a reward, the move tool gives the evening one, and the trader gives a reason to go out again.

## 11. Sources
Every page here was read on Dec 29, 2026, in full or the part that opened. Those marked * are fan guides or company blogs, good for numbers but not official.

- **7 Days to Die:** [V1.0 notes](https://7daystodie.com/v1-0-official-release-notes/), [V3 settings](https://wiki.7d2d.net/guides/restore-classic-feel-v3-sandbox-settings.html)*, [hours](https://help.freakhosting.com/games/7-days-to-die/trader-protection-and-opening-hours)*, [traders in 1.0](https://bisecthosting.com/blog/7-days-to-die-1-0-traders-locations-quests-rewards)*, [V3.0](https://nodecraft.com/blog/game-news-tips/7-days-to-die-v3-0-brings-big-sandbox-changes)*. Players: [Steam](https://steamcommunity.com/app/251570/discussions/0/4417550166392300429), [forum](https://community.7daystodie.com/goto/post?id=596769)
- **Conan Exiles:** [caravans](https://forums.funcom.com/t/im-bored-due-to-caravans-making-it-too-easy/228219), [merchants](https://www.gamerguides.com/conan-exiles/guide/getting-started/basics/merchant-locations-age-of-war-conan-exiles-update)*, [Enhanced notes](https://forums.funcom.com/t/conan-exiles-enhanced-patch-notes/296991), [helpers at home](https://conan-exiles.com/blog/1288/exiles-breathe-life-into-your-stronghold-with-living-settlements/)
- **Dune: Awakening:** [building](https://duneawakening.com/?p=7758). **Deadside:** [Steam](https://store.steampowered.com/app/895400/Deadside/) (says nothing about its traders)
- **VEIN:** [Steam](https://store.steampowered.com/app/1857950/VEIN/), [0.026](https://supercraft.host/blog/vein-0-026-homesteading-servers/)*, [one year](https://respawnhost.com/en/news/vein-early-access-one-year-review-roadmap/)*
- **Satisfactory:** [Sink](https://satisfactory.wiki.gg/wiki/AWESOME_Sink), [Shop](https://satisfactory.wiki.gg/wiki/AWESOME_Shop), [Build Gun](https://satisfactory.wiki.gg/wiki/Build_Gun), [Blueprints](https://satisfactory.wiki.gg/wiki/Blueprints)
- **Red Dead Redemption 2:** [details](https://www.redbull.com/us-en/red-dead-redemption-2-cool-details), [camp](https://www.rdr2.org/guides/camp-upgrades-guide/)*, [trapper](https://www.shacknews.com/article/108141/trapper-locations-in-red-dead-redemption-2), [a place to live](https://wccftech.com/rdr2-intimate-grounded-you-can-get-lost/), [people and houses](https://wccftech.com/rockstar-talks-about-rdr2-evolved-npcs/), [frame study](https://imgeself.github.io/posts/2020-06-19-graphics-study-rdr2)
- **GTA V and VI:** frame study [1](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study/) and [2](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study-part-2/), reviews of VI by [Kotaku](https://kotaku.com/grand-theft-auto-6-the-kotaku-review-2000757842) and [GamingTrend](https://gamingtrend.com/reviews/grand-theft-auto-vi-review/)
- **Forza, DiRT, Pacific Drive:** [Horizon 6](https://news.xbox.com/en-us/2026/01/22/forza-horizon-6-developer-direct-breakdown-interview/), [its houses](https://www.redbull.com/int-en/forza-horizon-6-houses-locations-prices-perks), [shared creations](https://forza.net/news/forza-horizon-6-community-spotlight-october-26), [Horizon 5](https://jalopnik.com/forza-horizon-5-will-handle-better-have-a-more-engagin-1847526912), [DiRT Rally 2.0](https://gamingbolt.com/dirt-rally-2-0-interview-track-degradation-weather-system-and-more), [Pacific Drive](https://www.gamedeveloper.com/business/how-pacific-drive-uses-a-diegetic-ui-to-help-players-fall-in-love-with-a-car-)
- **Other survival games:** The Long Dark [dev diary](https://www.thelongdark.com/?p=4737), [interview](https://shacknews.com/article/142391/the-long-dark-raphael-van-lierop-interview-2024), [update](https://gamingonlinux.com/2024/12/survival-game-the-long-dark-gets-a-big-update-with-a-deep-safehouse-customization-system). Valheim [comfort](https://www.pcgamer.com/increase-valheim-comfort-level-max) (before 1.0). Project Zomboid [modes](https://build42guide.wiki/start/build-42-game-modes)*, [furniture](https://gamerempire.net/project-zomboid-how-to-pick-up-and-move-furniture/)*. State of Decay 2 [gifts](https://www.gamepressure.com/state-of-decay-2/legacy-boons/z0afcf)*. Vintage Story [traders](https://wiki.vintagestory.at/Trader)
- **Others:** [Resident Evil 4 merchant](https://en.wikipedia.org/wiki/Merchant_(Resident_Evil)), [Tarkov trust](https://gameslikefinder.com/article/tarkov-level-traders/)*, [Zelda talk notes](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399), [Ghost of Tsushima](https://www.androidcentral.com/ghost-tsushima-creative-director-interview), [PowerWash Simulator](https://kotaku.com/powerwash-sim-devs-on-making-cleaning-fun-advanced-cro-1847319502), [three.js forum](https://discourse.threejs.org/t/webgpurenderer-2x-slower-cpu-and-5-10x-slower-first-frame-than-webglrenderer-on-many-mesh-scenes-r183-same-on-both-backends/91904)

**Could not confirm, so left out:** how Red Dead Online's and GTA Online's trades pay today, prices in Deadside, vendor rules in Dune: Awakening, restock times in Fallout, Rust and Tarkov, and anything about how these games make their sound.
