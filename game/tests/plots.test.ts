import { describe, expect, it } from 'vitest';
import { sdPolygon } from '../src/land/valley/geom';
import { AREA as CONCRETE } from '../src/world/concrete';
import { along } from '../src/world/plots';
import { AREA as ROCKPORT } from '../src/world/rockport';

describe.each([['Concrete', CONCRETE], ['Rockport', ROCKPORT]] as const)('the buildings of %s', (_, { plots }) => {
  it('know which of their sides another building stands against', () => {
    plots.forEach((q, i) => q.sides.forEach((s, k) => {
      const touched = (every: number[]) => plots.some((o, j) => j !== i && Math.hypot(o.p[0].x - s.a.x, o.p[0].z - s.a.z) < 200 && every.some((t) => sdPolygon(along(s, s.L * t, 0.8), o.p) < 0));
      if (touched([0.15, 0.5, 0.85])) expect(q.blind.includes(k), `building ${i}, side ${k}`).toBe(true);
      if (q.blind.includes(k)) expect(touched(Array.from({ length: 141 }, (_, n) => 0.15 + n * 0.005)), `building ${i}, side ${k}`).toBe(true); // a shed may stand between those three spots
    }));
  });
  it('have a street side that is open', () => { plots.forEach((q, i) => expect(q.blind, `building ${i}`).not.toContain(q.front)); });
});
it('shops in the middle of a row are blind on both sides', () => {
  expect(CONCRETE.plots.filter((q) => q.kind === 'shop' && q.blind.length === 2).length).toBeGreaterThan(8);
});
