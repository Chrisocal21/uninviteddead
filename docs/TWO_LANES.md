# Two Lanes: what Chris wants after two hours in the live game

*Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md). Chris's own list of Jan 1, 2027, noon. **It replaces every earlier note that is not done yet.** Ticked off here.*

**How it is worked through:** quick fixes first, between bigger things. Then two lanes: lane 1 is the town, lane 2 is the survival loop. Short tests, one look in the game, to `main` when it works, no stops to ask. The order inside a list is Claude's. The story stays out of GitHub. `wip/sound` stays off `main` until Chris has listened.

![The sketch of the pack page](pictures/2027-01-01-pack-sketch.png)

## First of all (Chris, Jan 1, a little after 11)

- [x] **1. Bug: New Game deletes the old game.** Chris pressed New Game and said yes to the question. Nothing happened for a while, so he clicked again and again. Then a loading bar came, his old game was gone, and he was back on the title screen. He had to press New Game a second time to pick his character. It should react at the first click, and one New Game must lead straight into a new game
- [x] **2. Save slots, so this can't happen again**
  - Title screen: Continue (the last one played), New Game, Load Game, Settings
  - New Game opens a page with the save slots. Pick an empty one, pick your character, and you're in. Five slots to start
  - Load Game shows the same page. Each slot has a picture, the character, the day, the place, and when it was last played
  - A new game never touches another slot. A save is only deleted when the player deletes that slot, with one question first
  - Save and Quit goes back to the title screen, and the slot is up to date
  - The game that's there now becomes slot 1. All of it stays in the browser for now, no cloud yet. [SAVES.md](SAVES.md) has the older plan, use what fits
- [x] **5. Who has the computer:** a rule now, in [RULES.md](RULES.md). Nothing that opens the game runs without his GO

Then, in any order:

- [x] **3. Loading screen:** a real percentage that follows what's really loading, with a short line saying what it's doing. It never sits still without a reason and never runs backward
- [x] **4. Our own names for every real place.** The towns keep their shape and their look, but nothing a player sees carries a real name

| Real | Ours |
|---|---|
| The region, Skagit Valley | Stillwater Valley |
| Skagit River | Stillwater River |
| Concrete | Silo Falls |
| Rockport | Barlow's Crossing |
| Mount Vernon | Mount Verity |
| Sedro-Woolley | Cedar-Woolsey |
| Burlington | Burlingame Flats |
| Marblemount | Granite Mount |
| Lyman | Lyle |
| Hamilton | Hampton |
| Birdsview | Hawksview |
| Newhalem | New Salem |
| Baker Lake | Barlow Lake |
| Baker River | Barlow River |
| Mount Baker | Mount Barlow |
| The high school | Silo Falls High School |

  - **Everywhere a player can see it:** the map, road signs, town signs, shop and building signs, the high school, the evacuation signs, the phone, papers and notes, what people say, tasks, achievements, menus, the title and loading screens, the roadmap page
  - **Other real names** (streets, creeks, businesses, churches, schools) get a name in the same style and go on one list for Chris. New names should sound like they could really be in Washington: plain and believable, no jokes
  - **The state stays Washington,** with its real name. License plates, state road signs and papers may say it. Only towns, rivers, lakes, mountains, streets, schools and businesses get our own names. Big real places far away, like Seattle or Canada, may keep theirs when somebody only mentions them
  - **All names in one file,** so changing one later takes a minute. File names and names inside the code can stay. The credits for the map data stay as their license asks. Old saves must still open
  - **They are all in [names.ts](../game/src/world/names.ts)** (written Jan 1, not looked at in the game yet). Old saves, old notes and the roadmap are turned into our names when they are read
  - **For Chris to look over, these are Claude's:** Darrington is Darrow, Arlington is Allington, Marysville is Maryfield, Everett is Everly, Anacortes is Port Corliss, Deception Pass is Deliverance Pass, Whidbey Island is Whitby Island, Camano Island is Camden Island, Ross Lake is Harlan Lake, the North Cascades Highway is the North Pass Highway. The silos now say GLAD YOU FOUND SILO FALLS
  - **Left as it is:** Main Street and the road number SR 20. The shops, the church and the sign boards already had names of our own
  - Plans in the docs may keep the real names where they're needed to look something up, but the README and anything written for players uses ours

## Looked at in the game (Jan 1, 1:30 PM, after his GO)

