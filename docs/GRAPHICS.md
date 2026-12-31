# Graphics

*Goes with [STYLE.md](STYLE.md) (how it should look) and [BUILD_NOTES.md](BUILD_NOTES.md) (speed limits). The map of all parts is in [MASTER.md](../MASTER.md).*

**Checked Dec 28, 2026 against this repo at commit `653874a`,** by reading the code and running the build and tests (241 pass). The game loaded in a test browser with no graphics chip, but the 3D picture came out blank there. So nobody has judged the look or the speed for this file. Chris's own computers do that.

Chris asked for two things on Dec 28, 2026:

1. The game tunes its graphics to each person's computer and browser when they open it
2. A list of 17 big-studio open world graphics techniques goes into the game

## The short version

| Job | Today | To do |
|---|---|---|
| **G.1 Tune itself** | Built Dec 28, 2026, in `game/src/tune/`. The rest of this page says how things were before. | Chris tries it on both computers |
| **G.2 Light at night** | Campfires light the ground and you have a flashlight and headlights, since Dec 29, 2026. | Two of three shared lamps are in |
| **G.3 The list of 17** | 9 are running, and 1 more is here but has nothing to do on this map | Add 3, on High only. Skip 4. |

Do them in that order, one at a time. **G.2 is the one people will notice.**

---

## G.1 The game tunes itself

### What happens now

- `game/src/main.ts` starts everyone on `'low'` unless they change it in Settings
- `pacing()` is called with `measure: false`, so nothing is ever measured
- **Already working:** the picture gets a little softer in heavy moments and sharp again after (`land/world/resolution.ts`). Keep that.
- **Already written, not used:** `startQuality` and `AutoPick` in `land/render/quality.ts`

### What should happen

1. **Auto is the first choice in Settings,** and the choice for anyone who never picked one. If a player picked Low, Medium or High, never change it.
2. **First visit: guess from the graphics chip.** Before the land loads, read the chip's name and start on the setting in the table.
3. **Then measure for real.** After about 10 seconds of walking around outdoors, measure 30 seconds. Skip the menus, sleeping, the vehicle menu, and any time the tab is hidden.
4. **Move one step at most,** and only for next time. Never reload while somebody is playing.
5. **Say it in one quiet line** on the pause menu: "Your computer can handle Medium. It starts next time."
6. **Remember it on that computer.** Measure again if the chip or the browser changes.

### The first guess

| What the browser says | Start on |
|---|---|
| Gaming card: RTX, GTX, Radeon RX, Arc A or B series | High |
| The same names in a laptop ("Laptop GPU", Max-Q, or an M or S after the number) | Medium, since Dec 30, 2026. On a Radeon RX 6550M, High ran at 62 fps in town and 33 in the woods, Medium at 88 and 62. A faster one goes up to High by itself |
| Apple M chip, Pro, Max or Ultra | High |
| Plain Apple M chip, or Safari's "Apple GPU" | Medium |
| **Built-in chip: Radeon Graphics, Vega, Iris, UHD, plain Arc Graphics** | **Low. This is Chris's laptop.** |
| It will not say | Low |
| 4 processor threads or fewer, or 4 GB of memory or less | One step lower |

Start from Least Concern's `game/src/core/hardware.ts` and its tests. **Change one thing:** it puts built-in Radeon chips on Medium. Here that is too slow. The tracker says so (task M.1).

### When to move a step

Read these at full sharpness, using the working time of each frame the way `pacing.ts` already does, so a 60 Hz screen does not hide a fast computer.

| Average while walking | Next time |
|---|---|
| Under 45 fps | One step down |
| 45 to 100 fps | Stay |
| Over 100 fps | One step up |

These numbers are a starting guess. Chris's two computers decide.

If it steps up and then has to step back down, stay down. Otherwise it flips back and forth forever.

**The trap:** `autoQuality` picks High for anything over 55 fps, no matter which setting it was measured on. Chris's laptop has read 89 fps **on Low**. As written, it would jump to High and crawl. `startQuality` has a trap too: it starts every new computer on High. Use the two tables above instead.

### Browsers

**Changed Dec 30, 2026** (Chris: "not everyone's browser is the same, so we need to make it playable for all"). The game draws with WebGPU where the browser has it, and with WebGL 2, the older way that nearly every browser on a computer has, everywhere else. It is the same game and the same picture, a little slower.

