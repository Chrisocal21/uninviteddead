/**
 * How your hands hold the guns, worked out beforehand against the guns' real shapes (`tools/assets/guns.py`): no finger goes through anything, every
 * pad lies on something, and no joint bends further than a hand can. They no longer fit if a gun's shape changes. See `Fit` in hand.ts for the numbers.
 */
import type { Fit } from './hand';

/** The right hand, the left over its fingers, a fresh magazine carried by its foot, pushed home with the palm, and the slide pulled from above. */
export const PISTOL = {
  right: { at: [13.4, -26.1, 71.5], turn: [0.7485, 0.0206, 0.1369, 0.6485], bends: [16.5, -5.5, 21.4, 12.2, 43.6, -8.1, 74.8, 50.4, 37.3, -5.8, 74.3, 39.7, 28.8, -1, 62.8, 35.6, 2.1, 12.8, 25.3, 35.3, 18.1, 6] },
  left: { at: [-18.7, -49, 33.4], turn: [0.5916, 0.0495, 0.1784, 0.7847], bends: [54.5, 11.6, 65, 12.4, 69.6, 8.1, 43.9, 23.3, 69.1, -8.3, 32.5, -0.4, 57.9, -7.3, 45.9, 24.3, -13, -16.2, -11, 32.2, -25.2, -1.5] },
  carry: { at: [-8.8, -84.1, 51.9], turn: [0.8065, 0.1521, 0.4398, 0.3646], bends: [40.5, 7.5, 0, 3.6, 50.4, -8.1, 70.3, 47.8, 70, 4.5, 70.9, 23.7, 71.4, 7.6, 53.4, 32.4, -1.1, -10.3, -7, 56.6, -10.1, 0] },
  push: { at: [-2.2, -83.3, 27.4], turn: [0.4502, 0.3233, 0.5789, 0.5981], bends: [26.8, -1.1, 26.3, 17.2, 34, 0, 36.6, 23, 38, 4, 38.9, 24.6, 41.5, 9, 41.2, 26.1, 34.7, -14.1, 2.1, 3.9, 5.4, -0.2] },
  rack: { at: [-9.2, 63.3, 45], turn: [0.6968, -0.6621, -0.2756, 0.0107], bends: [63.9, -10.3, 30.8, 0, 46.6, -8.1, 61.1, 69.5, 34, -8.1, 86.3, 39.9, 30.9, 3, 76.1, 54, -12, 5.2, 25.6, 55.8, 53.7, 14.1] },
} satisfies Record<string, Fit>;
/** The index finger alone: straight along the frame, and with the trigger pulled. */
export const PISTOL_INDEX = { along: [9.9, 5.4, 0.9, 2.9], pulled: [13.7, -5.1, 34, 25.3] };

/** The right hand round the grip, the left under the fore-end, and a shell between the fingers. */
export const SHOTGUN = {
  right: { at: [15.6, -26.2, 123.4], turn: [0.7807, 0.0498, 0.0621, 0.6198], bends: [9.6, -10.6, 17, 8.6, 60.3, -5.4, 75.3, 45.8, 71.3, 1.3, 54.1, 58, 68, 4.5, 42.6, 51.3, 4.3, 3.8, 25.3, 19.4, 24.3, -0.2] },
  left: { at: [-15.3, 21.4, -115.7], turn: [0.4816, 0.1515, 0.45, 0.7366], bends: [5.2, -6.5, 52.6, 12.9, 23.7, 2.6, 69.3, 41.8, 21.3, 13.2, 86.1, 0.9, 30.2, 24.9, 48.3, 34.8, 18, -24.6, 7.6, -15.5, 11.7, 10.3] },
  shell: { at: [-38.9, -3.7, 35.7], turn: [0.861, -0.3892, -0.3199, 0.07], bends: [51.2, -2.2, 29.3, 28.6, 27.8, 7.3, 61.8, 17.7, 6.8, 16.4, 96.5, 75, 7.9, 28.2, 106.3, 62.6, 44.5, -1.7, -25.1, 5.7, 27.4, 13.1] },
} satisfies Record<string, Fit>;
/** The index finger alone: along the side, with the front trigger pulled, and on the rear one. */
export const SHOTGUN_INDEX = { along: [-2.9, -1.9, 4.3, 1.6], pulled: [6, -10.7, 33, 3.8], second: [11.8, -10.9, 44, 72], secondPulled: [14, -10.3, 50.9, 70.1] };

/** The right hand round the neck of the stock, its thumb forward along the side so it never stands before the sights, the left under the wood that slides, and a shell pushed in from below with the thumb. */
export const PUMP_HOLDS = {
  right: { at: [13.1, -2.4, 143.1], turn: [0.5899, -0.0597, -0.3931, 0.7028], bends: [-20.8, 0.8, 2.2, 0, 52.9, -8.1, 81.9, 19.8, 75.3, 0, 52, 18.7, 85.7, -5.3, 27, 23.5, 22.8, -20.7, -25.1, -15.1, -2.5, -0.1] },
  left: { at: [-8.9, -2.1, -270.9], turn: [0.3551, 0.2607, 0.6268, 0.6427], bends: [1.6, -10.5, 59.6, 39.8, 28.7, -1.8, 66.1, 49.9, 44.4, 5.6, 55.5, 42.7, 51.3, 13.2, 31.8, 44.2, 20.4, -8.8, 25.2, -15, 6.3, -0.1] },
  shell: { at: [-47, -37.6, 15.9], turn: [0.8885, -0.061, 0.1356, 0.4342], bends: [68.1, -5, -0.1, -0.2, 38.5, -8.2, 68.6, -0.1, 44.3, 0.2, 60.6, 38.1, 40.1, 11.7, 55, 34.9, 36.4, 9.7, 16.8, 11.9, -25, 7.4] },
} satisfies Record<string, Fit>;
/** The index finger alone: along the side, and with the trigger pulled. */
export const PUMP_INDEX = { along: [-21.1, 3.2, 13.8, 9.5], pulled: [-20.9, -1, 4.7, 23.7] };
