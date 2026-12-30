# Menu look brief for ChatGPT

Chris wants every menu redrawn: "visually it's ok, needs a complete overhaul" (Dec 29, 2026). ChatGPT draws the pictures, Chris picks, Claude builds the picked ones in the game. Pictures are a guide, not game files.

**How to use this:** give ChatGPT this file and a screenshot of the screen you are on. Paste prompt 0, then one prompt at a time. Approved pictures go in `docs/art-reference/menus/`.

**Since then (Chris, Dec 30, 2026):** the start and pause menus are "looking a little boxy". Rounder corners, more modern, with the feel of Red Dead, Grand Theft Auto, Dune and Conan, and nothing copied from them. The first step happens in code, without new pictures (tracker, "Today", step 6). Give ChatGPT this line too.

## The idea

Each menu is a real thing you could find in a house in a small Washington town, used for years. You are holding it, or standing over it.

| Screen | The real thing | What must be on it |
|---|---|---|
| Building | Lumberyard catalogue | Page tabs, a picture of each piece, wood or metal choice, cost against what you have, locked pieces |
| Crafting | A workbench seen from above, with a handwritten notebook | What you can make, the real parts laid out, missing parts as chalk outlines, a Make button |
| Cooking | A campfire or stove close up, with a recipe card | Food browning in the pan, what goes in, how done it is, what it does for you, take it off |
| Recipe book | A stained church-supper style cookbook, invented name | Recipes found and not found, parts, what each one does |
| Storage box | The open chest from above | Things lying inside, your pack beside it, a label written by hand |
| Pack | An open canvas pack on a blanket | Up to 30 kinds of things with counts, what is in your hands, what you wear |
| Fishing | An open tackle box | Rod, line, hooks, bait, what bites here and when |
| Hunting | A field notebook with tracks drawn in pencil | Animals, tracks, best time, where to aim, what each gives you |
| Map | A folded paper map | Already works. Only the frame and the pins need a look |
| Settings, controls | A plain dark page | Easy to read comes first |

## Rules for every picture

- 16:9, 1920 x 1080. Text can be read from a couch
- One big thing to look at, a list beside it, one clear button
- Works with a mouse, a keyboard and a controller, so the chosen item is easy to see
- The game shows around the edges, darker
- Worn paper, canvas, pine, chalk, pencil, enamel paint. Low warm light
- Never: neon, glass panels, glowing lines, hexagons, sci-fi, cartoon, blood splatter as decoration
- No real brands, logos, places, or phone numbers. No people
- Colors: fog blue #3A4653, barn red #7A2E2A, faded cream #E5DDD0, galvanized gray #8E9290, lamp amber #E2A04A, mud #4A3A2B
- The logo, the hero names and the button words stay as they are

## Prompts

**0. Paste first**

> You are the interface artist for Uninvited Dead, a first-person zombie survival and base building game set around a small mountain town in Washington State. It is serious and grounded. Every menu is a real, worn object from a house in that town: paper, canvas, pine boards, chalk, pencil, enamel paint, low warm light. Never neon, glass panels, sci-fi, cartoon or blood splatter. No real brands, logos, addresses or people. Colors: fog blue #3A4653, barn red #7A2E2A, faded cream #E5DDD0, galvanized gray #8E9290, lamp amber #E2A04A, mud #4A3A2B. Every picture is a 1920 x 1080 game screenshot with short readable text, one clear button, and one item clearly chosen. I will ask for one screen at a time. Give me two different layouts each time and tell me in two lines how they differ.

**1. Crafting**

> The crafting screen. We look straight down at a scarred pine workbench under a lamp. On the left, a handwritten notebook lists what I can make: Campfire, Bedroll, Cans on a string, Storage box, Planks, Bandages, Fishing rod. Fishing rod is chosen. In the middle, its real parts lie on the bench: 2 branches, plant fiber, and a chalk outline where the missing nail should be. Each part has a small paper tag with a count such as "5 of 4". Bottom right, one painted wooden button: MAKE.

**2. Building**

> The build menu. An old lumberyard catalogue lies open over the dimmed game. Paper tabs down the side: Floors, Walls, Doors and windows, Roof, Stairs, Defense. The page shows printed pictures of eight pieces with names and prices in planks and nails. One is chosen, circled in red pencil, and shown large on the facing page with its cost against what I have. Two pieces are still locked, shown as faded prints with a pencil note saying how to learn them.

**3. Cooking**

> The cooking screen. The camera is low and close at a campfire at dusk. A cast iron pan sits on a grate, with venison and potatoes browning in it, steam and small sparks. A stained recipe card leans against a stone on the right: the name, the parts with ticks, and one line saying what the meal does for me. A simple hand-drawn strip under the pan runs from Raw to Done to Burnt with a mark near Done. One button: TAKE IT OFF.

**4. Recipe book**

> The recipe book. A stained spiral-bound community cookbook lies open on a kitchen table. The left page lists recipes, some written in, some only blank lines still to be found. The right page shows Venison stew: a small drawing, its parts, what can stand in for each, and what it does for me.

**5. Storage box**

> The storage screen. We look down into an open wooden chest. Things lie inside in rough rows: cans, nails in a jar, folded cloth, planks. A strip of tape on the lid has a label written by hand: FOOD AND NAILS. Beside it is my open canvas pack. One item is chosen, with a small paper tag: name, count, and TAKE.

**6. Pack**

> The pack screen. An open canvas pack on a wool blanket, seen from above. Things are laid out in a loose grid of 30 places with counts. On the left, what I hold: pistol, shotgun, knife, two empty places. The chosen item has a paper tag with what it is and two buttons: USE and DROP.

**7. Fishing**

> The fishing screen. An open metal tackle box on a river bank. The trays hold hooks, line, a red float and bait. A rod lies across it. A small pencil card on the lid says what bites here and when. Anything I lack is an empty tray with a chalk note. One button: CAST.

**8. Hunting**

> The hunting screen. A field notebook lies open on a tailgate. The left page has pencil drawings of tracks: deer, rabbit, boar, bear. The right page is about deer: a side view with where to aim, the best time of day, how they notice me, and what I get: meat, hide, bone.

**9. The screen while playing**

> The view while playing, first person, a foggy road by a river. Keep it nearly empty. Bottom left: health, energy, food and water as small worn painted marks. Bottom middle: five places for what I carry. Bottom right: rounds and a small round map. Top: a thin compass with the day and time. It must read well over both bright sky and dark woods.
