import { describe, expect, it } from 'vitest';
import { Dials, SWEEP, pointsAt } from '../src/car/dials';
import { TRUCK } from '../src/car/drive';

const run = (d: Dials, seconds: number, tell?: () => void) => { for (let t = 0; t < seconds; t += 1 / 60) { tell?.(); d.update(1 / 60); } return [...d.at]; };
describe('the dials on the dash', () => {
  it('stand at nothing until somebody drives', () => { expect(run(new Dials(), 2)).toEqual([0, 0, 0]); expect(pointsAt(0)).toBe(SWEEP.from); expect(pointsAt(1)).toBe(SWEEP.to); });
  it('show the speed, forward and back, and never go round past the last mark', () => { const d = new Dials(), half = run(d, 2, () => d.tell(17.9, 3000, true)); expect(half[0]).toBeCloseTo(0.5, 2); expect(half[1]).toBeCloseTo(0.5, 2); expect(run(d, 2, () => d.tell(-17.9, 3000, true))[0]).toBeCloseTo(0.5, 2); for (const k of run(d, 5, () => d.tell(500, 90000, true))) expect(pointsAt(k)).toBeLessThanOrEqual(SWEEP.to); expect(pointsAt(NaN)).toBe(SWEEP.from); });
  it('have room for all the truck can do', () => { const d = new Dials(), most = run(d, 3, () => d.tell(TRUCK.top, /* past the red line */ 5000, true)); expect(most[0]).toBeLessThan(0.95); expect(most[1]).toBeLessThan(0.95); expect(most[0]).toBeGreaterThan(0.6); });
  it('roll with the engine off: the speed still shows, the other two do not', () => { const d = new Dials(), [v, r, w] = run(d, 2, () => d.tell(10, 900, false)); expect(v).toBeGreaterThan(0.2); expect([r, w]).toEqual([0, 0]); });
  it('warm up slowly, and sink back when you get out', () => { const d = new Dials(); expect(run(d, 3, () => d.tell(0, 800, true))[2]).toBeLessThan(0.2); expect(run(d, 60, () => d.tell(0, 800, true))[2]).toBeCloseTo(0.5, 2); const [v, r, w] = run(d, 3); expect(v).toBeLessThan(0.01); expect(r).toBeLessThan(0.01); expect(w).toBeGreaterThan(0.2); });
});
