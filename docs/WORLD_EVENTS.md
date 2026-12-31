# World Events

*Belongs to Part 4 of the plan, task 6.8. The map of all parts is in [MASTER.md](../MASTER.md).*

**What Chris wants (Dec 30, 2026, 11:24 to 11:26 AM):** things that happen on the map from time to time, whether you go there or not. Supplies dropped from a helicopter over a town, in case anybody is there to pick them up. Different kinds of crates, made from the ones we have. And a companion you can send to fetch things while you do something else.

**Status: a plan, nothing built, not for today.** Lines marked *(Chris)* are his. Everything else is a suggestion by Claude, for him to change.

## What makes them ours

Chris: some of what Deadside does may fit, a lot of it he does not want to steal, and that game has no zombies.

- **What makes ours different is noise.** There, other armed people come for the crate. Here the helicopter wakes the whole town. The dead walk to where it came down, and the streets they leave are quiet for a while.
- **So every event is a choice:** go for it, use the quiet streets for something else, or stay in and shut the door.
- **Left out:** armed patrols, camps full of gunmen, a briefcase to steal on the road. They are that game's own ideas, we have no people who shoot, and 24 bodies close by is about what a browser carries.

## The drop

1. **You hear it first.** A helicopter, from down the valley, about a minute before you see it. No mark on the map and no message.
2. **It comes over, lets one crate go, and leaves.** It always comes up the valley from the west and goes back the same way, so somebody who pays attention can notice. The crate hangs under a parachute and lands in the open: a street, a yard, a field, the bank of the river.
3. **The dead heard it too.** Those near turn and walk there. 6 to 12 of them, never more than the map holds at that hour.
4. **Opening it takes a few seconds,** out in the open, with your back to something.
5. **It does not wait for ever.** After about a day it has been opened and is empty. The case and the parachute stay, so you see what you missed. The cloth can be cut up and used.

**Now and then it goes wrong:** the parachute hangs in a tree, it lands on a roof, or it goes into the river and drifts.

## The kinds of crates

*(Chris)* food and water, first aid, weapons, ammo, and other things. **We use `props/supply_case.glb`,** the orange case with two latches, which is in the game already. One model in five colors, with the word on the lid, so nobody has to go by the color.

| Crate | Color | What is in it, all of it in the game today | How often |
|---|---|---|---|
| Food and water | Green | Beans, jerky, crackers, bottles of water | Most often |
| First aid | White | Bandages, painkillers, now and then a first aid kit | Often |
| Ammo | Sand | Rounds and shells | Sometimes |
| Tools and building | Orange | Nails, scrap, cloth, spare parts, a tool, seeds, a can of gas | Sometimes |
| Weapons | Gray | One part for a weapon, a few rounds, and seldom a gun | Rare |

- **You see which kind it is** as it hangs under the parachute. Then going for it is a decision and not a lottery ticket.
- **Weapon crates and "every gun has to be found in its place" get in each other's way.** So a gun out of a crate is one of the ordinary ones, and worn. The good ones are only where [WEAPONS.md](WEAPONS.md) puts them.
- `props/crate.glb`, the wooden one, stays for farm goods in the truck. Its look is too plain to be the prize.

## Send your companion

*(Chris)* You can send them to fetch certain things, so two jobs get done at once.

**In the game already, for him to try:**
- Hold J for the ring of orders. Point at a cupboard, a car, a tree or a spot, and they see to it.
- On their page: go out for building materials, food and water, medicine, or ammo. They are gone for some hours and can come back hurt, never dead.
- Gather wood, logs, fiber or stones, search what is near, take things apart, mend what is broken.

**What is missing:**
- [ ] **"Go and get that crate."** They bring what fits in their pack. You go yourself: all of it, and sooner.
- [ ] **A place on the map.** You mark it on your phone, and they go through that house or street and come back.
- [ ] **From home:** "bring me the planks out of the box", while you stay where you work.
- [ ] Hunting, fishing and the garden as things to send them for (already planned, H.27)

## More events, for later

| Event | What happens | Why it is good for us |
|---|---|---|
| An alarm goes off in a shop | The dead gather there, and the far side of town is quiet | Uses the same noise rule, needs no new model |
| A pack on the move | 10 to 15 of them come down the highway by day and through town. You hide, or lead them off | The horde at another hour, with a way out |
| The salmon run | For two days the river is full. Good fishing, and bears come for it too | Belongs to this valley. Fishing and bears are in |
| A light that was not there | One house has a light at night. In the morning somebody has gone and left something | Makes the town feel lived in, needs nobody who talks |
| A traveler at a fire | One person, one thing to swap, gone the next day | After the first trader (5.8) |
| The helicopter that does not make it | Once in a game. Smoke over the woods, and a long walk to it | A place to find, and a piece of the story |

The ten small things that find you (6.7) are the little brothers of these. They stay as they are.

## Rules for all of them

- **One at a time, about every second or third day.** Never the first two days, and never on the day of a horde.
- **The world tells you, not the screen:** a sound, smoke, a light, birds going up.
- **It goes on without you.** Nothing is lost for good if you stay home.
- **It never beats looting.** If players start to wait for the next crate, there is too much in it. That is what happened to Conan's caravans ([BEST_SURVIVOR_GAME.md](BEST_SURVIVOR_GAME.md), part 3).
- **Easy, Normal and Hard** change how many of the dead come, not how good the crate is.
- **Playing together:** the host decides, everybody hears it, and there is one crate for all.

## What it takes

- [ ] **The dead go to a noise that is not you or your companion.** `zombie/mind.ts` can do it already, `zombie/horde.ts` only ever hands it your noise and theirs. A bell or a radio to lure them ([IDEAS.md](IDEAS.md)) needs the same thing, so it is worth doing first
- [ ] The rules of events as pure functions with tests: what, where, when, how long. They go in the save, on the world's side. Old saves load
- [ ] The case in five colors, a parachute made in code, and a lid that opens. The case is one solid piece today
- [ ] A helicopter. It is only ever seen from below and far off, so a simple one is enough. A free one with a license we checked, or made in code. No markings
- [ ] Its sound, made in code like the others, louder and duller with the distance
- [ ] No row in the speed log more than 5 fps slower while it flies over

**First to build:** the noise, then the drop with food and first aid only. If going for it is exciting, the other crates are quick.


## A crash on the road (Chris, Dec 30, 2026, late evening; a plan, not started)

The biggest event of all, and the rarest. Something heavy has gone off the road, with things in it that are worth a race: medicine, for example. You hear it, you see the smoke, and the dead heard it too. Get there, get what you can carry, get out. Chris loves this one. **Whose it was, what happened, and the big prize are in his private notes.**

## They take turns (Chris, Dec 30, 2026, 9:00 PM)

One event at a time, and the next one is in another town, round and round. So there is always a reason to travel, and to have a camp in more than one town: a bed, a box and a fire near where things happen. The idea of a cycle is common in open world shooters; places, kinds and texts are our own.
