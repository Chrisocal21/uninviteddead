# Somebody else plays it

*Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md). What players said or did, while they played. No names in here.*

**How to use it:** what a new player trips over counts more than any idea of ours. Each line gets a number that stays. Fixed ones go to the bottom, with the day.

## Dec 31, 2026, from 12:20 PM: the first person besides Chris, with Chris beside them

| # | What happened | What it means | Where it stands |
|---|---|---|---|
| 1 | In the market there is a lot on the shelves, and you cannot tell what you can take. **Chris:** "Not everything shows what you can and cannot pick up. So maybe like a product outline, a highlight to the item on the shelf that is able to be picked up. That way you're not running around just getting nothing." | Today what stands on a shelf is only scenery. You search the whole shelf once, and about half of them have nothing. So what you see and what you get have nothing to do with each other | **Next**, see below |
| 2 | **You cannot drop anything.** **Chris:** "The only way to drop something is to put it in a box. Or give it to your companion, but that will potentially just fill him up, so he won't be able to do anything." | True: there is no way to put a thing on the ground. With a full pack you stand in front of something good and cannot take it | **On today's list**, together with picking up what you placed |
| 3 | **Boots that were found cannot be put on.** "There's no ability to put clothing on that you pick up." | True for all clothes: shirt, jeans, boots, rain jacket, cap, gloves. They sit in the pack and nobody can wear them | **On today's list**, after the drop |
| 4 | **The bar at the bottom cannot be touched.** The player: "I just put carrots on my 4, but my 5 slot's open. It doesn't really matter, I can't touch it." **Chris:** "Do 1 through 0 on your hotbar at the bottom of the screen, and have it so you can mix and match what you want, just like Dune." | True: the five slots are fixed. 1 is the pistol, 2 the shotgun or rifle, 3 the knife or axe, 4 whatever there is to eat or drink, 5 medicine. You cannot say what goes where | **On today's list**, right after the drop |
| 5 | **You want to work with the person in the pack page.** Chris: "The biggest thing is making the tab, basically your pack menu, interactable with the character." | Today the page is a list. You cannot put a thing on the body or in the bar | Together with number 4 |
| 6 | **The companion walks off while you are still in his menu.** Chris: "If you're still in the companion's menu, he should be standing there. If you press go search something and you're still there, he should still be there, because you're technically still talking to him. As soon as you exit that menu, that's when he runs off." | True: an order starts the moment you press it, with the menu still open. And "go get" closes the menu by itself | **Next**, small, together with number 1 |
| 7 | **"He just morphed inside."** Chris: "You can just climb through the windows. There's no animation to climbing through windows, so that's where he said it was just morphing through the window." | In your own view there is only a small tilt of the camera, no hands and no legs. Seen from outside the body does play a move for getting over something, but it was not made for a window | **On today's list** |
| 8 | **Backpacks lie on the ground, and you want to take one whole.** Chris: "Different backpack sizes, and then basically be able to take a backpack in whole with everything in it, and just toss it in the back of your truck. And grab another one and just keep going around like that." | Was not in the plan. Only "a bigger pack" from a sewing machine was. What lies on the ground today is your own bag from when you died, and you can only take the things out of it. The truck bed does draw bags | January, after the pack page: it builds on that one |
| 9 | **"Driving's not available. It doesn't act like it is."** Chris: "It's in there. You just have to find the car." | You can get into every parked car, turn the key once, and it says "Dead. This one will never run again". Only three trucks run, and nothing in the game says so or where to look | Small, with the next ones. When the truck stands on the lift there is one, and it is the big goal |

**What worked:** the companion's menu when you walk up to him. Chris: "It used to be a full-blown page, but it was way too much. You gotta keep it simple. I like that better." With me, behind me, protect: "That way he's not running off, and I can just do what I gotta do." It stays this small.

## 1. Shelves show what you can take

**First of all, and before today's work goes live (Chris, 12:46 PM):** "Are you able to remove stuff from shelves if there isn't anything physically on those shelves?" So a shelf with nothing to take is drawn bare and says nothing. The outline comes after that.

