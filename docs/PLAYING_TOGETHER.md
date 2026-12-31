# Playing Together

*Belongs to Part 4 of the plan, task H.4. The map of all parts is in [MASTER.md](../MASTER.md).*

**What Chris wants (Dec 30, 2026):** up to four players in one game, with two more main characters. How do we do that, what does it take, and how does it fit the playthrough we have?

**Status: a plan, nothing built, not for today.** Read from the code on Dec 30, 2026. The daily life of one player comes first.

## The short answer

- **One player's game is the world.** The others join it with a room code. That computer decides about the dead, the animals, the loot, the doors and the clock, and tells the others.
- **A small relay on Cloudflare passes the messages on.** Nobody has to open anything on their router.
- **Playing alone stays exactly as it is.** It never needs the relay or a connection.
- **The hard part is not the internet.** It is that today the whole game is written around one "you".

## Four heroes, never more than four

Today you pick one of two, and the other is your companion. With four it stays the same idea:

- Two pairs. Each hero has a partner.
- **There are at most four heroes in a world, and each is played by a person or by the game.**
- A friend who joins takes over a hero the game was playing. When they leave, the game plays that hero again. So a companion never vanishes, and nobody appears out of nothing.

| Playing | Who is there |
|---|---|
| Alone | You and your partner, as now |
| Two, one pair | Both played by people |
| Two, one from each pair | Two people, each with their own partner |
| Three | Three people and one partner |
| Four | Four people |

Six bodies on the screen made no difference to the frame time on Chris's laptop (H.3), so four heroes are fine to draw. For stories: each pair has its own, and they cross when both pairs are in the same world. What they are is not written here, because this repo is public.

## What there is already

| Piece | Where | Good for |
|---|---|---|
| One record of what a player does | `player/state.ts` | Everything others see of you |
| Small packets, 20 a second, shown smoothly | `player/wire.ts`, with tests | About 80 bytes each. Ready to send |
| A body worked out from that record | `player/figure.ts`, and B shows your double | Friends look right from outside |
| Rooms for four with a code | Zombie Siege, `server/worker.ts`, `src/net/protocol.ts` | The front door, the seats, coming and going |
| Going down and being helped up | Zombie Siege, `src/game/downed.ts` | Friends picking each other up |
| Rules without drawing, with tests | Most of `game/src` | Can run for several players |

**What we do not take from Zombie Siege:** there the whole game runs on the server. Here that would mean the map, every wall and every body on Cloudflare. Too much to move, and not needed among friends.

## What has to change in the game we have

| Today | With friends |
|---|---|
| Opening a menu stops the world | The world goes on. The menu says so |
| Sleeping jumps to the morning | Only when everybody lies down. Otherwise you rest while time goes on |
| Driving to Rockport loads the other town | Everybody goes along. One town at a time |
| The dead know you and your companion | They go for whoever is nearest, seen or heard |
| The dead turn up around you, never where you look | Around everybody, and where nobody looks |
| Loot is rolled when you search | The host rolls it. What is taken is gone for all |
| One save holds you and the world in one | A part for the world, and one for each player: pack, weapons, health, where you wake up |
| You die, and your bag lies there | Down first, and a friend can help you up. The bag only if nobody does |
| Doors, boards, things taken apart, trucks, gardens | Each change goes to everybody |
| `main.ts`, 2,100 lines around one "you" | The world on one side, a player on the other. **This is most of the work** |
| `zombie/horde.ts` thinks and draws in one | Thinking on the host, drawing everywhere |

**Your own playthrough is safe:** joining a friend never touches your save. Old saves load as a world with one player in it.

## What it costs

