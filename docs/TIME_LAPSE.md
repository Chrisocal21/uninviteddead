# The time lapse: 18 years in front of one camera

*Belongs to Part 4 of the plan. The map of all parts is in [MASTER.md](../MASTER.md). [CALENDAR_OF_18_YEARS.md](CALENDAR_OF_18_YEARS.md) says what happens when. This file says what it does to every single thing, and how we check it.*

**Chris, Dec 31, 2026, 2:13 PM:** "If you were to take a picture and do a time lapse of the 18 years, everything that is going on in that time frame is noted within this realm. That wear and tear, aging process, all the way to where we are today, with every little bit of detail, props, everything: that is where I want." And: "You walk around, you look around, you see the little things. **In my game, the little things are everything.**"

## The test: we really make that time lapse

One camera that never moves, one picture for each year: 2019, 2020 ... 2037. Nineteen pictures in a row. **If the time lapse looks right, the town is right.** And if something jumps, floats, or looks the same for eighteen years, you see it at once.

- The switch is there already: `?age=` in the working copy, 0 to 1. One year is 0.056.
- `tools/timelapse`: takes a place and a direction, loads the game nineteen times, puts the pictures into one short film and one strip, and posts them with `tools/show.mjs`
- **Four cameras to begin with:** the middle of Main Street, one yard with a porch, one kitchen with a hole in the roof above it, one parked car
- The camera, the light, the weather and the hour are the same in all nineteen
- Whoever has to wait (the map download, for example) builds this. It does not change the game, so it does not collide with the real places.

## Every thing answers four questions

1. **What is it made of?** Cotton is gone long before a tire is even dull.
2. **Where does it stand?** In the open, under a roof, inside and dry, inside where the rain comes in. This makes the biggest difference of all.
3. **Since when is it there?** Since 2019, or somebody put it there in year six.
4. **Did anybody touch it since?** Then the dust, the moss and the leaves are missing right there.

`age.ts` has the tools (`since`, `happened`, `luck`). What is missing is one small table that every prop uses, made of the one below. Then nobody has to decide it thing by thing.

