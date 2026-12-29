# Truck parts

*The plan for parts you bolt on to the El Cajon, and the prompts for making them. Chris's idea, Dec 28, 2026. Task 8.5 in [PHASE_TRACKER.md](PHASE_TRACKER.md). The front, hood and roof slots work in the game, with shapes made in code standing in for the Meshy ones. The rest is not built.*

## How it works in the game

- Every part is an item. You find it or make it, carry it to a vehicle, open the vehicle menu and put it in its slot. You can take it off again.
- The slots are the same for every vehicle, so one bumper item can fit them all. Each vehicle only says where its slots are and how wide it is.
- Parts weigh something, so a loaded-up truck is slower.
- The tailgate bench turns the back of the truck into a place to craft. It needs tools to make.

| Slot | Parts | What it does (to be decided with Chris) |
|---|---|---|
| Front | Ram bumper with grille guard, winch bumper | Hitting the dead slows you less and hurts the truck less. The winch pulls you out when stuck. |
| Hood | Hunting rack | Carries one deer or boar without using the bed |
| Roof | Roof rack, light bar | More room for packs; light at night |
| Cab back | Headache rack with gun holders | Two long guns within reach |
| Bed | Bed rack with a hoist | Hang and butcher an animal at the truck |
| Tailgate | Fold-down workbench | Crafting |
| Windows | Steel mesh guards | The dead cannot bite you through the window |
| Sides | Side steps, fuel can holders | Climb in the bed faster; carry fuel, once there is fuel |
| Rear | Spare wheel carrier, hitch | The trailer hooks on here (8.4, a later DLC) |

## In the game now

| Part | Slot | Weighs | What it does |
|---|---|---|---|
| Bull bar | Front | 45 lb | Hitting the dead slows you half as much |
| Ram bumper | Front | 120 lb | Hitting them hardly slows you, and crashes hurt you less |
| Hood rack | Hood | 30 lb | Carries one whole deer, boar or rabbit |
| Roof rack | Roof | 50 lb | Holds six kinds of things, other parts too |

Parts, and what is on the racks, slow the truck, but do not count against the 350 lb the bed carries. Chris can change any of these numbers.

## Already ours, from Project Baja

`ACC_BullBar`, `ACC_LightBar`, `ACC_RoofRack`, `ACC_SpareCarrier`, `KIT_LIGHT_BumperPods`, `KIT_LIGHT_RearBar`, `KIT_ROOF_JerryCans`, `KIT_ROOF_RoundLights` and `STAGE2_PART_002_FrontTubeBumper`. They are simple and light, and sized for a small car. They were too small and thin to stretch to the El Cajon, so the bull bar and roof rack were made again at its size, starting from their shapes. Keep the light bar and the spare carrier; no need to order those.

## Make these six first

In this order. Sizes are in metres, for the El Cajon.

| # | File name | Wide x tall x deep |
|---|---|---|
| 1 | `ud_part_front_ram.glb` | 1.95 x 0.85 x 0.45 |
| 2 | `ud_part_tailgate_bench.glb` | 1.45 x 0.95 x 0.65 |
| 3 | `ud_part_hood_rack.glb` | 1.30 x 0.30 x 1.10 |
| 4 | `ud_part_roof_rack.glb` | 1.25 x 0.25 x 1.10 |
| 5 | `ud_part_bed_hoist.glb` | 1.50 x 1.40 x 1.50 |
| 6 | `ud_part_window_guard.glb` | 0.85 x 0.45 x 0.05 |

## Step 1: paste this into ChatGPT

> Make reference pictures that I will turn into 3D models with Meshy. They are bolt-on truck parts for Uninvited Dead, a realistic zombie survival game set in 2037 in the mountains of Washington State. Survivors made these parts from salvage after 18 years with no factories.
>
> Rules for every picture:
> - One part alone, floating on a plain light gray background. No vehicle, no ground, no shadow, no people, no text, no logos, no brand names, no measurements.
> - Seen from the front and slightly to one side and above, so its shape and depth are clear. The whole part is in the picture with space around it.
> - Even, soft light. No dramatic lighting.
> - Built from real things: welded steel tube, angle iron, plate, bolts, old lumber. Visible weld beads and bolt heads. Thick solid shapes. Avoid thin wires and fine mesh, which do not turn into 3D well.
> - Worn flat black and bare gray steel, light orange rust at the welds and edges, chipped paint, a little dried mud. Not shiny. No blood, no skulls, no spikes, no neon, not cartoon.
> - The left and right sides match.
> - It must look like it bolts on: show the mounting plates or brackets.
>
> Make them one at a time, one picture each, and wait for my yes before the next one:
> 1. **Ram bumper with grille guard.** A heavy steel plate bumper as wide as a truck, with a welded tube guard standing up in front of the grille, two tow hooks, and a small winch in the middle. About 1.95 m wide, 0.85 m tall, 0.45 m deep.
> 2. **Tailgate workbench.** A thick, scarred wood plank top on a folding angle iron frame that bolts over a truck's tailgate, a small vise on one end, and a low steel back panel with a hammer, a wrench and a handsaw hanging on it. About 1.45 m wide, 0.95 m tall, 0.65 m deep.
> 3. **Hunting hood rack.** A low, flat rack of steel tube that bolts on top of a truck's hood to carry a deer, with four short feet and two worn canvas straps lying flat across it. Empty, no animal. About 1.30 m wide, 0.30 m tall, 1.10 m deep.
> 4. **Roof rack.** A shallow steel tube basket for a truck's cab roof, with a plank floor and four clamp feet. Empty. About 1.25 m wide, 0.25 m tall, 1.10 m deep.
> 5. **Bed rack with a game hoist.** Two steel tube hoops joined along the top, standing in a truck's bed, with a short swinging arm, a pulley, thick rope and one plain steel hook. About 1.50 m wide, 1.40 m tall, 1.50 m deep.
> 6. **Window guard.** A flat steel frame with thick welded flat bars in a wide grid, for a truck's side window, with four bolt tabs. About 0.85 m wide, 0.45 m tall, 0.05 m deep.

## Step 2: in Meshy

1. **Image to 3D**, with the approved picture. One part each time.
2. Symmetry **on** for all but the workbench and the hoist. No pose, no rig, no animation.
3. Quad or triangle is fine. Aim for **8,000 triangles**, never over 15,000.
4. Texture: **2K, with PBR maps**.
5. Download as **GLB**, with the file name from the list, and drop it in `assets-inbox/`.

Check the first one in the game before making the other five. That way a wrong size or look costs one part's credits and not six.