| Browser | Draws with |
|---|---|
| Chrome and Edge from 113, Safari from 26, Firefox from 141 on Windows and 147 on a Mac with an Apple chip | WebGPU |
| Older ones, Firefox on Linux and on Macs with an Intel chip, and computers whose graphics driver has WebGPU switched off | WebGL 2 |
| Browsers from before about 2022 | Nothing. They get told to update |
| No graphics chip in use (graphics acceleration off) | Nothing. They get told to turn it on |

- **Compatibility mode** in Settings (or `?gl` in the address) takes the older way on purpose, for a computer that shows a broken picture. A computer whose chip gives up on Low takes it by itself the next time.
- **What to watch when adding things:** WebGL 2 hands pictures back with the bottom row first. Anything that copies or reads a picture the game drew asks `bottomUp(renderer)`. Compute shaders and storage buffers do not exist there, so the game does not use them.
- **Tried by Claude** in a Chrome without WebGPU, on Low and High: title, start, river, town, night, flashlight. Not tried yet: a real Firefox on Linux, a real older Mac.
- **Phones and tablets:** say "Uninvited Dead needs a computer with a mouse and keyboard" **before** the download starts. A first visit downloads about 27 MB, and the game has no touch controls.
- **Laptops with two graphics chips:** ask for the strong one with `powerPreference: 'high-performance'`. **Chrome on Windows ignores this.** So if the chip is a built-in one, Settings can show a tip: "Have a gaming laptop? In Windows Settings, search for Graphics settings, add your browser and choose High performance."

### Loading

**Changed Dec 30, 2026.** What a visit waits for, and what keeps it short. When you add something big, keep to these:

- **A shader is written once** (`land/render/same.ts`). Two things that look different but need the same shader share it. Three.js on its own wrote 379 for one visit, and only 155 of them were different. After an upgrade of Three.js, check the notes at the top of that file.
- **Nothing waits for the graphics chip that can go on meanwhile.** The far trees' pictures are made while the town goes up. Tell the land about new things with `land.soon(object)`, and their shaders start at once.
- **Ask the cheap question first.** "Is it anywhere near?" (`boxOf`, `atLeast` in `land/valley/geom.ts`) comes before "how far is it exactly?". Planting the woods went from 13 to 3 seconds with it, with every plant in the same place.
- **A page shows once before anybody needs it** (`hud/glimpse.ts`). The first time the phone or the build menu opened, the browser stopped for 587 and 287 ms to work out how to paint it. Now both are shown once while the game loads, too faint to see, and take 27 and 42 ms. The pack, crafting and the map gained from it too: no first press of a key stopped the finished build for longer than about 65 ms. On the live site the phone took 95 ms on a first visit and less than 60 on the next. A new page with pictures and soft shadows goes into that list in `main.ts`.
- **What nobody sees yet comes later.** The big map is built after the title is up, a few milliseconds at a time (`land/util/breather.ts`).
- **Both towns' land stays in the browser.** It used to keep one, so every drive between them made the land again.

### The first seconds of a game

**Changed Dec 30, 2026.** After you picked a hero the picture stopped several times, up to 0.7 s. Measured on the finished build, picking Wes and pressing nothing: the longest stop went from 395 to 156 ms on a first visit, and from 375 to 127 ms on a later one. What it was, and the rules that came out of it:

- **The browser takes about 350 ms to open the sound.** There is one sound device for the whole game now, opened while the game loads (`land/audio/device.ts`). Anything that makes a sound asks `speakers()` for it and never opens its own. The first click only wakes it up.
- **The dead work out the ways to you a little each frame.** The first search of the land around you took 30 to 60 ms several times in a row. `route.update` now takes a limit on how many new spots it looks at in one frame, and starts during the title.
- **What is left over from loading is finished before you go in.** If it is not, the button says "Almost ready..." for up to 3 seconds. The big map is made while loading too.

### Fewer things to draw

**Added Dec 30, 2026.** Every separate thing costs the page 0.03 to 0.04 ms each time it is drawn, and it is drawn again for every layer of shadow. Small things add up long before triangles do.

