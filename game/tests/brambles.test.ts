import { describe, expect, it } from 'vitest';
import { buildPlant, TRI_BUDGET } from '../src/land/plants/generator';
import { cardStrokes } from '../src/land/plants/cards';
import { sdPolygon, toSegment2 } from '../src/land/valley/geom';
import { bramblesOf, type Bramble } from '../src/world/brambles';
import { AREA as CONCRETE } from '../src/world/concrete';
import { along, street } from '../src/world/plots';
import { AREA as ROCKPORT } from '../src/world/rockport';

const { years, layout, open, kit, first } = CONCRETE, plots = CONCRETE.plots.slice(0, first!.plots), /* the new land round it is clean so far */ clutter = { ...CONCRETE.clutter, items: CONCRETE.clutter.items.slice(0, first!.items) }, roads = layout.roads!, walks = layout.walks!, all = layout.planted!.filter((p) => p.grows === 'bramble') as Bramble[], ways = new Set([...kit, ...open.map((o) => o.plot)]);
const by = (i: number, m = 3) => all.filter((b) => sdPolygon(b, plots[i].p) < m);

describe('blackberries', () => {
  it('have gone up a wall of nearly every house that is grown over, and of no house somebody looked after', () => {
    const green = plots.flatMap((_, i) => (years[i].fate === 'green' && !ways.has(i) ? [i] : [])), up = green.filter((i) => by(i).some((b) => b.shape === 'wall'));
    expect(green.length).toBeGreaterThan(15); expect(up.length / green.length).toBeGreaterThan(0.7);
    plots.forEach((q, i) => { if (years[i].fate === 'kept') expect(all.some((b) => b.shape === 'wall' && sdPolygon(b, q.p) < 0.3)).toBe(false); });
  });
  it('are at some fences, and leave others alone', () => {
    const fences = clutter.items.filter((i) => i.kind === 'fence'), over = fences.filter((f) => all.some((b) => Math.hypot(b.x - f.x, b.z - f.z) < 0.1)); expect(over.length / fences.length).toBeGreaterThan(0.2); expect(over.length / fences.length).toBeLessThan(0.65);
  });
  it('close off no yard: where a board of the fence is missing you still get through', () => {
    const fences = clutter.items.filter((i) => i.kind === 'fence');
    for (const f of fences) for (const k of [-1, 1]) {
      const p = { x: f.x + Math.cos(f.yaw) * 2 * k, z: f.z - Math.sin(f.yaw) * 2 * k }; if (fences.some((o) => o !== f && sdPolygon(p, o.points) < 0.9) || plots.some((q) => sdPolygon(p, q.p) < 1.1)) continue; // here is the gap
      for (const b of all) if (b.shape !== 'wall') expect(Math.hypot(b.x - p.x, b.z - p.z)).toBeGreaterThan(1.3);
    }
  });
  it('keep off the doors, the ways, the streets and everything you can search', () => {
    for (const b of all) {
      if (b.shape === 'wall') { expect(plots.some((q) => sdPolygon(b, q.p) < 0.1)).toBe(true); } else expect(street(b, roads).d).toBeGreaterThan(1);
      for (const q of plots) { const f = q.sides[q.front]; if (Math.abs(f.a.x - b.x) < 60 && Math.abs(f.a.z - b.z) < 60) expect(Math.sqrt(toSegment2(b.x, b.z, along(f, q.door, 0), along(f, q.door, 3)))).toBeGreaterThan(1.6); }
      for (const i of clutter.items) if (!['paper', 'fence', 'pole'].includes(i.kind) && Math.abs(i.x - b.x) < 8 && Math.abs(i.z - b.z) < 8) expect(sdPolygon(b, i.points)).toBeGreaterThan(0.75);
    }
  });
  it('grow up no wall of a house you can get into', () => { for (const i of ways) if (i < plots.length) expect(all.some((b) => b.shape === 'wall' && sdPolygon(b, plots[i].p) < 0.15)).toBe(false); });
  it('grow in the other town too, and are not there in a town that is new', () => {
    expect(ROCKPORT.layout.planted!.some((p) => p.grows === 'bramble')).toBe(true);
    expect(bramblesOf(plots, roads, walks, clutter.items, years.map((y) => ({ ...y, age: 0 })), [], ways, 0)).toEqual([]);
  });
});

describe('a thicket', () => {
  it('stands in front of its wall, stays within its triangles, and is thinner further off', () => {
    for (const v of [1, 3, 5]) {
      const m = buildPlant('bramble', v, 7), [near, far] = m.lods, z = near.positions.filter((_, i) => i % 3 === 2);
      expect(near.indices.length / 3).toBeLessThan(TRI_BUDGET.bramble[0]); expect(far.indices.length / 3).toBeLessThan(TRI_BUDGET.bramble[1]); expect(far.indices.length).toBeLessThan(near.indices.length / 2.5);
      expect(near.groups.map((g) => g.material)).toEqual(['leaf']); expect([...near.positions, ...near.normals, ...far.positions].every(Number.isFinite)).toBe(true);
      expect(m.height).toBeGreaterThan([0, 2.3, 0, 1.4, 0, 0.9][v]); expect(m.height).toBeLessThan(v === 1 ? 3.8 : 2.4); if (v === 1) expect(Math.min(...z)).toBeGreaterThan(-0.3);
    }
  });
  it('is the same again for the shapes that are not drawn', () => { expect(buildPlant('bramble', 2, 7).lods[0].positions).toEqual(buildPlant('bramble', 3, 7).lods[0].positions); });
  it('has a knot at the foot of its card, which the wood takes its color from', () => { const dots = cardStrokes('bramble', 3).filter((s) => s.t === 'dot'), last = dots[dots.length - 1]; expect(last.t === 'dot' && Math.abs(last.x - 0.5) < 0.01 && Math.abs(1 - last.y - 0.055) < 0.01 && last.rx > 0.035).toBe(true); });
});
