import { describe, expect, it } from 'vitest';
import { TRUCK, lockAt } from '../src/car/drive';
import { HOLDS, RATIO, SPOKES, WHEEL, holdAt, onRim, roundWith } from '../src/car/wheel';

/** The driver's eye, the dash and a dial, in the car's own metres (up, ahead), as `main.ts` and `carModel.ts` have them. */
const EYE = { y: 1.47, z: 0.08 }, DASH = { y: 1.2135, z: 0.668 }, DIAL = { y: 1.089, z: 0.69 }, slope = (p: { y: number; z: number }) => (p.y - EYE.y) / (p.z - EYE.z);
const rim = (up: 1 | -1) => ({ y: WHEEL.y + up * Math.cos(WHEEL.lean) * (WHEEL.r + WHEEL.thick), z: WHEEL.z + up * Math.sin(WHEEL.lean) * (WHEEL.r + WHEEL.thick) });
describe('the steering wheel', () => {
  it('stands low enough to see the road over it, hardly higher than the edge of the dash', () => { expect(slope(rim(1))).toBeLessThan(-0.24); expect(Math.atan(slope(rim(1))) - Math.atan(slope(DASH))).toBeLessThan(0.17); });
  it('leaves the dials to be seen: over the hub, under the rim, and no spoke stands up before them', () => {
    const t = (WHEEL.z - EYE.z) / (DIAL.z - EYE.z), y = EYE.y + (DIAL.y - EYE.y) * t; expect(y).toBeGreaterThan(WHEEL.y + 0.036 + 0.02); expect(y).toBeLessThan(rim(1).y - 0.03); for (const a of SPOKES) expect(Math.sin(a)).toBeLessThan(0);
  });
  it('is out of the way while you are bent down to the wires', () => { const eye = { y: 0.965, z: 0.17 }, low = rim(-1); expect(Math.atan((low.y - eye.y) / (low.z - eye.z))).toBeGreaterThan(0.2); });
  it('is not in your lap', () => expect(rim(-1).y).toBeGreaterThan(0.97));
  it('goes round with the front wheels, and both hands with it, never past each other', () => {
    expect(roundWith(0)).toBe(0); expect(roundWith(0.1)).toBeCloseTo(0.1 * RATIO, 1); let was = -9; for (let s = -TRUCK.lock; s <= TRUCK.lock; s += 0.02) { const a = roundWith(s); expect(a).toBeGreaterThan(was); was = a; expect(holdAt('left', s) - holdAt('right', s)).toBeCloseTo(HOLDS.left - HOLDS.right); }
    expect(roundWith(TRUCK.lock)).toBeLessThan(Math.PI / 2); expect(holdAt('right', lockAt(20))).toBeLessThan(0.9);
  });
  it('is held on the rim, a hand on each side', () => { const r = onRim(HOLDS.right), l = onRim(HOLDS.left); expect(r.x).toBeCloseTo(-l.x); expect(r.y).toBeCloseTo(l.y); expect(Math.hypot(r.x, r.y)).toBeCloseTo(WHEEL.r); expect(r.x).toBeGreaterThan(0.1); });
});
