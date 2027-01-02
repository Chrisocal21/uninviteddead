# Decisions

*Part 8 of the plan. The map of all parts is in [MASTER.md](../MASTER.md).*

## Decided by Chris

- An open world builder and zombie tower defense, inspired by The Front
- They look for the open door, so you can build mazes and traps
- They are after something in the base, not only you
- First person, like Least Concern and the others
- Hordes come every fifth night, and you can call one early **(changed on Jan 1, 2027, see the end of this list of his: no horde nights)**
- Realistic, like all his other games
- Built from his own repos and the free ones already found
- Do not steal. Reinvent from what we have.
- ChatGPT reviews this file, then Claude builds it in VS Code
- **Working title: Uninvited Dead.** Selected by Chris on Dec 28, 2026. Availability has not been verified. The tagline is "They know where you live." (Chris, Dec 28, 2026; it was "The neighbors are coming over."). Keep the existing in-game terminology.

- **Map first (Dec 28, 2026).** All focus goes on the map and walking it in first person. The gray box maze tests wait until after that.
- **Set in the Pacific Northwest (Dec 28, 2026):** forest, some towns and places to visit, shaped from real map data. This replaces the Midwest valley wherever the older files still say it.

- **The place is Concrete, Washington (Dec 28, 2026).** Real land and outlines, but no real street names, addresses or businesses in the game.
- **The game runs on port 3000 (Dec 28, 2026).** This replaces 3002 in Part 3.

- **Ammo (Dec 28, 2026).** The guns run on what you find. They can run out.
- **Drops (Dec 28, 2026).** Zombies carry ammo, clothes, medic supplies, low handguns, melee weapons, food and water. It is a gamble, it varies, and it must never load players down. A 1% dungeon key comes later.
- **What the dead have on them (Dec 30, 2026).** Every one of them has cloth, and something useful that depends on who they were: a candy bar, water, nails, a bandage. This replaces "usually nothing" above. Ammo and weapons stay a gamble.
- **Your companion sees to your wounds (Dec 30, 2026).** With whatever they have, cloth if there is nothing better. If neither of you has anything and you are badly hurt, they tell you to stay put and go to find something.
- **Bad wounds stay (Dec 30, 2026).** Hurt to under half your health, it no longer comes back by itself, not even overnight. It stays until somebody patches you up: you or your companion, with medicine or with 2 cloth. A lighter wound still heals by itself. The same on every level.
- **No engine or exhaust sound (Dec 30, 2026).** Chris took it out. Tires, water, the starter and crashes stay.
- **Gun art (Dec 28, 2026).** Chris makes the first pistol with ChatGPT and Meshy, not from the Quaternius pack: its guns look too blocky for our style. One made-up pistol first; no other guns until Chris approves it. No paid art without his yes. Full rules: [UNINVITED_DEAD_WEAPON_ASSET_RESEARCH_HANDOFF.md](handoffs/UNINVITED_DEAD_WEAPON_ASSET_RESEARCH_HANDOFF.md).
- **The dates and the HUD (Dec 28, 2026).** The outbreak began in 2019 and the game is set in 2037. Chris approved HUD V1 and a minimap that looks like a small model of the land. Full rules: [UNINVITED_DEAD_WORLD_HUD_ART_HANDOFF.md](handoffs/UNINVITED_DEAD_WORLD_HUD_ART_HANDOFF.md). That file still says Midwest valley; the place is Concrete, Washington.
- **Multiplayer (Dec 28, 2026).** You will see other players, so bodies and moves must look smooth from outside too. This replaces "solo first" below.
- **Next ideas (Dec 28, 2026).** Chris wants one test companion soon, the whole game playable with a controller, a 3D map with a switch for expansion areas, and hidden traders. This moves the first companion up from "parked". Details in [WHATS_NEXT.md](WHATS_NEXT.md).
- **Two heroes (Dec 28, 2026).** A woman and a man, both adults who have survived a long time, with equal abilities. Whoever you play, the other one is your companion from the start. This replaces the stranger you recruit in the companion handoff. Other companions come later. The story canon is in `docs/private/`, on Chris's computer only, because it holds spoilers and this repo is public. Never put story spoilers in this repo, the menus or the opening.
- **Everything grows back (Dec 30, 2026).** Trees in four days in the game, from a stump to full size, with less wood in them until then. Bushes and stones in one day, berries in two. Dig a stump out and that spot stays free.
- **Nora and Wes are sister and brother (Dec 30, 2026).** She is the older one and has the brains. He is the younger one and knows the woods. No canned jokes: it is funny because of what just happened.
- **The companion never dies (Dec 28, 2026).** Like the helper in Sons of the Forest: comes back hurt, but gathers, loots, eats, drinks and heals like you do. Carries a hatchet, so no rounds are made out of nothing. Your bullets pass through them. Wes is only a stand-in name.
- **Gun handling and movement come first (Dec 28, 2026),** ahead of the map and of any new Meshy art.
- **Falling bodies (Dec 28, 2026):** dead weight like a person, never stiff. Crash dummy falls only when hit by a vehicle or the like.

