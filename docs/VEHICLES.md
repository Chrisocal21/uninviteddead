# Every Vehicle

*Belongs to Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md). Counted by the chat on Jan 1, 2027, from the game's own code on `wip/pack`.*

## What becomes of them (Chris, evening of Jan 1, 2027)

A plan, nothing of it is built. **Chris** said it, **Yes** is Claude's idea and he said yes, **Idea** is still open.

**First only the two trucks.** The El Cajon is the only one that drives, so its insides become the base of every car you will ever drive.

| What | Body | Name in the game |
|---|---|---|
| The one you drive | The small pickup that is under the camper today, without the shell, open bed | **Pickup** |
| The second one | The same small pickup with the camper on it | **EC pickup** |
| After those two | The square wagon, then the square 4x4. The base gets longer for one and higher for the other | as they are |

- [ ] **Chris:** the name El Cajon goes. The old square pickup that stands about in town is a different car and stays as it is
- [ ] **Chris:** other wheels, and less shiny. The worn paint of the parked cars, only milder
- [ ] **Chris:** cars are built out of real pieces, inside and out, that you take off, swap and make better. First on the pickup: both doors, the tires, the battery, the engine, and a fuel tank in the bed right behind the cab, which costs some room for loot
- [ ] **Chris:** the engine is a four-cylinder to start with, made from the parts we have (`engine_*` in `game/public/assets/items`). Bigger ones come later. Mock-up with 26 separate pieces: [motor-parts.js](mockups/motor-parts.js), [picture](pictures/2027-01-01/evening-motor.jpg)
- [ ] **Chris:** you can sleep in the back of either truck. **Idea:** it counts as a bed you wake up in, a little worse than a bed in a house
- [ ] **Chris:** the camper is "a little bare and terrible looking". Mock-up of a better one: [camper.js](mockups/camper.js), and the truck under it, built new panel by panel: [pickup](mockups/pickup) (`body.py` is the shape, `mats.py` the paint, for Blender). Most of the gear in it is ours already. No chrome wheels, plain steel ones

![The pickup](pictures/2027-01-01/evening-pickup.jpg)

![The camper from outside](pictures/2027-01-01/evening-camper-outside.jpg)
![The camper inside](pictures/2027-01-01/evening-camper-inside.jpg)

- [ ] **Chris:** the back of both trucks gets a foot longer (0.305 m), so that Nora (1.72 m) and Wes (1.82 m, `friend/duo.ts`) fit in the bed. In the first mock-up it was 1.54 m, now it is 1.85 m. The rear axle moves back by about half of that
- [ ] **Chris:** the truck looks too much like a drawing. It needs the small real things: gaps between the panels, rubber round the windows, chrome trim, real mirrors and handles, tires with tread, and wear where it really happens
- [ ] **Chris:** PICKUP stands across the tailgate, giant, **stamped into the metal** and not painted on, and nothing else is written there. On both trucks
- [ ] **Chris:** everything on the camper works, it is not decoration:
  - **The roof:** you put things on the rack and take them off again
  - **The traction boards** on the left side: you take them off and use them when the truck is stuck
  - **The tube** on the right side is an awning: it rolls out
  - **The drawers and the shelf** inside: you open them and keep things in them
- Found while drawing it: the drawers have to sit higher than the bedding, or they run into the sleeping bags. In the second mock-up the counter is 36 cm over the bed and the drawers start at 20 cm
- The mock-ups are far too heavy for the game as they are. Take the shape and the layout, not the triangles
- [ ] **Chris:** a few models we own and don't use should stand in the world: the lifted blue pickup, the rusty blue pickup, the burned-out pickup. Not the farm things and not the boxy ones. They are one solid body with loose wheels, 42,000 to 60,000 triangles, so: slim them first, take badges off, and then they are parked cars you can take tires from
- The tow trucks are off the list for now

## In the game: 207

| Vehicle | How many | What for |
|---|---|---|
| El Cajon | 3 | Becomes the pickup, first of all |
| Square wagon | 17 | Third, on the same base |
| Square 4x4 | 18 | Fourth, on the same base |
| Camper pickup | 21 | Becomes the EC pickup, second |
| Square sedan | 16 | Parked, for parts |
| Round sedan | 18 | Parked, for parts |
| Hatchback | 19 | Parked, for parts |
| Coupe | 19 | Parked, for parts |
| Wood-side wagon | 19 | Parked, for parts |
| Minivan | 18 | Parked, for parts |
| Old square pickup | 18 | Parked, for parts |
| Crew cab pickup | 19 | Parked, for parts |
| Ambulance | 1 | Parked, to search |
| Fire engine | 1 | Parked, to search |

## Ours, and not in the game: 25

All in `game/public/assets/vehicles/`. **Chris wants the three in bold,** not the farm things and not the boxy ones.