- **What is in a shelf really stands on it,** as the thing itself, the way the fridge does it already (`world/larder*.ts`). Take it, and it is gone from the shelf.
- **An outline around it** when you are close (about 3 m) and look that way. Thin, warm and quiet, never through a wall. It gets stronger on the one thing you are looking straight at, with its name.
- **Everything else is clearly nothing:** empty boxes torn open, crushed cans, bottles on their side, dust where something used to stand.
- **A shelf with nothing in it says nothing.** No line, no key. So nobody walks from shelf to shelf for nothing.
- Closed things stay a surprise: cupboards, drawers, fridges. You open them, and what is in there shows the same way.
- One key takes one thing, holding it takes everything on that shelf.
- In the settings: off, soft (as it comes), strong. On Hard the outline shows only from very near.
- How much there is to find does not change. Old saves load, and what was searched stays searched.
- Two players: what one takes is gone for both, as today.

## 2. Drop anything, anywhere

- In the pack: pick a thing, one key drops it. Hold it to say how many. From the hand as well, without opening the pack.
- It lies in front of your feet as the thing itself, and you or a friend can pick it up again. It is still there tomorrow, and after loading.
- Many things at one spot turn into one bag, so the ground does not fill up and the game stays fast. The bag that lies where you died is drawn already.
- **When your pack is full** and you want something, it says so and offers the swap: "Full. Drop the boots for this?"
- Your companion does not carry back what you threw away, and does not trip over it. They can drop things too, when you tell them to empty their pack, and they always keep room for what they need themselves.
- The last weapon and the last food can be dropped as well. It is your game.

## 3. Clothes you can wear

- **Five places on your body:** head, top, hands, legs, feet. Put on, take off, swap, in the pack. What you wear weighs nothing extra and takes no room.
- **Each one does one thing you notice,** and no numbers to compare. First guesses, for Chris to change:

| | What it does |
|---|---|
| Boots | Long walks tire you less, and broken glass does nothing to you |
| Work gloves | Nettles, brambles and pulling boards do not hurt |
| Rain jacket | You stay dry, once the rain is switched on |
| Jeans | One scratch in three does not get through |
| Work shirt | A little warmer at night. Two on top of each other do not count twice |
| Ball cap | Less blinding when the sun is low |

- They wear out slowly, and torn ones still make cloth for bandages.
- Your hands show what you wear: gloves, sleeves. Your friend sees it on you.
- **First step:** wear them, feel what they do, gloves and sleeves on your own hands. **Second step:** the whole body looks like it, for your friend, your companion and the menu. That needs work on the bodies.
- Warm and cold come with the seasons in the fall ([SEASONS.md](SEASONS.md)), and by then the clothes are there.
- Until this is in: fewer clothes in the loot, so nobody collects what is good for nothing.

## 4. and 5. Ten slots you fill yourself, and a pack page you work in

**The decision (Chris and the player, 12:29 PM):** first they thought of fixed places (pistol, big gun, food and drink), then settled on the open way: **ten slots, 1 to 0, and anything goes on any of them.** How Dune does it is the example for how it feels, nothing is copied.

- **Which number for what (Chris and the player, 12:30 PM):** "One through three can be weapons." After that everybody does it their own way: "I always put bandages in easy reach so I can attack and then heal and attack, and food and water I put at 9 and 10. That way I know it's there and I know how much I have, but you don't have to hit it all the time."

**Chris, 12:33 PM:** "I think everything should be where you want it. So any player." So the table is only how it comes. All ten can be changed, 1 to 3 as well.

| Slot | What it comes with | What may go there |
|---|---|---|
| 1 | Pistol, or a rifle | Anything |
| 2 | Shotgun, or another big gun | Anything |
| 3 | Knife, axe, hatchet | Anything |
| 4 | **Bandages,** in easy reach | Anything |
| 5 | First aid kit or painkillers | Anything |
| 6, 7, 8 | Free: hammer, fishing rod, whatever you carry | Anything |
| 9 | Food | Anything |
| 0 | Water | Anything |