Cloudflare counts 20 messages that come in as one request, and messages that go out are free ([prices](https://developers.cloudflare.com/durable-objects/platform/pricing/), read Dec 30, 2026). The free plan has 100,000 requests a day. Worked out, not measured:

| Room | Free, each day |
|---|---|
| Two players, 10 packets a second | About 18 hours |
| Four players, 10 a second | About 11 hours |
| Four players, 20 a second | About 6 hours |

That is all rooms together. Enough for Chris and his friends, not for a crowd. The paid plan has a million requests a month in it, about 60 to 110 hours of a full room, and more of them cost cents.

## The steps, each one playable

1. **Two people walk around in the same town.** A room code on the start menu, both see each other move, aim and eat. No trucks yet. Same time of day, same sky. Nothing else is shared. This tells us if it feels right over a real connection, and it is the cheapest step.
2. **The same world.** Doors, loot, things taken apart, storage, fires, gardens and the clock. The save in two parts.
3. **The same dead, and animals.** The host thinks for them. Hits, noise, going down and helping up.
4. **Living together.** Riding in the truck, driving to the other town, sleeping, hordes that grow with the number of players.
5. **Four.** The two new heroes, a friend taking over a companion and giving them back, and the two stories crossing.

### Step 1, a first try (Dec 30, 2026, 5 PM)

**Taken over by the laptop `[claude]` from 5:20 PM. The chat leaves `game/src/net/`, `relay/` and this branch alone.** In this order:

1. **See it work. Done, 5:35 PM.** The pretend player and two windows side by side ([picture](pictures/2026-12-30/1727-two-players.jpg)). Measured between the two: walking is seen at the right speed about 0.1 s late, every shot arrives, and so do guns, crouching, the flashlight, reloading, falling down and waking up. Leaving, reloading and joining again work. Fixed: joining somebody on day 5 cost you five days of food and water, a photo taken in a room went into your own album, and the line that says who you are was lost after a click the browser refused.
2. **Playing alone is exactly as before. Checked:** without `?room=` nothing of this runs. A save and a photo from before a visit to a room were the same after it, and Continue goes on from there. 1,146 tests and the build pass.
3. **On `main`,** so it can be opened on the live site: pause menu, Mods, "Playing together, a first try".
4. **The relay is up** (Dec 30, 2026), on Chris's own Cloudflare login, with the fixed name `uninvited-dead-relay` and its plain address. [relay/README.md](../relay/README.md) says what was checked and how to change it. Found on the way and fixed: after a short break in the Wi-Fi you would have been told that two are playing already, for good.
5. **Two devices. Done:** Chris played with a friend over the live site, Dec 30, 2026, evening. A tablet works too, but only with a controller or a mouse and keyboard: the game has no touch controls yet. Chris types the room code himself. It never goes into this repo, a test, a commit or a picture.
6. **If the host leaves. Built:** the friend is told within a second and is back on the title after about five. A line that only drops does not count as leaving: they are told "has left", can go on walking, and meet again when it is back. Also built: nobody can stand inside the other one, and two who come in at the same moment start side by side.
7. **The same for both, one at a time** (Chris, Dec 30, 2026, evening: "start on the same zombies next"):
   - [ ] The dead. Built, and tried with two copies over the relay
   - [ ] Doors, windows and boards of the town. Built, and tried with two copies
   - [ ] What is in drawers, shelves, cars, chests and on bodies. Built, and tried with two copies
   - [ ] What you take from the land or take apart: branches, plants, trees, furniture, wrecks. Built, and tried with two copies
   - [ ] What you put down: walls, furniture, storage boxes, fires, bedrolls, planters, the generator. Built, and tried with two copies over the relay
   - [ ] The truck: seeing each other in it, riding along. Built, and tried with two copies over the relay
   - [ ] Patching each other up and helping each other up. Bad wounds stay until somebody does, so this matters now. Built, and tried with two copies over the relay
   - [ ] The animals: deer, rabbits, the bear. Built, and tried with two copies over the relay
   - [ ] The small rest: dishes on a fire, the fires of the town's camps, bait, dropped bags, plans for a building, sitting down, carrying an animal. Built, and tried with two copies over the relay
   - [ ] The new cooking: every place on the fire, the pot, and the work at the prep table. Built, and tried with two copies


Chris: "be on the same map together, wander around together", and test it with a player that is not real. On `main` since Dec 30, 2026, evening.

| How | Address | State |
|---|---|---|
| Alone, with a pretend player | `?room=bot`, or the Mods tab | Works. It walks about town by itself, stops, aims, shoots, crouches, eats, and comes to see you every minute or so |
| Two windows of one browser on one computer | `?room=test`, twice | Works. The first is Nora, the second is Wes. Only the window you clicked last has the mouse; the other one stands where you left it |
| Two computers | **Multiplayer on the start menu:** type a code, pick Nora or Wes. Or `?room=` and a code | Works. Chris played with a friend |

- **Shared:** where you are, how you move, what is in your hands, aiming, crouching, eating, shots, who plays whom, and the clock (whoever was there first; after that nobody goes back in time). The other one's dot is on the round map.
- **Shared since the evening of Dec 30, 2026:** the dead, the doors, windows and boards of the town, what is left in places and pockets one of you searched, and what one of you takes from the land or takes apart. A tree falls the same way for both, with the same wood on it. Somebody who comes in later gets all of it as it is by then.
- **Shared since the same night:** what you build and put down: walls, floors, doors, stairs, furniture with what is in it, storage boxes with their labels, bedrolls, campfires, planters and the generator. Put up, moved, broken, mended or taken down by one of you, it is so for both. **A storage box is how you hand each other things** until there is a way to do it by hand.
- **Shared since late that night:** the trucks. You see who is at the wheel, with both hands on it, and the truck moves, turns, lights up and throws dust as it does for whoever drives. Doors, tailgate, parts, what lies in the bed and in the glovebox, and where it is parked are the same for both.
- **Shared since the end of that night:** the animals, with who shot one, who butchers it and where a carried one is laid down. A dish on a fire: one puts it on, the other may take it off. The fires of the town's own camps, bait, a bag one of you dropped, and what is marked out and not built yet, so one marks and the other builds. You see each other sit on a chair or in a parked car, and carry a deer. The game says what is shared when you meet.
- **Shared since Dec 31, 2026: the new cooking.** Every place on a fire by itself, so each of you lays on patties and either of you takes any of them off, as red, brown or burnt as it is. A pot at a camp has the same bowls left in it for both, and either of you can put more in. The prep table and the crafting table stand for both, and you see what your friend does at the prep table: the meat under the knife, the grinder, the mortar, the patties on the board.
- **Each of you has their own:** the line and the fish on it, the pack, the parts on a gun, what you have learned, hunger, thirst and tiredness.
- **Not there yet:** standing in the bed of the truck while the other one drives, shooting out of the window, and a crash hurts only the driver.
- **How the dead work.** The computer of whoever was there first thinks for them. The other one shows them about a third of a second later, tells which of them it hit, and is told when one bites. If no word comes for four seconds, the second computer goes on by itself, so nobody stands among frozen dead. More than 150 m apart, each of you has a crowd of your own around you. Whoever has the menu open is left alone, and for the other one everything goes on.
- **How the animals work** (`animals/share.ts`). As with the dead, the computer of whoever was there first thinks for them, and they notice both of you. The other one shows them a moment later: a running deer is about half a meter apart between the two screens. One you shoot falls at once on your own screen. If both of you butcher the same one, the first gets the meat, and the other one is told.
- **How doors and drawers work.** Whatever changes one, a hand, a hammer or the dead, its new state goes to the other computer within a quarter of a second. If both of you change the same one in the same moment, the one who was there first says once more how it is, and both have the same again (`world/shared.ts`).
- **How cooking works.** A dish is called by its fire and its place on it (`world/placed.ts`). It cooks on both computers, and every four seconds of cooking they agree on how far it is. Work at a table is told along with how you stand and move (`camp/prepShare.ts`). There is food for one table at a time on each screen, and your own work comes first.
- **How building works.** Every piece has a name made of its kind and its place, and a short line that says how it is (`world/placed.ts`). Only what changed is sent. Whoever puts it up pays for it, whoever takes it down gets the parts. What changes by itself, the gas in the generator and what grows, runs on both computers and is only told in steps.
- **How the truck works.** Whoever sits at the wheel drives it on their own computer, and the other one shows it a quarter of a second later (`car/aboard.ts`). **G at the right door gets you in beside the driver.** You look about, open the glovebox, change the view with C, and get out on your side once it stands. When the driver gets out, G slides you over to the wheel. If both reach for the same seat, whoever was there first has it, and the other one is told. A friend who comes in while you drive sits beside you right away. The truck pushes a friend on foot aside and never hurts them. The dead go down under it whoever drives.
- **How going down works** (`life/aid.ts`, with the times from Chris's Zombie Siege). With no health left you lie there for 45 seconds, and the dead leave you alone. **G within two meters helps the other one up**, and that takes 4 seconds. While somebody is at it, your time does not run. You get up with 40 health, and the wound is a bad one. If nobody comes, you wake up at home and your bag lies where you fell, as it does when you play alone. Holding G gives up sooner. If both of you are down, or the other one is gone, it is over after 3 seconds.
- **Patching each other up.** Look at the other one from close by and press G. It takes the best you carry: medicine first, or two pieces of cloth. The game tells you when the other one has a bad wound or is down, their dot on the round map turns red, and the line at the top left says how far off they are and how long they still have.
- **The pretend player does all of it too.** It gets bitten, goes down, can be helped and patched up, and comes for you when you are down or badly hurt.
- **Left out of the truck for now:** standing in the bed while the other one drives, and shooting out of the window. A crash shakes both, but only hurts the driver.
- **Coming in late.** News about the town waits until you are in the game and your clock is right, and what was there before you came makes no sound.
- **Never too much at once.** The relay throws away what comes faster than 25 messages a second. What has to arrive waits its turn (`net/paced.ts`), five a second at most.
- **Both of you need the same version of the game.** If one page is older, the game says so: reload both.
- **Who you are (Chris, 6:11 PM: "no one's picking Nora every time"):** you pick Nora or Wes on the Multiplayer page (`&as=her` or `&as=him`). If both pick the same one, whoever came first keeps it, and the other is told so. Whoever opens a plain link gets whoever is free.
- **For friends who need it simple:** in a room, the menu has "Copy the link for your friend". Whoever opens that link has nothing to type.
- **The first real game (Chris and a friend, Dec 30, 2026, evening):** two people played over the live site. In Chris's words it was "almost two games in one": each had their own zombies, boards on windows showed only for whoever put them up, and some things were missing for one of them.
- **The same woods for everybody in a room.** Low draws half the trees and Medium 70%, so one of you could walk through a tree the other one saw. In a room everybody has the same ones now, whatever their graphics (`SAME_WOODS` in `land/world/quality.ts`). Buildings, rooms, furniture and cars were the same already. Grass and flowers still go by your graphics. What one of you takes, opens or takes apart is still only gone for them.
- **Nothing is saved in a room,** and your own playthrough is not touched. No sleeping, and no driving to the other town.
- All three go through the same messages (`game/src/net/`), so what works with the pretend player works over the relay. Everything that comes in is checked first (`msg.ts`).

**Before step 1:** the daily life of one player is good, and Chris has said so. Then `main.ts` gets split, with nothing changing for somebody who plays alone.

**From now on, at no extra cost:** new rules stay pure functions with the player handed in. Chance is rolled in one place, not in the drawing. New things in the save say whether they belong to the world or to a player.

## Decided

- **What a friend finds stays in the world they found it in (Chris, Dec 30, 2026).** They cannot take it home into their own game. So the host's save keeps each friend's pack, weapons and health, and gives them back when that friend joins again. That needs a way to know a friend the second time: an id kept in their browser is enough to start with.

- **What you learn is yours alone (Chris, Dec 30, 2026).** A recipe book stays on the counter it lies on. One player reading it teaches nobody else, and it cannot be picked up or handed over. Everybody has to go there. The same goes for everything the world will teach or unlock at a place, now and later. So `recipes` belongs to the player in the save, never to the world, and the book itself is never "taken".
- **You see each other on the round map only (Chris, Dec 30, 2026).** Not on the phone and not on the big map. Far away, the other one shows at its edge, so you know the direction. The places on your phone are the ones you have been to yourself, so `found` belongs to the player in the save, and so does `seen`, what is still dark on the big map.
- **Far apart is fine.** Each computer draws only what is around its own player. The host also has to think for the dead and the animals around the other one, so that costs the host a little.
- **Your things are yours, the companion's are the companion's (Chris, Dec 30, 2026, 5:07 PM).** A friend takes over the body, never the pack. The first time in a world they start from scratch. After that they go on where they left off there, with everything they had, however long the host has played with the companion in between. So the save keeps two kits for that hero: the companion's, and the friend's. Nobody ever comes back to eaten food and spent ammo.
- **A friend comes in where the companion is (Chris, 5:08 PM).** If the dead are too close there, or a fight is on, they wait outside with a line that says so, such as "Too many of the dead around. Waiting for a moment to put you in."
- **What the companion was carrying goes home (Chris, 5:08 PM).** When a friend takes over in the middle of a loot trip, what was found on it goes into a box at your base, or into the truck if there is no base.
- **A room code (Chris, 5:09 PM).** The host picks it, and friends type it in. It is never written in this repo, which is public.
- **Two first, and both are people (Chris, Dec 30, 2026).** The first test is Nora and Wes, each played by a person, so there is no companion in that game. The other two heroes stay out for now. Many questions about them are open, also whether they are in the first version at all. Step 5 above waits for that.

## For Chris to decide

| # | Question | Lean |
|---|---|---|
| T2 | A small server of our own on Cloudflare? RULES.md says no servers so far | Yes, only as a relay |
| T3 | Can friends hurt each other? | No |
| T4 | The host leaves: does it end for everybody? | Yes, saved first |
| T5 | Strangers too, or only friends with the code? | Only friends |
| T6 | Do they talk in the game? | No, they use Discord or the phone |
| T7 | Two boxes at a base, an idea from Chris (5:08 PM): one that keeps the base from falling apart, and one that keeps what belongs to people who are not here now, the companion's finds among it. Should a base wear down at all? | The second box yes, with the first shared base. Wearing down only later, and gently: nobody should lose a house because they had a busy week |