- **Seen and right:** New Game goes straight into an empty slot and the old save stays exactly as it was, Save and Quit, the picture of a slot, Load Game, deleting a slot with one question, Continue with an old save, the loading bar and its number, our names on the map, the stencils, the clock with the skull, one pickup by hand, soda, energy drink and coffee
- **Found on the way and fixed:** the game froze while loading, because the new coffee had nothing floating in it. It was never live. A test makes every thing once now
- **Written and tested in code, not seen yet:** the slow clouds and the phone switch in the Mods
- **Only Chris can judge these:** the growl, the wind, lifting a deer. They are in [CHRIS_TESTS.md](CHRIS_TESTS.md)
- **Not live yet:** it waits for his yes

## Quick fixes

- [x] **Map:** it opens with you in the middle and an arrow for where you face. Drag it, one key goes back. It keeps the zoom
- [x] **"Dark in" and "Dawn in" go.** Only the horde countdown stays, on top, with a small skull
- [ ] **Clouds** much slower
- [ ] **Plants** calm most of the time, a slight sway, then now and then a gust that bends them all together and settles
- [ ] **The whoosh** that sounds like a swinging jump rope: find what it is. If it is a growl, make it a growl. If it means "you have been seen", remove it
- [ ] **Every pickup uses one motion:** hand out, close the fist, pull back. Branches still use the old one. A deer is different: crouch, grab, lift it on the shoulder
- [x] **Info text** like on a stump: smaller, still in the middle. "Open trunk" and the like stay. Don't say that trees grow back. No progress text while chopping
- [x] **Ground paint:** big stenciled EVAC ZONE, the arrow, SCHOOL FIELD smaller below, 18 years worn, the same everywhere
- [ ] **Mods:** a switch so the phone never loses power
- [x] **Energy:** warm soda 25, a second one soon after half. Candy bar 15. Energy drink 50, then you tire faster for a while. Coffee: you tire slower for a while. Standing refills in about 4 minutes, sitting faster

## Lane 1: the town

- [ ] **1. The line of 17 cars** makes no sense on the highway. Move it to the road into the evac zone at the high school, ending at a checkpoint with barriers, a gate and an army truck. People stopped, got out and ran: a few trunks and doors open, luggage dropped on the way to the gate
- [ ] **2. The airfield.** The runway looks like a wide street with round ends: square ends, cracked asphalt, faded numbers and stripes, grass in the cracks. Six hangars from outside, big sliding doors, a small door on each side and one at the back, a windsock, a few old planes. Our own designs, level floors
- [ ] **3. The edge of the map** blends into the hills all the way round. No line, no gap
- [ ] **4. No building stays a gray box**
- [ ] **5. More of the dead.** Add 20, look at the speed, add 20 more, and go on until it hurts, up to about 100 with a real place in town. Only the nearest 20 or so think and move. Many inside houses and shops. What you clear stays clear for a few days. The number is the same for everybody. Low graphics only changes how many move at once and how far you see them
- [ ] **6. Animals.** Chris walked for two hours and saw none. Check first that they really appear. Then many more: deer and rabbits all over, in town too when it is quiet, now and then a deer inside a shop, squirrels in trees, small birds flying up from bushes. Bears rare, deep in the woods
- [ ] **7. Fuller plants:** bushes and grass in thick clumps, not single sprouts
- [ ] **8. Cobwebs:** gray, dusty, sagging, in corners, on lamps and shelves, in basements and old cars, outside only under porches and eaves. One across a doorway means nobody has been through. It tears and stays torn
- [ ] **9. People:** the trader in one place, and two survivors around town. No money, only swaps and favors: fetch something, clear a building, fix something, paid in goods

**The map is done when:** no holes, floating things or walls you walk through, the school and the airfield done from outside, no gray boxes, first load about a minute.

## Lane 2: the survival loop

**First comes the camp, as one test: [CAMP_AND_CRAFTING.md](CAMP_AND_CRAFTING.md)** (Chris, Jan 1, afternoon). Where it disagrees with what stands below, it wins: a basket has 6 slots, not 8, logs are short rounds, and the box that keeps a camp from decaying is the job box.

### 1. Menus

Chris's pictures: other games for the idea, the sketch above for our layout. Our own look, nothing copied.