- **Ten slots at the bottom,** 1 to 9 and 0. What you do not use steps back, so ten do not cover the view.
- **Anything on any slot:** a gun, a knife, the hammer, carrots, water, bandages, seeds, the fishing rod, a storage box to put down. Its number shows how many you have.
- **One press uses it the way it is meant:** a weapon or tool goes in the hand, food is eaten, a bandage goes on, a thing to place shows where it would stand.
- **A slot remembers.** When the carrots are gone, the slot stays theirs, only faded, and the next carrots go there by themselves.
- **It starts filled** as in the table, so nobody has to sort anything. What you find first goes on the next free one. Old saves get the same start. Whoever is used to food on 4 sees it once: "Food is on 9 now, bandages on 4".
- **The pack page has the person in the middle** and the things around them:
  - Drag a thing on the body to wear it, back into the pack to take it off, out of the window to drop it.
  - Drag it on a slot in the bar below. Or point at it and press the number: that is the quick way.
  - Without dragging too, for the controller and the tablet: choose the thing, then choose the place.
  - The person wears what you wear.
- **Keys:** 6 to 0 have to be free. The wheel goes through the slots that have something in the hand.
- The slots say what is in your hand. What the game does by itself today (the best knife for skinning, the right tool for a job) stays, so nobody has to switch for that.
- With two players each has their own, and nothing has to be sent for it.

## 7. Climbing through a window

- **In your own view:** both hands reach for the sill, you pull yourself up, the view dips under the frame, one knee comes over, and you drop down inside. About one second, a little longer when your pack is heavy.
- What was in your hands is put away and comes back. You cannot shoot while you climb, and a hit throws you back out.
- Glass that is still in the frame: you knock it out with the elbow first, or you cut your hands. Gloves help once they can be worn.
- **From outside,** for your friend and the companion: hands on the sill, leg over, down. Never through the wall next to it, and never through glass that is still whole.
- **The dead do it badly:** they hang over the sill, fall in head first and get up. That second is your chance.
- No new sound for it until Chris has picked one.

## 6. He listens until you are done

- **While his menu is open he stands still and looks at you.** He walks up to you if he was on his way, then stops.
- **What you press is an order for later.** It is marked in the menu, you can change your mind as often as you like, and add more to it (stay behind me, protect, go look for food).
- **When you close the menu, he goes.** Then he says one short line about what he is off to do. "Go get" does not close the menu by itself any more.
- What takes no walking happens at once: hand something over, patch him up, change his weapon.
- **Danger comes first:** when one of the dead goes for him or for you, he fights, with the menu open or not, and comes back to the talk. The game goes on behind the menu, as today.
- The wheel (hold the key) stays the quick way: you let go, he goes.
- When you walk away from him, the menu closes, and that counts as done.
- In the code: `talkTo`, `shutMenu` and `mateDo` in `main.ts`, and the walking in `friend/friend.ts`.

## 8. A backpack is a thing of its own

**The run it is for:** fill one in the first house, throw it in the truck, take the next one, go on. At home you carry them in and unpack.

- **Sizes, by what they are.** First guesses, for Chris to change. Today everybody has 16 places.

| | Places | Where you find it |
|---|---|---|
| School bag | 10 | Kids' rooms, the school |
| Day pack | 16, the one you start with | Houses, cars |
| Hiking pack | 24 | Sporting goods store, on hikers |
| Army pack | 32, and heavy when it is empty | Military places, rare |

- **It keeps what is in it.** Put it down, and all of it lies there as one thing. Take it, and all of it comes along.
- **One on your back, one in your hands.** With a second one in your hands you cannot shoot and not run far. So it is a choice, and it is why you park close.
- **Toss it in the truck bed** with one key, whole. It takes one of the six places at the side, and its weight counts. Take it out the same way. Your friend and your companion can load, too.
- **Swap in one go:** put on the one that lies there, and yours lies there instead, both with everything in them.
- **Drop it in a fight:** without it you run faster and longer. Then you have to come back for it.
- The bag you leave when you die is this same thing now, so you can pick it up whole.
- Your body shows which one you wear, for your friend.
- Needs first: dropping things (number 2) and the pack page (number 5).

## 9. You know that something still drives

- The third dead car makes your companion say it: "We need one that somebody looked after. The auto shop, maybe." Once, and from then on it is a task in the corner.
- Until the truck is on the lift, the hint points to the road south out of town.
- A car that will never run looks like it from outside: flat on its rims, hood open, battery gone. The one that runs stands on its wheels. This afternoon's work on the cars does the first half of that.
