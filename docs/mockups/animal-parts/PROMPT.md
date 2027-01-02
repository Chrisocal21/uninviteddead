# Animal parts: mock-ups for ChatGPT, then Meshy

Chris, Jan 1, 2027: start small, with rabbit and deer. Five models, about 30 credits each with texture. Steak, meat, hide and bones are in the game already.

Each mock-up shows the same item twice: the main view on the left, a second view on the right. The antler has the points of our own deer, the pelt has the colors of our own rabbit.

**How it goes:** the deer leg first, alone, to see if the style fits. Then the other four. Chris approves every picture before it goes to Meshy. Attach one mock-up and paste this. For the next ones, in the same ChatGPT chat, just attach the next mock-up and write "next one, same rules".

```
I am attaching a rough mock-up of one item for my video game. It shows the same item twice: the main view on the left, a second view on the right. Turn it into clean, realistic pictures that I can use to make a 3D model in Meshy.

Make two separate pictures, one item in each. First only the left view. Wait for my OK, then make the right view of the very same item, with the same shape, colors and marks.

Take from the mock-up only the size, the pose and the angle. Its shape is rough and its bones are cartoon bones: do not copy them. Use the real anatomy, the way a hunter would cut it. Bones show only where they were cut, as flush pale rings with marrow, never as round knobs.

Find my item here:
1. Deer hind leg, skinned, about 75 cm long. Dark red venison, long muscles, thin silver skin and thin cream fat in streaks along the muscle. Broad, flat cut haunch at the top, slight bend at the knee, long slim shin with the tendon standing off a little. A flush bone ring in both cuts. No hoof, no fur.
2. Rack of deer ribs, about 40 cm wide. Eight ribs in one curved slab. Smooth dark red meat on the outside, the rib bones showing on the inside as flat, slightly curved real ribs under a thin skin, not round sticks. At the bottom the ribs are sawn off level with the meat, flat oval cuts. A thicker strip of meat along the top edge, with the sawn stubs of the spine on the inside.
3. One deer antler, about 35 cm high, four points. Brown and rough near the base, smooth and pale at the tips, a bumpy ring at the base, pale bone under it. Only one antler.
4. Whole rabbit, skinned and cleaned, about 45 cm long, stretched out. Like in a butcher's shop: pale pink meat, thin silver skin, no head, no feet, no fur. The legs end in small clean cuts with a tiny flush bone, no knobs.
5. Rabbit pelt, dried flat, about 40 cm long. Short dense fur on one side, gray-brown with a warm brown back and grayer edges. Pale tan leather on the other side. Four short leg flaps, a small tail, slightly wavy, edges a bit ragged. No head.

Rules for every picture:
- Only the item, whole, in the middle, with space around it
- Plain light gray background, no table, no plate, no hands, no hook, no string
- Flat, even light from all sides. No cast shadow, no dark shadow painted on the item, no shine
- Sharp from edge to edge, seen straight on without lens distortion
- Clean, like in a butcher's shop: no blood, no drips, no guts, no gore
- Realistic, not cartoon, not plastic
- No text, no numbers, no logo, no frame
- Square picture, as large as you can

Do only the item I attached. When I attach the next mock-up, do the same in the same style.
```

**In Meshy:** image to 3D with both pictures of the item, and turn on the PBR maps if it asks. Small things need about 1,500 triangles, the laptop slims them down. One antler is enough, the second one is its mirror image.

## Where the models stand (Jan 1, 2027, 10:35 PM)

| Part | State |
|---|---|
| Deer leg, deer ribs, skinned rabbit | Made in Meshy by Chris from pictures he approved. They go into `assets-inbox` as `deer_leg.glb`, `deer_ribs.glb`, `rabbit_skinned.glb` |
| Rabbit pelt | **Finished:** [rabbit_pelt.glb](rabbit_pelt.glb), no Meshy credits. Claude built it from the picture Chris made in ChatGPT |
| Antlers | Cut off our own deer, if that works |

**The pelt:** 1,116 triangles, closed, 27 by 40 cm, 2 cm high with its waves. One 1024 texture, fur on the left half and leather on the right, and one normal map. Slim them to 512 if it looks the same. It lies on its skin side, neck toward +Z, and stands on the floor at 0. Its points are in it, as in the table in part 10 of [JAN_1_LATE.md](../../JAN_1_LATE.md): `anchor_grip_main`, `anchor_grip_offhand`, `anchor_place`, `anchor_hang` (its +Y points up when the pelt hangs). Not looked at in the game yet.
