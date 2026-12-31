import { describe, expect, it } from 'vitest';
import { COVER_SPACINGS, ringCounts, ringLayout, spacingsDouble } from '../src/land/plants/grass';
import { sdPolygon } from '../src/land/valley/geom';
import { AREA } from '../src/world/concrete';

describe('what grows round you', () => {
  it('has rings that fit into each other', () => { for (const s of Object.values(COVER_SPACINGS)) expect(spacingsDouble(s)).toBe(true); });
  it('has its far tufts only where the blades of grass end, and few of them', () => {
    const at = ringLayout(COVER_SPACINGS.tufts, [84], 27), d = Array.from({ length: at.length / 2 }, (_, i) => Math.hypot(at[i * 2], at[i * 2 + 1]));
    expect(Math.min(...d)).toBeGreaterThanOrEqual(27); expect(Math.max(...d)).toBeLessThan(84); expect(d.length).toBeLessThan(4400); expect(d.length).toBeLessThan(ringCounts(COVER_SPACINGS.tufts, [84])[0]);
  });
  it('grows through no car, not in the line out of town either', () => {
    const cars = AREA.clutter.items.filter((i) => i.look), line = cars.filter((i) => i.line); expect(line.length).toBeGreaterThan(10);
    for (const p of AREA.layout.planted!) if (p.grows) for (const c of cars) if (Math.abs(c.x - p.x) < 6 && Math.abs(c.z - p.z) < 6) expect(sdPolygon(p, c.points)).toBeGreaterThan(0.4);
  });
});