- **Many of one kind go in one mesh**, also when they move now and then. All doors are one mesh with one more for their glass (`world/leaves.ts`): each door has its own stretch of it, and only a door that moves is written again. That took 145 drawings out of every frame in town.
- Nothing to show means nothing to draw: hide a mesh with no triangles or no copies in it.
- **What stands still throws one shadow together** (`land/world/shade.ts`). Such a mesh holds only the shapes of many things and lies on layers that the sun's shadow sees and the camera does not. The walls of a town are drawn in squares but throw one shadow, and the four wheels of a truck are four plain discs in it. Whatever takes a piece out of the walls has to take it out of the shadow too (`gone` in `world/town.ts`).
- **What is small and far throws none:** a truck beyond 85 m, a generator beyond 45 m. The far rings of the land throw one only in the layers of shadow that can see them.
- **What did not change is not worked out again** (`land/render/refresh.ts`). Three.js goes over every number of every thing in each of its five drawings a frame. Now a thing that stands still, and whose look did not change, is just drawn. **After changing a picture, a list of numbers or a material in place, set its `needsUpdate = true`,** or the graphics chip never hears of it. Checked with pairs of pictures at 14 places, equal to the last dot.
- Main Street at noon on Medium went from about 450 drawings a frame to about 270, and those for shadows from about 270 to 109.

- **A material can use 16 pictures and no more**, on every browser. On High the sun's shadows, the sky and the lamps indoors already take 6 of them, so the ground has 10. One more and the whole ground is black. Pictures of the same size go into one stack, which counts as one (`DataArrayTexture`; the ground does it in `land/world/textures.ts` and `road.ts`).

### Done when

- [ ] The gaming PC starts on High and the laptop starts on Low, without Chris touching anything
- [ ] Picking a setting by hand always wins, and stays after a reload
- [ ] The guess and the step rules are pure functions with tests: one test for each row in both tables, and one for "never flips back and forth"
- [ ] F9's report says the setting, whether Auto picked it, and the chip's name

---

## G.2 Light at night

**The picture we are after:** blue-black woods, your headlights swinging across the road, and something standing in them.

At night there is only the moon. The dead come out at night, so this is where the game is won or lost.

### Three lamps for the whole game

Every lamp makes every surface slower to draw, so nobody gets their own. Three lamps are made while the game loads, and they move to where they are needed.

| Lamp | What it is | Used for |
|---|---|---|
| 1. **Yours** | A spotlight | Your flashlight on foot. The headlights in a truck. Never both. |
| 2. **Fire** | A bare bulb, warm, flickering | The nearest lit campfire |
| 3. **Home** | A spotlight with shadows | Later: the floodlight over the door (task 4.3). Do not build it yet. |

Everything else that should look lit gets a bright bulb and a painted glow on the ground. No lamp.

**The lamps you put up at home (Dec 30, 2026) are not real ones either.** The eight nearest are a short list the shader of everything built, worn or carried goes through (`lamplight` in `land/world/indoors.ts`). They cost nothing while none is lit, and nothing is built again when one goes on. They throw no shadow, and land, grass and trees do not see them: the nearest street lamp borrows lamp 2 for that. What shines in the glass is one drawing for all of them (`build/lampView.ts`).

### In this order

- [x] **Flashlight.** Built Dec 28, 2026. You do not see it in your hands yet. One key turns it on and off. It needs no shadows: you are holding it, so you would hardly see them.
- [x] **Headlights.** Built Dec 29, 2026. On the El Cajon, both beams are one wide lamp in the middle. Other trucks far off only show bright bulbs.
- [ ] **Campfires light the ground** and the faces around them. Built, waiting for Chris
- [ ] **A faint cone in the air** in front of the flashlight and headlights, in fog and mist. Zombie Siege does this for street lanterns, in `lightShaft` in `src/render/world.ts`. That is written the old way, so rewrite it in TSL.
- [x] **A muzzle flash that lights things up** for a blink, using lamp 1. Built Dec 29, 2026.

### Rules for lamps

- **Never hide a lamp, add one, or switch its shadow on or off during play.** That rebuilds every material in the game and freezes it. `land/world/sky.ts` already found this out: 2 to 4 seconds, measured.
- Off means brightness 0
- Make all of them before the shaders are built in the loading step
- On Low, press F9 before and after each one. If a lamp costs more than 5 fps on the laptop, bring it back to Chris.

**For Chris to decide later:** should the dead see your light? It would make turning it off a real choice.

### Done when

- [ ] Chris drives into town at 22:00 and it feels right
- [ ] The laptop stays at 60 fps walking at night, on Low

---

## G.3 The list of 17

