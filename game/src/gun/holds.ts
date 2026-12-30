/**
 * How your hands hold the two guns, worked out beforehand against the guns' real shapes (`tools/assets/guns.py`): no finger goes through anything, every
 * pad lies on something, and no joint bends further than a hand can. They no longer fit if a gun's shape changes. See `Fit` in hand.ts for the numbers.
 */
import type { Fit } from './hand';

/** The right hand, the left over its fingers, a fresh magazine carried by its foot, pushed home with the palm, and the slide pulled from above. */
export const PISTOL = {
  right: { at: [13.4, -26.1, 71.5], turn: [0.7485, 0.0206, 0.1369, 0.6485], bends: [16.5, -5.5, 21.4, 12.2, 43.6, -8.1, 74.8, 50.4, 37.3, -5.8, 74.3, 39.7, 28.8, -1, 62.8, 35.6, 2.1, 12.8, 25.3, 35.3, 18.1, 6] },
  left: { at: [-18.7, -49, 33.4], turn: [0.5916, 0.0495, 0.1784, 0.7847], bends: [54.5, 11.6, 65, 12.4, 69.6, 8.1, 43.9, 23.3, 69.1, -8.3, 32.5, -0.4, 57.9, -7.3, 45.9, 24.3, -13, -16.2, -11, 32.2, -25.2, -1.5] },
  carry: { at: [-8.8, -84.1, 51.9], turn: [0.8065, 0.1521, 0.4398, 0.3646], bends: [40.5, 7.5, 0, 3.6, 50.4, -8.1, 70.3, 47.8, 70, 4.5, 70.9, 23.7, 71.4, 7.6, 53.4, 32.4, -1.1, -10.3, -7, 56.6, -10.1, 0] },
  push: { at: [-2.2, -83.3, 27.4], turn: [0.4502, 0.3233, 0.5789, 0.5981], bends: [26.8, -1.1, 26.3, 17.2, 34, 0, 36.6, 23, 38, 4, 38.9, 24.6, 41.5, 9, 41.2, 26.1, 34.7, -14.1, 2.1, 3.9, 5.4, -0.2] },
  rack: { at: [-10.7, 72.9, 45], turn: [0.6968, -0.6621, -0.2756, 0.0107], bends: [63.9, -10.3, 30.8, 0, 46.6, -8.1, 61.1, 69.5, 34, -8.1, 86.3, 39.9, 30.9, 3, 76.1, 54, -12, 5.2, 25.6, 55.8, 53.7, 14.1] },
} satisfies Record<string, Fit>;
/** The index finger alone: straight along the frame, and with the trigger pulled. */
export const PISTOL_INDEX = { along: [9.9, 5.4, 0.9, 2.9], pulled: [13.7, -5.1, 34, 25.3] };

/** The right hand round the neck of the stock, the left under the fore-end, and a shell between the fingers. */
export const SHOTGUN = {
  right: { at: [17.3, 3.9, 130.1], turn: [0.6126, 0.0111, -0.2063, 0.7629], bends: [-14.9, -7.3, 24.9, 5, 39.7, -8.1, 90.4, 26.6, 62.2, 0.8, 70.2, 27.6, 67.6, 16.7, 53.3, 37.7, 16.7, -1.5, -24.1, -1.2, 36.1, 2.2] },
  left: { at: [-14.4, 20.5, -150.4], turn: [0.4612, 0.1341, 0.4254, 0.767], bends: [25.5, -3, 41.4, 54.1, 26.9, 5.9, 75.6, 39.6, 29.4, 16.9, 85.1, 0, 36.8, 27.4, 49.8, 31.4, 15.9, -24.7, 6.7, -15.2, 3.2, 11.5] },
  shell: { at: [-38.9, -3.7, 35.7], turn: [0.861, -0.3892, -0.3199, 0.07], bends: [51.2, -2.2, 29.3, 28.6, 27.8, 7.3, 61.8, 17.7, 6.8, 16.4, 96.5, 75, 7.9, 28.2, 106.3, 62.6, 44.5, -1.7, -25.1, 5.7, 27.4, 13.1] },
} satisfies Record<string, Fit>;
/** The index finger alone: along the side, with the front trigger pulled, and on the rear one. */
export const SHOTGUN_INDEX = { along: [-7.4, -6.8, 3.3, -0.1], pulled: [-13.8, -9.7, 32.9, 0], second: [-11.2, -11.7, 49.6, 72.1], secondPulled: [-11.7, -12.1, 52.8, 71.6] };
