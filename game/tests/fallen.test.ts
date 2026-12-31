import { describe, expect, it } from 'vitest';
import { buildPlant, TRI_BUDGET } from '../src/land/plants/generator';
import { sdPolygon, toSegment2 } from '../src/land/valley/geom';
import { AREA as CONCRETE } from '../src/world/concrete';
import { branchesOf, type Branch } from '../src/world/fallen';
import { along, street } from '../src/world/plots';
import { AREA as ROCKPORT } from '../src/world/rockport';

const { plots, years, layout, clutter } = CONCRETE, roads = layout.roads!, walks = layout.walks!, all = layout.planted!.filter((p) => p.grows === 'branch') as Branch[], onWalk = (b: Branch) => walks.some((w) => w.sidewalk && w.points.some((p) => Math.hypot(p.x - b.x, p.z - b.z) < 0.1));

describe('branches a storm brought down', () => {
  it('lie in some yards, and a few of them across a sidewalk', () => { const over = all.filter(onWalk).length; expect(all.length).toBeGreaterThan(25); expect(all.length).toBeLessThan(110); expect(over).toBeGreaterThanOrEqual(2); expect(over).toBeLessThan(18); });
  it('leave the streets, the ways to the doors and what you can search alone', () => {
    for (const b of all) {
      if (!onWalk(b)) expect(street(b, roads).d).toBeGreaterThan(0.8);
      for (const q of plots) { const f = q.sides[q.front]; if (Math.abs(f.a.x - b.x) < 60 && Math.abs(f.a.z - b.z) < 60) { expect(sdPolygon(b, q.p)).toBeGreaterThan(1.3); expect(Math.sqrt(toSegment2(b.x, b.z, along(f, q.door, 0), along(f, q.door, 3)))).toBeGreaterThan(1.8); } }
      for (const i of clutter.items) if (i.kind !== 'paper' && Math.abs(i.x - b.x) < 8 && Math.abs(i.z - b.z) < 8) expect(sdPolygon(b, i.points)).toBeGreaterThan(1.2);
      for (const o of all) if (o !== b) expect(Math.hypot(o.x - b.x, o.z - b.z)).toBeGreaterThan(10);
    }
  });
  it('are not there in a town that is new, nor in a yard somebody looked after', () => {
    expect(branchesOf(plots, roads, walks, clutter.items, years.map((y) => ({ ...y, age: 0 })), [], 0)).toEqual([]);
    plots.forEach((q, i) => { if (years[i].fate === 'kept') for (const b of all) if (!onWalk(b) && Math.hypot(b.x - q.p[0].x, b.z - q.p[0].z) < 50) expect(plots.some((o, k) => k !== i && sdPolygon(b, o.p) < 7)).toBe(true); });
  });
  it('are flat, light, and thinner further off', () => { const { lods: [near, far], height } = buildPlant('branch', 3, 7); expect(near.indices.length / 3).toBeLessThan(TRI_BUDGET.branch[0]); expect(far.indices.length / 3).toBeLessThan(TRI_BUDGET.branch[1]); expect(height).toBeLessThan(1.3); });
});
it('earth has washed across a street in two or three places of the first town, and never far from the bank it came down', () => {
  const washed = layout.washed!; expect(washed.length).toBeGreaterThanOrEqual(2); expect(washed.length).toBeLessThanOrEqual(3); expect(ROCKPORT.layout.washed!.length).toBeGreaterThanOrEqual(1);
  for (const [l, w] of [[layout, washed], [ROCKPORT.layout, ROCKPORT.layout.washed!]] as const) for (const { a, b, from, to } of w) { expect(street(a, l.roads!).d).toBeGreaterThan(1.5); expect(street(b, l.roads!).d).toBeLessThan(-1); expect(to).toBeGreaterThan(from); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(18); }
});