### Already in the game

| Technique | Where |
|---|---|
| Realistic materials (PBR) | Everywhere |
| Movie-style brightness (tone mapping) | `land/render/renderer.ts`. It uses **Neutral**, not ACES. Keep Neutral. All the light is tuned for it. |
| Color grade | `land/render/grade.ts`. It changes with the time of day. |
| Bloom | `land/render/post.ts`. Medium and High. |
| Real sky from the sun's height (Rayleigh and Mie) | `land/world/sky.ts` |
| The sky lights the world (IBL) | `land/world/sky.ts` |
| Sharp shadows near, soft ones far (CSM) | `land/world/sky.ts`. 2 steps on Low, 3 on Medium, 4 on High. `tighten()` sets each step's bias from the size of its own shadow pixel. One number for all of them made shadows start 0.9 m behind what casts them: a strip of light under every ceiling and eave (found Dec 30, 2026). |
| Fog that thins with height and glows toward the sun | `land/world/sky.ts` |
| Less detail far away, one draw for many copies, skip what is off screen | `land/plants/`, `land/world/tiles.ts` |

**Here, but doing nothing:** the true mirror on still water, `land/world/lake.ts`. This map has rivers and no lake. It comes back if Baker Lake does.

### Add, on High only

One at a time, each with its own switch. All three parts exist in our exact Three.js version.

| Order | Technique | Part | For | Watch out |
|---|---|---|---|---|
| 1 | Soft dark corners (GTAO) | `GTAONode.js` | Under cars, inside rooms, where walls meet the ground | Start at half resolution |
| 2 | Real light beams | Example `webgpu_volume_lighting` | Headlights in fog. After G.2. | `GodraysNode.js` does **not** work with a spotlight |
| 3 | Live reflections (SSR) | `SSRNode.js` | Wet roads | Wait for rain, which Chris parked. Nothing is wet yet. |

### Skip

| Technique | Why |
|---|---|
| Deferred rendering | It pays off with dozens of lamps. We have three. It would mean rebuilding the renderer that already works. |
| Live bounce light (SSGI) | The heaviest thing on the list. The sky light does this job. |
| Motion blur | It costs every pixel, and it hides the dead when you turn your head |
| Color fringing (chromatic aberration) | It copies a flaw in cheap lenses, and blurs the edges of the screen, where the next one comes from |

**Do not use the list's "starter prompt".** It asks for a new renderer from scratch.

---

## Hair

Chris asked on Dec 28, 2026 what of a hair list works in a browser. An idea, not scheduled. Claude's answer, not tested in the game yet:

| Idea | In a browser? | For us |
|---|---|---|
| Hair cards, scalp cap, flyaways, clumps | Yes, the usual way | Only the two heroes, seen close. Needs new art: their hair is part of one solid model today. |
| Cut-out picture for the strands | Yes | Hard cut-out edges, not see-through ones, which are slow and sort badly |
| Dark roots, light tips, small color changes, darker near the scalp | Yes, nearly free | Painted into the picture. Do this first. |
| Shine band along the strands | Yes, cheap | Needs to know which part of the picture is hair |
| Light through thin edges | A cheap fake | A soft glow at the edge when the sun is behind |
| Dithered edges smoothed over time | Yes, if the game smooths edges over time | Only if that is on for other reasons |
| Every strand its own curve | Demos do it | No. Far too heavy next to a horde. |

Order: paint and shine on the hair they have, then cards for the heroes. The dead keep plain hair: there are too many of them.

---

## A warning about crowds

`zombie/horde.ts` gives every one of the dead its own animated model, about 7,000 triangles each, up to 12 at once. That is the slow way BUILD_NOTES.md warns about. Twelve may be fine. **A horde of 24 to 40 probably is not.**

Do task 0.3, the crowd test, before the heavy effects in G.3. There is no point making the picture prettier if the horde does not fit.

---

## Prompt for Claude in VS Code

```
Read docs/RULES.md and docs/GRAPHICS.md.

First, add a Phase G to docs/PHASE_TRACKER.md with G.1, G.2 and G.3,
and add GRAPHICS.md to the table in MASTER.md.

Then do G.1 only: the game tunes its graphics to each computer.
If the code disagrees with GRAPHICS.md, the code wins. Tell me.
Do not build a new renderer and do not start G.2.

Tell me your plan in five lines or fewer and wait for my yes.
```