- [ ] **Tabs:** Map, Pack, Crafting, Companion, Achievements, Settings. Tasks only shows once somebody gave you a job. The Weapons and Storage pages go away. Storage shows when you open a box
- [ ] **Pack, left: Ground and Craft.** Ground lists all that is near: bodies, clothes, loose things, bags, a vehicle's bed or trunk. Pick one and see what is inside, with Take all
- [ ] **Pack, middle: the real character,** full body, with what you wear and carry. Slots: head, mask, glasses, gloves, shirt, pants, shoes, pistol on the hip. Long guns on the back. Empty slots show a faded outline
- [ ] **Pack, right: pockets, then bags.** Each bag has a slot for the bag itself and its own space beside it, sized by the bag. You start with the small day pack, 12 slots. Satchel and duffel stay hidden until you find one. Swapping moves everything, what does not fit stays in the old bag on the ground. Any bag can be dropped full or put whole into a vehicle
- [ ] **Hotbar 1 to 0:** drag anything, nothing locked. It starts 1 pistol, 2 shotgun, 3 hunting rifle, 4 to 6 open, 7 bandages, 8 food, 9 water, 0 radio
- [ ] **The pistol is your sidearm:** you start with it, swap it only for another pistol, never drop it, and keep it when you die
- [ ] **Settings get their own tabs:** controls with key bindings, video, sound, gameplay, and Mods last

**Where it stands (Jan 1):** the rules are written and tested ([bags.ts](../game/src/loot/bags.ts)): pockets, bags, clothes, swapping, dropping a bag full, and the save. The pack page that shows it is still to come. It waits on `wip/pack` while the town is laid out.

Sizes, from Dec 31: pockets 3, clothes with pockets 1 or 2 more, satchel 6, day pack 12, school backpack 18, hiking pack 24, military pack 30, duffel 18 and it keeps one hand busy. The military pack stays out of the game for now. One key empties everything but the satchel into an open box.

**How clothes show on Wes and Nora (Chris, Jan 1, 2027).** Everything here counts for both of them.

Now, together with the pack page:

- [ ] The bag you wear shows on your back, on the pack page and to others. The satchel and duffel show too, once you have them
- [ ] In first person, your sleeves and gloves match what you wear: shirt, rain jacket, work gloves
- [ ] Shirt, jacket, pants, boots and cap show in their slots and on the ground, not on the body yet. Pockets still count
- [ ] Chris is making real models for six: shirt, rain jacket, jeans, boots, cap, gloves. Use them for the slots and the ground once they are in `assets-inbox`. Until then the simple shapes stay

After the map is done: whole outfits, two or three full bodies each for Wes and Nora, on the same bones, so every move still works. Putting on the rain jacket swaps the whole body. **Build the pack page so that these can be added later without redoing it.**

Not in 2027: every piece of clothing as its own fitted model on the body.

**Models:** for the pack page and camp living, use the finished ones from the `ready` folder in `assets-inbox`.

### 2. Crafting

- [ ] **The Crafting tab shows only what you make by hand,** as a catalog: groups, search, favorites, a picture each, what you have against what you need, what you can make first, the rest dimmed with where to find it, choose how many. Each bench uses the same catalog for its own things
- [ ] **Four benches:** crafting, mechanic, weapons (sights, muzzles, underbarrels, magazines, grips), repair (whetstone, gun blue, steel wool, paints, rust and finishes). Attachments are changed only at the weapons bench
- [ ] **Pictures of parts** show them on the weapon, like the cord wrap on the knife, not a ball of rope. Each part must do something you notice
- [ ] **The fire axe opens a blank black page today.** Give it small upgrades: a better grip, pine tar

### 3. The first hour, by hand

- [ ] Fiber makes rope. Sticks and rope make a woven basket, 8 slots: your first storage
- [ ] Shirts, jeans and jackets tear into rags. Rags make a bandage that stops bleeding. Boil the rags, dry them on a rack of sticks and rope by the fire, and you get a clean bandage that also stops infection
- [ ] A sharpened stick as a spear, a torch of stick and rags, a fire starter from dry grass and bark

### 4. Placing

- [ ] Nothing you make drops by itself. You get a see-through preview, move it, turn it, click. Red where it does not fit

### 5. Camp living comes before houses

