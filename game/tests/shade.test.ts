import { describe, expect, it } from 'vitest';
import { elevationDeg, moonDirection, moonPhase, sunDirection } from '../src/land/world/clock';
import { SHADE, lightingAt, shaded } from '../src/land/world/lighting';

/** The light at this hour out in the open, and this deep in the woods. */
const at = (hour: number, deep: number) => { const sun = sunDirection(hour), make = () => lightingAt(hour, sun, moonDirection(hour), moonPhase(hour)), open = make(), woods = shaded(make(), sun, deep); return { sky: woods.hemiIntensity / open.hemiIntensity, eyes: woods.exposure / open.exposure, exposure: woods.exposure, up: elevationDeg(sun) }; };

describe('the light under the trees', () => {
  it('is brighter to your eyes at noon', () => { const n = at(12, 1); expect(n.sky).toBeCloseTo(1 + SHADE.sky); expect(n.eyes).toBeCloseTo(1 + SHADE.eyes); });
  it('changes nothing out in the open', () => { for (let h = 0; h < 24; h += 0.5) { const o = at(h, 0); expect([o.sky, o.eyes]).toEqual([1, 1]); } });
  it('leaves the night and the first and last light as dark as they were', () => { let n = 0; for (let h = 0; h < 24; h += 0.25) { const w = at(h, 1); if (w.up <= 8) { n++; expect([w.sky, w.eyes]).toEqual([1, 1]); } } expect(n).toBeGreaterThan(30); });
  it('never opens your eyes so far that the game takes it for night', () => { for (let h = 0; h < 24; h += 0.25) { const w = at(h, 1); if (w.eyes > 1) expect(w.exposure).toBeLessThan(1.45); } });
  it('comes on little by little on the way in', () => { let was = 0; for (let d = 0; d <= 1; d += 0.1) { const { sky } = at(12, d); expect(sky).toBeGreaterThan(was); expect(sky - was).toBeLessThan(d ? 0.2 : 1.1); was = sky; } });
});