| Made of | In the open | Under a porch, or dry inside |
|---|---|---|
| **Newspaper, cardboard** | [Weeks](https://dnr.sc.gov/up2u/decompose.html) to [about a year](https://dep.wv.gov/environmental-advocate/YEP/Documents/Environmental-Lesson-Plans/Worksheet%20for%20How%20Long%20Does%20It%20Last.pdf). **After eighteen years there is none** | Yellow and brittle, still readable. In dry landfills papers from 1952 [could still be read](https://www.sciencelearn.org.nz/resources/1543-measuring-biodegradability) |
| **Cotton: shirts, towels, sheets, curtains** | [Months](https://www.pa.gov/agencies/penndot/programs-and-doing-business/roadside-beautification/litter-information) on the ground, a few years hanging (our guess). **None left** | Faded in stripes where the sun came in, full of dust, tears when you pull |
| **Wool** | [One to five years](https://www.pa.gov/agencies/penndot/programs-and-doing-business/roadside-beautification/litter-information) | Moth holes |
| **Nylon: jackets, tents, backpacks** | [30 to 40 years](https://www.pa.gov/agencies/penndot/programs-and-doing-business/roadside-beautification/litter-information). Pale and stiff, but **there** | Like new under the dust |
| **Leather shoes** | [25 to 40 years](https://www.sciencelearn.org.nz/resources/1543-measuring-biodegradability). Hard, curled, green | Dry, cracked |
| **Rope** | [Months to a year or so](https://www.goodgoodgood.co/articles/how-long-it-takes-to-decompose) if it is hemp or cotton. Whatever hung on it lies below it | Holds |
| **Painted wood** | [About 13 years](https://www.pa.gov/agencies/penndot/programs-and-doing-business/roadside-beautification/litter-information) for a painted stake in the ground. A bench has lost its lowest boards first | Paint flakes off, wood is fine |
| **Steel** | Rust from the edges and seams, holes at the bottom. Tin cans [last for 50 years](https://dnr.sc.gov/up2u/decompose.html) | A brown film |
| **Plastic** | Bleached on the sunny side, brittle, still there | Only dusty |
| **Rubber, glass, ceramics, concrete** | Do not go away. Green on the north side | Do not change |
| **A car** | After 20 years under trees, one was [covered in moss and fungus inside and out](https://supercarblondie.com/abandoned-ford-bronco-sat-20-years/). Elsewhere: [flat tires, wheels sunk into the ground](https://www.motor1.com/news/673206/range-rover-abandoned-forest-23000-miles/), and in this climate, with the doors open, [a greenhouse with bare seat springs](https://acurazine.com/forums/car-talk-5/ah-things-you-find-891937/) | In a garage: dust, flat tires, mice in the seats, **and it may run again** |

The numbers are rules of thumb for things lying around outside. They are good enough to say what is still there and what is not.

### What is wrong today because of it (please correct)

- **The wash on the line** (`backyards.ts`). It is torn cotton today. After eighteen years only the pins are left, one nylon jacket, a zipper and buttons in the grass, and the line has cut into the tree.
- **The newspapers on the steps** ([SMALL_THINGS.md](SMALL_THINGS.md), 2). Only under a porch roof and in their plastic sleeves.
- **Paper on doors and walls:** only behind glass, under a deep roof, or inside. In the open there is the staple, with a corner of paper under it. **Unless somebody hung it up a few months ago** ([the power pole](SMALL_THINGS.md), Chris).
- **Lawns.** They still look mowed. That comes with the green, which is paused.

### And this makes it part of the game

**What should not be there any more tells you that somebody is here.** A whole shirt on the line: somebody hung it up this month. A notice in the open that you can still read. A path where the grass is flat. A window without moss. A chair without dust. Nobody explains it. Whoever has learned how eighteen years look, sees it from across the street. (Suggested by Claude.)

## One place, year by year: a house on a side street

| Year | What the camera sees |
|---|---|
| **2019, October** | Porch light on. A pot with a little tree on the step. Bicycle against a young maple. Wash on the line. Pumpkin on the rail |
| **One week later** | Light off, all the clocks at 4:20. Front door open, a trail of things down to the driveway. The car is gone |
| **2020** | The grass is up to your waist. The pumpkin has collapsed. Wash still on the line, gray |
| **2021** | The first blackberry comes over the fence. The gutter is full, ferns grow in it, the wall below is dark |
| **2023** | The wash is gone, the pins are still there. The pot has a crack. Paint comes off the sunny side first |
| **2025** | The tree's roots are out of the pot and in the ground. Moss covers the north side of the roof. A slipped shingle |
| **2028** | The tree is as high as the porch roof. The bicycle does not come off the maple any more. Rain drips into the kitchen |
| **2029** | The winter of the flood. A brown line along the wall, a garden chair that belongs to somebody else |
| **2032** | The porch roof gives way, the tree lifts one corner. Alders on the driveway, higher than the house. The kitchen ceiling is down |
| **2035** | You no longer see the house from the street in summer |
| **2037, October** | You stand there |

## The walk

Claude cannot stand in the street and look. Photos from a search show up for Chris, but Claude only gets their titles. So this walk is made of what others wrote down who did stand there, above all the [walking tour of the town's museum](https://www.concreteheritagemuseum.org/uploads/2/2/3/4/22348866/tour__walking__brochure_text_2022_edition_12-2-22.pdf) with 53 stops. **The laptop can look at real pictures and compare. Best of all are photos Chris takes or picks himself.**

Real thing on the left, what we make of it on the right. All names, signs and pictures are ours.

| Really there | In our game, eighteen years later |
|---|---|
| **Two monkey puzzle trees in front of an old club house** in the west of Main Street | **This is Chris's pot, for real.** Somebody planted something odd and small, and today it is the strangest tree in town, and you find your way by it |
| **Nets were once hung over Main Street** to catch rocks falling from the buckets of the cable way | Two or three nets are still up, full of leaves, branches and small trees that grow in the air. A bucket lies in one |
| **The old fire house at the east end has a jail with two cells,** and in the war people watched for planes from its roof | One cell door is shut from the inside. On the roof a chair, field glasses and a tally in pencil: the best lookout on Main Street |
| **A garden of the neighborhood, with brightly painted bird houses on its fence** | The paint is off, the birds are in. The only fence in town that is louder than the street |
| **The last piece of railroad track,** behind the town hall | Forty feet of rail with a birch between the ties |
| **A statue for safety at the plant,** with the years without a deadly accident, and a time capsule below it | Ours has a list of years too, and the last number was painted on by hand later. The capsule can be dug up |
| **The first concrete building in town, a square power house** | Walls so thick that nothing gets in. A base for the end of the game |
| **A shop front from the 1960s over a garage from 1918** | The front has come off on one side, and behind it is a painted sign nobody had seen for seventy years |
| **Walls where you still see the grain of the boards they were poured in** | Goes into our concrete: close up you see wood that was gone a hundred years ago |
| **Glass bricks beside doors,** a carved bar from 1912, decorated windows on an upper floor | Glass bricks do not break. The one room on the street that is still bright |
| **Welcome sign and street signs carved out of wood** | Moss fills the letters, so the name is written in green |
| **A truck that drives the fish past the dam** | Stands at the ponds, tank open. Something still swims in the lowest pond |
| **A lane at the river where the ferry used to land** | The road goes straight into the water. On the other side it goes on |
| **Fake rocks made of concrete** beside the road at the school | One of them is hollow |
| **Concrete lamps on the old bridge,** two plaques | One lamp has a candle in it |
