/** The steering wheel and the hands on it. Chris (Dec 30, 2026): it sat far too high, and nobody held it. Pure rules, no drawing (`driverHands.ts` and `player/figure.ts` draw it). */

/** Where its middle is in the car's own metres (left, up, ahead), how far it leans back (radians), and its rim: how big round, and how thick (m). It was 10 cm higher, right in the way of the road. */
export const WHEEL = { x: 0.415, y: 1.158, z: 0.425, lean: 0.42, r: 0.172, thick: 0.0125 };
/** Its spokes: one down and two out to the sides, so nothing stands before the dials. The one that stood up in the middle of the view is the one that points down now. */
export const SPOKES = [-0.12, Math.PI + 0.12, -Math.PI / 2];
/** How far it goes round for how far the front wheels turn: all the way over it is a good quarter turn, so both hands can stay on. */
export const RATIO = 3.2;
export type Side = 'left' | 'right';
/** Where each hand holds it, as the driver sees it: radians up from three o'clock, against the clock. About ten to three. */
export const HOLDS: Record<Side, number> = { right: 0.34, left: Math.PI - 0.34 };
/** A hand goes round with it, and lets it slip through a little the further it goes. */
const FAR = 1.35;
export const roundWith = (turned: number) => FAR * Math.tanh((turned * RATIO) / FAR);
/** Where on the rim a hand is now, seen from the seat. `turned`: how far the front wheels are turned, left is plus. */
export const holdAt = (side: Side, turned: number) => HOLDS[side] + roundWith(turned);
/** That spot from the middle of the wheel (m): to the driver's right, and up along the wheel. */
export const onRim = (angle: number, out = 0) => ({ x: Math.cos(angle) * (WHEEL.r + out), y: Math.sin(angle) * (WHEEL.r + out) });
