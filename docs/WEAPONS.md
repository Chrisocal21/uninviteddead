# Weapons

*Belongs to Part 4 of the plan, tasks H.1c and H.1d. The map of all parts is in [MASTER.md](../MASTER.md).*

**What Chris asked for (Dec 30, 2026):** many more guns than the two we have, with the kind of range Deadside has. Some share ammo, some share parts, and some have pieces only they take. As many weapons and parts as we can.

**Ours, not theirs.** Deadside gives us the types and the idea of sharing: pistols, shotguns, submachine guns, assault rifles, sniper rifles and heavy weapons ([overview](https://gameservercheck.com/en/wiki/equipment-and-weapons-in-deadside)). Every gun here is made up: no real maker, name or marking, and nothing copied from another game. They are what a small logging town and its sheriff would have left behind.

## The two ends of it

- **The sawed-off double barrel is a throwaway gun.** You have it, you use it for a few minutes, you get over it, and you hope for a better shotgun. Two shells, short barrels, no shoulder stock, and next to no parts: cloth round the grip and a finish. That is all it ever takes.
- **A good gun is one you build up.** The pump shotgun, the carbine and the rifles have many places for parts, and those parts are worth looking for.

## The guns

Order: what to make first. "Own pieces" fit nothing else.

| Order | Gun | Type | Ammo | How good | Places for parts | Own pieces | Where it stands |
|---|---|---|---|---|---|---|---|
| | Service pistol | Pistol | Pistol rounds | Good to start with | Sight, muzzle, under, magazine, grip, finish | Long magazine, taped magazines | In the game |
| | Sawed-off double barrel | Shotgun | Shells | Throwaway | Grip, finish | None | In the game. Made over on Dec 30, 2026: both ends sawn off, worn and a little rusty |
| 1 | Pump shotgun | Shotgun | Shells | Good | Sight, barrel, forend, stock, shells, finish. Later: muzzle, under | Later: longer tube (holds more), pump grip | In the game since Dec 30, 2026. Holds five, one shell at a time, and the left hand works the pump after each shot |
| 2 | Hunting rifle, bolt action | Rifle | Rifle rounds | Good, slow, hits hard and far | Stock pad, finish. Later: sight (scope), muzzle, under, sling | Later: bolt handle, round holder on the stock | In the game since Dec 30, 2026, made new in code (the old model was one lump). Holds four, one round at a time, and the right hand works the bolt after each shot. It lies with nine rounds in the chest of the camp south-east of town |
| 3 | Old revolver | Pistol | Heavy rounds | Six hard hits, slow to load | Sight, grip, finish | Speed loader, long barrel | You can find one, but not use it |
| 4 | Compact submachine gun | Submachine gun | Pistol rounds | Good up close, eats ammo | Sight, muzzle, under, magazine, grip, stock, finish | Folding stock, long magazine | Not started. Needs a trigger you can hold |
| 5 | Patrol carbine | Assault rifle | Carbine rounds | Rare, the best all round | Sight, muzzle, under, magazine, grip, forend, stock, sling, finish | Its magazines, short barrel | Not started. Needs a trigger you can hold |
| 6 | Lever rifle | Rifle | Heavy rounds | Good, quick for a rifle | Sight, forend, stock, sling, finish | Big lever loop | Not started |
| 7 | Small-bore rifle | Rifle | Small rounds | Weak, but the dead hardly hear it | Sight, muzzle, magazine, stock, finish | None | Not started |
| 8 | Target pistol | Pistol | Small rounds | Weak and quiet | Sight, muzzle, magazine, grip, finish | None | You can find one, but not use it |
| 9 | Self-loading shotgun | Shotgun | Shells | Rare, fast | Sight, muzzle, barrel, under, forend, stock, shells, finish | Box magazine | Not started |
| 10 | Ranch rifle | Rifle | Carbine rounds | Good | Sight, muzzle, magazine, stock, sling, finish | None | Not started |
| 11 | Marksman rifle | Sniper rifle | Rifle rounds | Rare, for far off | Sight, muzzle, under, magazine, grip, stock, sling, finish | Cheek rest | Not started |

## The bows

**Chris, Dec 30, 2026, 12:15 PM: yes, 100%.** They come after the hunting rifle. Noise is what brings the dead here, so a quiet weapon that you make yourself belongs in this game.

| Order | Bow | How you get it | How good | Where it stands |
|---|---|---|---|---|
| After 2 | Wooden bow | You make it | Quiet, slow, weak at a distance. Good for hunting | The model is in `assets/tools/bow_wood.glb`, one lump |
| Later | Recurve bow | You find it: a camp in the woods, sporting goods | Quiet, hits harder and further | The model is in `assets/tools/bow_recurve.glb`, one lump |

The rest of this part is suggested by Claude, for Chris to change.

- **Making it:** branches and plant fiber for the bow. For arrows, a branch, a stone and fiber. All of that is in the game already, and the companion can gather it.
- **Shooting it:** hold to draw, let go to shoot. The longer you draw, the further it goes, and your arms get tired if you wait. The arrow drops on the way.
- **You get arrows back.** Most can be pulled out again, some break.
- **It is quiet, not silent.** Only the dead right next to where it lands turn round. In the head it kills, anywhere else it slows them. So it is no use against a horde, and guns stay worth having.
- **Animals** do not run off after a miss as they do after a shot.
- **What it needs:** the string and the arms of the bow have to bend, so the model has to be cut or bent in code. The arrow, in the hand, in flight and stuck in things (models: `arrow_handmade.glb` and `arrows_factory.glb` in `assets/items`). A hold for the hands, and how others see it. Places for parts: grip and finish.

Heavy weapons are left out for now: they do not fit the town, and they would make a horde too easy.

## What you start with, and where the rest is

**Chris, Dec 30, 2026:** you start with a couple of basic weapons, nothing special and nothing from the end of the game. Every other weapon has to be found, in certain areas on the map.

- **Up front:** the service pistol and the hunting knife, with few rounds. The sawed-off has to be found. **Concrete is for the melee weapons** (Chris, evening of Jan 1).
- **The better the gun, the further you go for it** and the more dead stand in the way.

The places below are suggestions by Claude, for Chris to change and add to. They are all places that exist.

| Gun | Where |
|---|---|
| Pump shotgun | **In the game:** always one in the case under the counter of the sporting goods store on Main Street, with six shells. Now and then one in the bed or the trunk of a truck, with a few |
| Hunting rifle | The abandoned camps in the woods |
| Old revolver | The bank, bedroom drawers, now and then on one of the dead |
| Target pistol, small-bore rifle | Houses, the feed store |
| Submachine gun, patrol carbine | The roadblocks where the roads out of town are closed |
| Lever rifle | The thrift store |
| Self-loading shotgun, ranch rifle | Rockport. On hold with the rest of Rockport (Chris, Dec 30, 2026) |
| Marksman rifle | Further out than Rockport, when there is a place |

## Ammo

Two kinds are in the game: pistol rounds and shells. Four more, brought in one at a time with the first gun that takes them.

| Ammo | Taken by |
|---|---|
| Pistol rounds | Service pistol, submachine gun |
| Shells | Sawed-off, pump, self-loading shotgun |
| Rifle rounds | Hunting rifle, marksman rifle |
| Heavy rounds | Revolver, lever rifle |
| Carbine rounds | Patrol carbine, ranch rifle |
| Small rounds | Small-bore rifle, target pistol |
| Arrows | Both bows. You make them |

## In your hands: the pump and the keys

- The pump is a thing in your pack: one place, 7 lb. You can put it in a chest or a truck, and you lose it with your bag. The pistol and the sawed-off are always with you.
- Both shotguns share the second place on the screen and its key (2). Press it for the one you held last, and again for the other one. The controller goes through everything you carry, as before.
- Loading stops when you shoot. If the gun was empty, the first shell goes in, the pump is worked, and it shoots.

### Where it comes from, and what Concrete is for (Chris, evening of Jan 1, 2027)

- [ ] **Chris:** you find some around town, and that is basically it. The trader has a very small stash, one or two magazines. Buy him out, and he tells you: he won't have any for a while, but they have some in Rockport
- [ ] **Chris:** that is a mission too: you bring back his new supply. **Yes:** a crate you pick up in Rockport, and then he has stock again. So it is your first trip out and a reason to come home
- [ ] **Chris:** somebody in Rockport sells ammunition. It is the first place you go to after Concrete
- **Chris, what Concrete is:** home base. You set up here, and you learn to fight with what you hold in your hand. All the melee weapons are here. When you have done all you can, you are ready for the next place
- It goes with "Concrete first" in [DECISIONS.md](DECISIONS.md): Rockport stays on hold, so the trip comes later. Until then the trader only says the line
- **Open:** the pump shotgun, the sawed-off and the hunting rifle lie in Concrete today. Do they stay?

Ammo is meant to run out ([BALANCE.md](BALANCE.md)). A new kind does not make the others more common, and the dead carry more of what you have a gun for.

## Parts that are shared

A part goes by the place it needs and the kind of gun, never by a gun's name. It is adjusted for each gun it fits: how it sits, and what it does (step 3b in the tracker).

| Part | Goes on |
|---|---|
| Dot sight | Every gun with a sight place, but not the sawed-off |
| White front sight | Pistols, shotguns, lever rifle |
| Scope (new) | Rifles and carbines |
| Muffler, small | Guns for pistol rounds and small rounds |
| Muffler, long (new) | Guns for rifle rounds and carbine rounds |
| Muzzle brake | Everything with a muzzle place, but shotguns get their own (new) |
| Choke (new) | Pump and self-loading shotgun: a tighter shot |
| Slotted barrel | Pump and self-loading shotgun |
| Weapon light, weight | Everything with a place under the barrel |
| Small laser (new) | Pistols, submachine gun, carbine: shoots straighter from the hip |
| Hand stop | Pump, carbine, submachine gun |
| Two legs (new) | Hunting rifle, marksman rifle: steady when you crouch or lie down |
| Cloth wrap, rubber sleeve | Every grip and forend. Cloth is the only one for the sawed-off |
| Butt pad | Everything with a shoulder stock |
| Shell loops, shell holder | Pump and self-loading shotgun. The loops go round the stock, the holder on the left side |
| Taped magazines | Everything with a magazine |
| Sling (new) | Every long gun: quicker to bring up |
| Finishes | Everything |

The rule of the parts stays: each makes something better and something worse, and none is simply the best.

## A gun is done when

- [ ] Its moving pieces move: slide, pump, bolt, cylinder, magazine
- [ ] The hands fit it, and it sits right at the hip, at your eye and at a run
- [ ] It fires, reloads step by step, runs out, and has its own kick and sound
- [ ] Others see you hold it, and the picture in the pack is right
- [ ] You can find it and its ammo in places that make sense, and it is saved. Old saves load
- [ ] Every part that fits it has been looked at on it
- [ ] Keys and controller can reach it, also when you carry several
- [ ] About 15,000 triangles at most in your hands, and a small one for the ground

**How it looks:** made in code first (`tools/assets/guns.py`), like the pistol and the double barrel. Chris makes better skins for them later. No Meshy credits. Sounds are free ones with a license we can use, and go in `CREDITS.md`.