- [ ] In the spirit of an old western camp: fire, a tent for the two of you, baskets or boxes, a drying rack, four log seats round the fire cut from a felled tree, one person each. In the middle the campfire, with a tripod or a grate once you have one, and a barrel fire beside it if you want. The details are in [CAMP_AND_CRAFTING.md](CAMP_AND_CRAFTING.md). At the fire you can sit down, and feed it and cook while you sit
- [ ] A box that keeps the camp from decaying: **write a short plan for it first and show Chris**
- [ ] The emergency radio has a solar panel you can see
- [ ] The camping cup gets made in code, no credits
- [ ] After the camp: the new stove, desk and nightstand go in next to the old ones, for variety. They replace nothing

### 6. Trees

- [ ] An axe swing with two hands, from the side, with weight. The notch gets deeper, chips fly, it creaks, it falls. Then no G: keep chopping along the trunk, each cut drops a log you pick up. A hatchet is one-handed, for branches and small trees. A sapling comes up after a few days and grows over two weeks
- [ ] Swing a hatchet or axe at a bush while you walk and the sticks and fiber go into your pack. Bare hands give a little, a hatchet or axe more, a sickle later the most
- [ ] Finding the fire axe teaches you to make a rougher axe. The fire axe itself can only be found. The same idea for other tools later. A pickaxe lies at the old cement plant

### 7. Achievements replace Goals

- [ ] Remove the ones everybody gets by starting. They pop up small
- [ ] **The tutorial** is a dark see-through card that pauses the game: one when you land (move, scroll through the hotbar, R, F, P), then one only at real firsts, like the first fire or the hammer, each covering several things and what to build next. Never many in a row. It can be skipped

### 8 to 10

- [ ] **8. Chris's Meshy models,** sorted and ready for the game. Sorted on Jan 1. Nine made ready the same day ([picture](pictures/2027-01-01-nine-models.jpg))
- [ ] **9. Shelves that show what you can take.** Cooking, hunting and fishing. Water: a rain barrel that fills only in rain and holds 20, safe to drink as it is, and a 5-gallon jug that holds 10 and keeps a hand busy. River water in the jug needs boiling. **Rain stays off until Chris says yes.** Snares: 2 branches, 2 fiber, about 1 in 2 by morning. Cooler: holds 12, food keeps twice as long
- [ ] **10. A radio you crank,** with a small solar panel on it. It charges the phone

## The companion, both lanes, whoever is free

Everything counts for Nora **and** Wes, always. **The rule: a person, not a radar.** They notice things the way people do.

- [ ] Nora's glasses come off. Her reference art has none
- [ ] They look around, hear or see something, turn the head, then the body, then go. No staring and no snapping around by 180 degrees
- [ ] In a fight they keep clear of you. Think of four places around a zombie: you have one, they take the next one, left or right, with a real gap
- [ ] What they say fits how you really are. No "I'm worried about you" at full health
- [ ] When you are low, they come and ask. You look at them and scroll to yes or no, and they hand you food or water. When they are low, they ask you. Sometimes they go and get some, say so, and come back
- [ ] When you stand still, they find a spot with a view and keep watch
- [ ] In camp they relax. They stay seated while you move around, and get up when you call, when there is danger, or when you leave the camp circle. The sitting looks awkward: a better one, and a few different ones
- [ ] They don't copy your crouch. They crouch when there is a reason
- [ ] Asked for branches, they get some. If their pack is full, they say so and make room
- [ ] Their lines go in a chat box on the side, only them and messages

## Planned, written down, not built yet

- Every animal and every one of the dead carries its own sound, from where it stands. Only the nearest 20 or so play. Crickets and owls at night, mourning doves and songbirds at dawn
- Animals that really live around Concrete: elk, black-tailed deer, black bear, cougar, bobcat, coyote, raccoon, beaver, otter, bald eagle, raven, heron, woodpecker, osprey, grouse, ducks, salmon, steelhead and trout. Check each one against a good source before it goes in
- Mailboxes you can look into. The post office, with locked boxes you open with a grinder, which is loud. Keys that open one certain door somewhere
- Going into almost every house: some ruined, some cleaned out with a For Sale sign, and far more kinds of furniture
- RVs to take apart for a generator and solar panels. Charging the phone in the truck. A second, tougher vehicle you build up
- Baseball bat with spikes. Fire bottles. Grenades, rare. Food in a basket draws animals

## Still open from before

- The rest of the speed work is measured at night: loading and frames after the changes of Jan 1 ([SPEED_LOG.md](SPEED_LOG.md))
- One short list of the old branches for Chris, with finish, later or delete for each