- **Everybody can play (Dec 30, 2026).** Not everyone's computer is the same and not everyone's browser is the same, so the game has to run on as many as it can.
- **The world after an outbreak (Dec 30, 2026)** is less bright. The colors changed for the whole game, not the brightness alone.
- **Building on the level of the best building games (Dec 30, 2026).** Clean, professional pieces that fit the world, many materials, and a menu that shows them.
- **The companion is a helper with a head of their own (Dec 30, 2026).** They keep a distance and look out, cover you, fetch a kind of thing and never one certain item, and gather wood and fiber. Many options, but a page that is not cluttered.
- **You can take most things apart, but not a whole house (Dec 30, 2026).** Furniture, props and what you placed give parts to build with.
- **The companion is a person (Dec 30, 2026).** Smart and with a mind of their own, never a mummy that follows and stares, and nobody has to steer them with hand signals. They have feelings, they joke (dumb jokes are fine), and they are serious when it counts. See H.37 in the tracker.
- **Bows (Dec 30, 2026).** A wooden bow you make yourself comes after the hunting rifle, as a quiet weapon. The recurve bow comes later, and is found. Plan in [WEAPONS.md](WEAPONS.md).
- **Power and water are a common part of the game (Dec 30, 2026).** Solar panels, mergers, splitters, a breaker box, and running water for planters. They come later than the generator, which stays as it is. Plan in [POWER_AND_WATER.md](POWER_AND_WATER.md).
- **Concrete first (Dec 30, 2026).** Nothing new inside Rockport for now. Concrete gets dialed in before anything else grows. Rockport stays open to drive to, as it is.
- **What you learn, you learn yourself (Dec 30, 2026).** A recipe book stays on its counter in the diner. Nobody can carry it off or hand a recipe on: everybody who plays goes there and reads it. The same for everything later that teaches or unlocks something at a place.
- **The phone has no service (Dec 30, 2026).** **Changed by Chris, Jan 1, 2027:** with a charged phone you have the whole map. Without it you only see the area around you and where you are. The GPS locator gets redone later. It keeps the places you have found, and a new one goes on it when you get there. What you found is yours alone. Players see each other on the round map at the bottom right and nowhere else, so the companion's mark is off the big map as well.
- **They know Concrete, and nothing else (Dec 30, 2026).** So the big map shows all of Concrete from the start. Everything outside of it is dark until you have been there. Rockport opens piece by piece as you walk through it, never all at once, and the highway once you have come along it.
- **You are asked before you leave town (Dec 30, 2026).** At the end of the road the truck stops and the game asks: would you like to go to Rockport, yes or no? It never takes you along by itself.
- **Two players first, and both are people (Dec 30, 2026).** The first version to play together is Nora and Wes, each played by a person. The other two heroes stay out for now, and it is open whether they are in the first version of the game at all.
- **What you find depends on where you are (Dec 30, 2026).** A shop has what it sold, so there is a reason to go to each one. The same goes for whole towns: every town has things no other has, as different as night and day, and the farther ones have what is worth the drive. Nobody who lives by Concrete should be able to stay there for good.
- **A base camp in every town (Dec 30, 2026).** People will want more than one base: one at home, and a camp in the towns further off, near what is found there and near the events. Near towns can be a day trip. The game must make that easy to see and worth doing: a bed you have saved at is where you wake up, so keeping one is worth something. When you die, you pick which one: every bed you slept in counts, and so does your tent (Chris, Jan 1, 2027).
- **A few places are ready-made, and a few people still live here (Dec 30, 2026).** Boarded up, sandbags, a chain fence with a gate: you can build your own, take over a house, or take over one of these. Not in every town, only where it fits, military zones and evacuation points among them. Traders here and there, and one or two people who just live there. Plan in [PEOPLE_AND_PLACES.md](PEOPLE_AND_PLACES.md).
- **What the graphics are for (Dec 30, 2026).** Everything on the map has to look as if it was meant to be there, all of it from the same set. Once that is true, the time goes into the game itself: food that does something for you or against you, health, energy, the companion's little ways. Somebody who plays now and then picks it up at once. Somebody who loves details can go very deep.
- **Cars (Dec 30, 2026).** Many different ones, all old and worn, never two of the same in the same color, and you can get into all of them. Besides your pickup, one or two others on the whole map will run one day, and the best one has to be earned. No car or truck sounds are added.
- **No horde nights (Jan 1, 2027).** "I don't want to do horde nights. I want to do tower defense." In their place: the lure tower, a loud motor on a tripod that you defend until its tank is empty, and events that happen on the map by themselves. All of it: [JAN_1_EVENING.md](JAN_1_EVENING.md). The fifth night stays in the game until the tower works (Claude's suggestion, open).
- **The pickup (Jan 1, 2027).** The El Cajon gets the body of our small pickup and is only called "pickup". The one with the camper on it is the EC pickup. Both run on corn fuel you make, and on nothing else.
- **The repo is public, the surprises are not (Dec 30, 2026).** Code and plans may be read by anybody. Story, and what would spoil a find, is kept in private notes and only pointed at from here.
  - **For a short time the story is here after all (Chris, Jan 1, 2027: "It's just a story").** The laptop has no internet, so this is how he gets it over: [STORY_SO_FAR.md](STORY_SO_FAR.md) and [STORY_SIDE_STORIES.md](STORY_SIDE_STORIES.md), on the branch `notes` only. When he says so, the laptop moves both into `docs/private/` and takes them off here. Until then nobody deletes them, and they don't go onto `main`. After that the rule above counts again.
- **The truck you drive is an old square pickup (Dec 30, 2026).** A mix of the plain two-seaters from the late seventies and eighties, no maker. It takes the place of the long low one. A camper for its bed can be found later.
- **The first truck is a find (Dec 30, 2026).** It stands on the lift in Concrete's auto shop. Without the generator it does not come down. You walk until then.
- **World events (Dec 30, 2026).** Things happen on the map from time to time, such as supplies dropped from a helicopter. Crates of different kinds: food and water, first aid, ammo, weapons, other things. Some of what Deadside does may fit, but nothing is copied. Plan in [WORLD_EVENTS.md](WORLD_EVENTS.md).
- **Four can play together (Dec 30, 2026).** Up to four players in one game, and four heroes. It comes after the daily life of one player. What a friend finds stays in the world they found it in. Plan in [PLAYING_TOGETHER.md](PLAYING_TOGETHER.md).
- **Abandoned, not deserted (Dec 31, 2026, 11:22 AM).** People lived here, fled, and the ones who stayed went one by one. Every place shows what happened there, and nobody explains it ([NIGHT_IDEAS.md](NIGHT_IDEAS.md)).
- **Ten slots, 1 to 0, and anything goes on any of them (Dec 31, 2026, 12:29 PM).** Chris and the first player ([PLAYTEST.md](PLAYTEST.md)).
- **Clean and worn, both kept (Dec 31, 2026, 11:36 AM).** The 18 years are a layer on top with one number, so everything can be used clean in other games ([MY_GAMES.md](MY_GAMES.md)).
- **No fresh food in a fridge (Dec 31, 2026, 11:36 AM).** Drinks and closed jars at the most ([NIGHT_IDEAS.md](NIGHT_IDEAS.md)).
- **Concrete: two living people at the most, and nobody in the auto shop (Dec 31, 2026, 11:32 AM).** You get the truck off the lift yourself: generator, noise, and the dead come. The car guy lives in Rockport ([PEOPLE_AND_PLACES.md](PEOPLE_AND_PLACES.md)).
- **Eighteen years on everything (Dec 31, 2026, 11:28 AM).** Chris: the town looks like "a perfectly drawn map", and this is the one thing that has to change. Not only dirt on the walls: grown over, bent, fallen, broken.
- **Side stories next to the main one (Dec 31, 2026, 11:25 AM).** The trail of the people who fled, and work for you. **Only a chosen few live here, so the work comes from the traders:** supply runs, and a story of their own ([PEOPLE_AND_PLACES.md](PEOPLE_AND_PLACES.md)).
- **You know the real town from the game (Dec 31, 2026, 11:10 AM).** Whoever plays for years and then goes there recognizes everything, the way people know Los Angeles from Grand Theft Auto 5. Real structures in every town, made-up names on them. The list and the test: [REAL_PLACES.md](REAL_PLACES.md).
- **The base game first (Dec 31, 2026, 10:40 AM).** "We need to get the like real base vanilla game, just the survival aspect, not even world events, not even like seasons and stuff like that. We just need to make the game playable." The three weakest parts come first: **taking over any place and making it yours, real sounds that Chris picks himself, and tables and crafting.** Cooking has had enough for now, the rest of it is the cooking DLC. Weather, seasons and world events wait, and whatever is built for them goes in **switched off**, "able to be just flipped on whenever". The first winter is still the big goal, at the end of 2027 now.
- **Daily life first (Dec 30, 2026).** What matters now is living on the map from day to day: loot, salvage, cook, clean, kill the dead, and make better what is there. Building and the tower defense are on the back burner until Chris brings them back.
- **Many more guns (Dec 30, 2026).** With the range of a game like Deadside, all of them made up. Some share ammo, some share parts, some have pieces of their own. The double barrel is the sawed-off: a throwaway gun with the bare minimum. Better guns take many parts. You start with basic weapons and find every other one in certain areas on the map. This replaces "no other guns until Chris approves it" above. Plan in [WEAPONS.md](WEAPONS.md).
- **Rounder, more modern menus (Dec 30, 2026).** The start and pause menus should feel like today's big games and not boxy. The feel only, nothing copied.

### Dec 31, 2026, evening

- **The first trader:** he swaps. Some things he asks for by name, and those pay better. What he wants changes with what is scarce. How you talk and trade with him: [CAMP_AND_CRAFTING.md](CAMP_AND_CRAFTING.md), "The trader" (Chris, Jan 1, 2027).
- **Furniture is storage.** Food in a fridge without power rots. Mice get into wooden boxes. A locked cabinet keeps a friend out.
- **A house wears down.** You keep it up with a base box that you fill with the material the house is made of. The vehicle only needs oil to stay in shape (its fuel is a thing of its own).
- **Who is where, and when.** The dead gather where people used to be, and more of them come out at night. Animals fill the woods and come out at dawn and dusk. Some graze through town. Lawns look like overgrown grass.
- **Sticks** you pick up from the ground by hand. Branches you cut with a hatchet.
- **The lone shop near the western edge becomes a stop by the road,** with a gravel lot and a track to the highway. Its signs get fixed ("For Rent" and "Open" both show), and its rooms glow at night (read as a mistake to fix, because of the next line; Claude asks).
- **One clock** for the sky, the far land and the rooms. The sky gets light slowly, and the sunrise changes with the weather.
- **Animals** sound a bit quieter, and from a direction. Bees and flies pass from one ear to the other.
- **Later.** The boxy 4x4 comes in May 2027 with the bikes and the junkyard. More furniture later. More real animals of the valley all through 2027. A dead bear, wolf and cougar in 2028, no deer.

## Decided by the Forge

Chris can change any of these.

- The tagline, "the neighbors" and "Open House"; the actual working title is now Chris's decision above
- Keep the in-world WIPE YOUR FEET mat, the Contractor and the Landlord as recognizable parts of the same identity
- That something is a generator, and a bigger one brings a bigger horde
- The doormat shows their path
- Every trap is made from farm or garage junk
- Serious world, funny signs
- Set in a valley like Open Most Days, a few years after
- Gray boxes first. No art until the maze is fun.
- Least Concern is the base. The Open Most Days land comes in at Phase 5.
- The Contractor breaks walls, so no maze is perfect
- Losing hurts, but never deletes your base
- Free, solo first, browser only, and the code is public like his other games
- 45 fps is allowed in the worst second of a horde on the laptop. Exploring stays at 60.

## Review corrections integrated into this draft

These are planning corrections recommended in ChatGPT's review, included in this updated master for Chris to verify. They are not permission to skip any task or approval gate. No implementation is claimed.

1. Distinguish a full clear from sunrise survival and failure; only a clear advances the horde tier.
2. Prevent free wall restoration during a siege with condition-based refunds and actual repair costs.
3. Clarify ordinary-neighbor route rules and preview ordinary paths, alternate routes and possible breaches separately as their phases arrive.
4. Put one gray damaging trap in task 0.7 so the test is about defending and improving a maze, not just watching a pathfinding demo.
5. Audit each copied asset before the first public commit; the earlier research and source claims are not a substitute for verification.

## Still open

- [ ] Final name availability and branding check for Uninvited Dead (working title is already selected).
- [ ] Do you die for real, or always wake up in bed? The plan says bed.
- [x] Where does the game save? At the tent, at sleeping bags and at beds. They are also where you wake up, and when you die you pick which one (Chris, Dec 28, 2026, changed Jan 1, 2027).
- [x] Does food matter, or is fuel enough? It matters: Chris asked for the standard survival day and night loop (Dec 28, 2026), so there is hunger, thirst and sleep.
- [ ] How much blood?

## Tests that decide things

- [ ] 0.3 Can the laptop draw 24?
- [ ] 0.7 Is defending and improving the maze fun with gray boxes and one temporary damaging trap?
- [ ] 5.1 Can the valley and a horde run together?