| Vehicle | File | Triangles | Made from |
|---|---|---|---|
| **Rusty blue pickup** | `pickup_blue_rust` | 44,464 | Ours (made in Meshy) |
| **Lifted blue pickup** | `pickup_blue_lifted` | 42,202 | Ours (made in Meshy) |
| **Burned-out pickup** | `pickup_brown_rust` | 60,122 | Ours (made in Meshy) |
| White tow truck | `tow_truck_white` | 46,615 | Ours (made in Meshy) |
| Gold tow truck | `tow_truck_gold` | 46,368 | Ours (made in Meshy) |
| Tractor | `tractor` | 24,423 | Ours (made in Meshy) |
| Plow | `plow` | 6,000 | Ours (made in Meshy) |
| Delivery truck | `delivery-truck` | 4,394 | Ours, from CC0 parts |
| Grain truck | `grain-truck` | 4,452 | Ours, from CC0 parts |
| Farmhand pickup | `farmhand-pickup` | 3,646 | Ours, from CC0 parts |
| Fisher pickup | `fisher-pickup` | 3,752 | Ours, from CC0 parts |
| Hunter pickup | `hunter-pickup` | 3,742 | Ours, from CC0 parts |
| Smoker pickup | `smoker-pickup` | 4,216 | Ours, from CC0 parts |
| Butcher van | `butcher-van` | 1,896 | Ours, from CC0 parts |
| Clerk sedan | `clerk-sedan` | 1,726 | Ours, from CC0 parts |
| Semi truck | `semi_truck` | 3,328 | Ours |
| Farm cart | `farm-cart` | 2,638 | Ours, from CC0 parts |
| Harvester | `harvester` | 6,832 | Ours, from CC0 parts |
| Seeder | `seeder` | 2,406 | Ours, from CC0 parts |
| Flat trailer | `flat-trailer` | 2,360 | Ours, from CC0 parts |
| Grain trailer | `grain-trailer` | 2,002 | Ours, from CC0 parts |
| Boat trailer | `boat-trailer` | 1,524 | Ours, from CC0 parts |
| Fishing boat | `fishing-boat` | 520 | Ours, from CC0 parts |
| Wrecked pickup | `wreck_pickup` | 3,236 | Ours |
| Wrecked step van | `wreck_step_van` | 2,900 | Ours |

## Free ones we could get

Licenses were read from saved copies of the pages on Jan 1, 2027. **Look at the page again on the day you download,** and write the source into the credits. This repo is public, so only what may be passed on.

| Model | By | Fits? | License | Good to know |
|---|---|---|---|---|
| [Covered Car](https://polyhaven.com/a/covered_car) | Poly Haven | Best pick | CC0: free, no credit needed | A car under a dusty cover, 13K triangles. Realistic. Great in a garage. |
| [Retro Car With Interior](https://bricchi-games.itch.io/retro-car-with-interior) | Bricchi Games | Best pick | CC BY: free, you must credit | 1980s sedan, 3,092 triangles. Hood, trunk, 4 doors, 4 wheels and steering wheel are separate pieces. Fits the pull-it-apart idea. The page says Creative Commons, and the author says version 4.0 in a comment. |
| [Zombie Apocalypse Kit](https://app.cinevva.com/game-assets/free-3d-vehicle-models) | Quaternius | Maybe | CC0: free, no credit needed | Truck and armored truck. Simple shapes, so it needs our worn paint. |
| [Motorhome](https://sketchfab.com/3d-models/free-gmc-motorhome-reimagined-low-poly-6hiH0iyDqXqtdD9wbqSbyLLhKmz) | Lionsharp Studios | Maybe | CC BY: free, you must credit | Old rusty RV, built so you can add an inside. Modeled on a real make. The shape needs changing. |
| [Destroyed Car 03](https://sketchfab.com/3d-models/destroyed-car-03-backrooms-car-gameready-ver-efc4dfe2c7284a64bc9281eb4f61d402) | Renafox | Maybe | CC BY: free, you must credit | Wrecked 1980s sedan. Modeled on a real make, and tagged not for use with AI tools. |
| [Garbage and tow trucks](https://sketchfab.com/3d-models/3d-garbage-tow-trucks-2067e9ddb55d41a5a09d450a6bc5aec3) | On Sketchfab | Maybe | CC BY: free, you must credit | Garbage truck, tow truck and a car, with wheels as separate pieces. You already own two better tow trucks. |
| [Low Poly Truck](https://sketchfab.com/3d-models/low-poly-truck-98826ebd44e2492298ac925461509216) | Arifido | Maybe | CC BY: free, you must credit | One truck, 11.3K triangles. Not looked at closely. |
| [French delivery van](https://sketchfab.com/3d-models/french-delivery-van-low-poly-model-a350a422d200485ea57778dc42139edc) | Daniel Zhabotinsky | Poor fit | CC BY: free, you must credit | Old delivery van, 7K triangles. French, so odd for Washington. |
| [PSX Style Cars](https://ggbot.itch.io/psx-style-cars) | GGBot | Sounds only | CC0: free, no credit needed | Wagon, sedan, hatchback, minivan, police and taxi, burned-out car, 1920s car, step van. Also engine, horn, door, hood and trunk sounds. The cars are PlayStation 1 style and will not match. The sounds could. |
| [Free Low Poly Vehicles Pack](https://rgsdev.itch.io/free-low-poly-vehicles-pack) | RGSdev | Poor fit | CC0: free, no credit needed | Police cars, pickup, van, bus, limousine, monster truck and more. Cartoon look |
| [Car Kit](https://kenney-assets.itch.io/car-kit) | Kenney | Poor fit | CC0: free, no credit needed | Cars, trucks, vans, garbage truck, tractors. Toy look. Parts of it are already in your van and sedan. |
| [LowPoly Cars](https://opengameart.org/content/lowpoly-cars) | Quaternius | Poor fit | CC0: free, no credit needed | Sports, police and taxi cars. Cartoon look |
| [City Builder Bits](https://app.cinevva.com/game-assets/free-3d-vehicle-models) | Kay Lousberg | Poor fit | CC0: free, no credit needed | Hatchback, police, sedan, wagon, taxi. Toy look |
| [Low Poly Vehicles Pack](https://opengameart.org/content/low-poly-vehicles-pack) | On OpenGameArt | Poor fit | CC0: free, no credit needed | Bus, jeep, pickup, sedan. Cartoon look |
