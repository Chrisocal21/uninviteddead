import { describe, expect, it } from 'vitest';
import { sdPolygon, toSegment2 } from '../src/land/valley/geom';
import { town } from '../src/world/age';
import { aldersOf } from '../src/world/alders';
import { isCar } from '../src/world/clutter';
import { AREA } from '../src/world/concrete';
import { along, street } from '../src/world/plots';

const { plots, years, layout, clutter, open, kit } = AREA, roads = layout.roads!, walks = layout.walks!, all = aldersOf(plots, roads, walks, clutter.items, years, [], new Set([...kit, ...open.map((o) => o.plot)]), 1);
const cars = clutter.items.filter((i) => isCar(i.kind)), inCar = all.filter((a) => cars.some((c) => sdPolygon(a, c.points) < 0)), byDoor = all.filter((a) => plots.some((q) => sdPolygon(a, q.p) < 1));

describe('young alders, a try-out', () => {
  it('are not in the game: only the switch puts them there', () => { expect(town.alders).toBe(false); expect(layout.planted!.some((p) => p.grows === 'alder')).toBe(false); });
  it('stand in small groups, three to seven metres high', () => { expect(all.length).toBeGreaterThan(60); expect(all.length).toBeLessThan(400); for (const a of all) { expect(a.tall).toBeGreaterThanOrEqual(3); expect(a.tall).toBeLessThanOrEqual(7); } });
  it('have come up through one porch and one car, and through nothing else', () => { expect(inCar.length).toBe(1); expect(byDoor.length).toBe(1); for (const a of all) for (const i of clutter.items) if (i.kind !== 'paper' && !isCar(i.kind) && Math.abs(i.x - a.x) < 8 && Math.abs(i.z - a.z) < 8) expect(sdPolygon(a, i.points)).toBeGreaterThan(0.5); });
  it('leave every street and every way to a door free, and yards where somebody mowed', () => {
    for (const a of all) if (!inCar.includes(a)) {
      expect(street(a, roads).d).toBeGreaterThan(1.2);
      for (const q of plots) { const f = q.sides[q.front]; if (Math.abs(f.a.x - a.x) < 50 && Math.abs(f.a.z - a.z) < 50) expect(Math.sqrt(toSegment2(a.x, a.z, along(f, q.door, 0), along(f, q.door, 5)))).toBeGreaterThan(1.7); }
    }
    plots.forEach((q, i) => { if (years[i].fate === 'kept') for (const a of all) if (sdPolygon(a, q.p) < 2) expect(plots.some((o, k) => k !== i && sdPolygon(a, o.p) < 9)).toBe(true); });
  });
  it('are not there in a town that is new', () => expect(aldersOf(plots, roads, walks, clutter.items, years, [], new Set(), 0)).toEqual([]));
});
