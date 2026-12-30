import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sdPolygon } from '../src/land/valley/geom';
import { AREA as CONCRETE, BUILDINGS } from '../src/world/concrete';
import { courses, lineOf } from '../src/world/footing';
import { RUN, treads } from '../src/world/fronts';
import ground from '../src/world/ground.json';
import { along, street } from '../src/world/plots';
import { AREA as ROCKPORT } from '../src/world/rockport';
import { BARE, RISE, aroundOf, keep, taken, type Kept } from '../src/world/seat';
import { landOf } from './land';

const TOWNS = [['concrete', CONCRETE], ['rockport', ROCKPORT]] as const, LAND = Object.fromEntries(TOWNS.map(([name, { layout }]) => [name, landOf(layout)]));
/** The ground round every building, before anything is dug for one. */
const measured = (name: 'concrete' | 'rockport'): Record<string, Kept> => {
  const { plots, layout } = name === 'concrete' ? CONCRETE : ROCKPORT, land = LAND[name], at = land.at(land.streets);
  return Object.fromEntries(plots.map((q) => {
    const from = along(q.sides[q.front], q.door, 0.25), w = layout.walks!.find((v) => v.doorstep !== undefined && Math.hypot(v.points[0].x - from.x, v.points[0].z - from.z) < 0.01), to = w?.points[1];
    return [q.id, keep(aroundOf(q, at, to && { length: Math.hypot(to.x - from.x, to.z - from.z), ...to }))];
  }));
};
if (process.env.BAKE) it('measures the ground round every building again', () => {
  writeFileSync(new URL('../src/world/ground.json', import.meta.url), `{\n${TOWNS.map(([name]) => `"${name}":{\n${Object.entries(measured(name)).map(([id, k]) => `"${id}":${JSON.stringify(k)}`).join(',\n')}\n}`).join(',\n')}\n}\n`);
});

describe.skipIf(process.env.BAKE).each(TOWNS)('the buildings of %s sit in their land', (name, { plots, layout, open, kit, bridges }) => {
  const land = LAND[name], at = land.at(land.now), was = land.at(land.streets), inside = new Set([...open.map((o) => o.plot), ...kit]), name_ = (i: number) => `${i} (${plots[i].kind} at ${plots[i].p[0].x.toFixed(0)}, ${plots[i].p[0].z.toFixed(0)})`;
  /** The buildings where something is not right, and how much it is. */
  const wrong = (f: (i: number) => (string | null | false)[]) => plots.flatMap((_, i) => f(i).filter(Boolean).map((t) => `${name_(i)}: ${t}`));
  const paved = (x: number, z: number, m: number) => street({ x, z }, layout.roads!).d < m || layout.walks!.some((w) => w.sidewalk && w.points.some((p) => Math.hypot(p.x - x, p.z - z) < w.half + m + 1));

  it('were measured on the land the game makes (if not: BAKE=1 npx vitest run tests/seat.test.ts)', () => {
    const now = measured(name), kept: Record<string, Kept> = ground[name]; let off = 0, all = 0;
    for (const q of plots) { const a = taken(kept[q.id], q), b = taken(now[q.id], q)!; expect(a, `building ${q.id}`).not.toBeNull(); a!.ring.forEach((r, i) => r.forEach((v, k) => { all++; if (Math.abs(v - b.ring[i][k]) > 0.3) off++; })); expect(Math.abs(a!.door - b.door), `door of ${q.id}`).toBeLessThan(0.4); }
    expect(off / all).toBeLessThan(0.02);
  });
  it('have their floor a step or two over the ground at the street door', () => {
    expect(wrong((i) => { const q = plots[i], p = along(q.sides[q.front], q.door, 0.7), up = q.floor - at(p.x, p.z); return [(up < RISE.least - 0.07 || up > RISE.most + 0.06) && up.toFixed(2)]; })).toEqual([]);
  });
  it('have no ground over a floor, but where a closed one is let into the hill', () => {
    expect(wrong((i) => {
      const q = plots[i], xs = q.p.map((v) => v.x), zs = q.p.map((v) => v.z); if (q.dug) return [inside.has(i) && 'let into the hill, though you can go in'];
      let most = -Infinity; for (let x = Math.min(...xs); x <= Math.max(...xs); x += 1) for (let z = Math.min(...zs); z <= Math.max(...zs); z += 1) if (sdPolygon({ x, z }, q.p) < -0.4) most = Math.max(most, at(x, z) - q.floor);
      const by = q.sides.map((s, k) => { if (q.blind.includes(k)) return -Infinity; let hi = -Infinity; for (let t = 0.3; t < s.L; t += 0.5) { const p = along(s, t, 0.15), g = at(p.x, p.z) - q.floor; if (g > hi && (inside.has(i) || !paved(p.x, p.z, 3))) hi = g; } return hi; });
      return [most > -0.05 && `${most.toFixed(2)} in it`, Math.max(...by) > 0.02 && `${Math.max(...by).toFixed(2)} at a wall`];
    })).toEqual([]);
  });
  it('stand well out of the hill they are let into', () => {
    expect(wrong((i) => { const q = plots[i]; if (!q.dug) return []; const hi = Math.max(...q.sides.map((s) => lineOf(s, q.floor, at).most(0, s.L))); return [q.top - q.floor - hi < 1.2 && `only ${(q.top - q.floor - hi).toFixed(2)} of wall over the ground`]; })).toEqual([]);
  });
  it(`never show more than about ${BARE} m of bare foundation`, () => {
    expect(wrong((i) => { const q = plots[i]; return q.sides.map((s, k) => { if (q.blind.includes(k)) return null; const most = Math.max(...courses(lineOf(s, q.floor, at)).map((c) => c.top - c.low)); return most > BARE + 0.2 && `${most.toFixed(2)} at side ${k}`; }); })).toEqual([]);
  });
  it('have an even path to the door', () => {
    expect(wrong((i) => {
      const pad = layout.pads![i], { door, way } = pad; if (!door || !way) return []; const L = Math.hypot(way.x - door.x, way.z - door.z); if (L < 3) return [];
      const h = (t: number) => at(door.x + ((way.x - door.x) * t) / L, door.z + ((way.z - door.z) * t) / L), a = h(1.3), b = h(L - 1.2); let most = 0; for (let t = 1.3; t < L - 1.2; t += 0.4) most = Math.max(most, Math.abs(h(t) - (a + ((b - a) * (t - 1.3)) / (L - 2.5)))); return [most > 0.2 && `${most.toFixed(2)} off an even slope`];
    })).toEqual([]);
  });
  it('move nothing under a street, a sidewalk or a bridge', () => {
    const spots = [...layout.roads!.flatMap((r) => r.points), ...layout.walks!.filter((w) => w.sidewalk).flatMap((w) => w.points), ...bridges.flatMap((b) => [b.a, b.b])].filter((p) => Math.max(Math.abs(p.x), Math.abs(p.z)) < 790);
    expect(spots.filter((p) => Math.abs(at(p.x, p.z) - was(p.x, p.z)) > 0.03).map((p) => `${p.x.toFixed(0)}, ${p.z.toFixed(0)}: ${(at(p.x, p.z) - was(p.x, p.z)).toFixed(2)}`)).toEqual([]);
  });
  it('make no cliffs', () => {
    const { h, cell, grid } = land.now, old = land.streets.h, slope = (a: Float32Array, c: number) => Math.max(...[1, -1, grid, -grid].map((k) => Math.abs(a[c + k] - a[c]))) / cell; let steep = 0, most = 0, moved = 0;
    for (let j = 1; j < grid - 1; j++) for (let i = 1; i < grid - 1; i++) { const c = j * grid + i; if (Math.abs(h[c] - old[c]) < 0.15) continue; moved++; const p = { x: i * cell - 800, z: j * cell - 800 }, s = slope(h, c); if (s < 1.15 || s < slope(old, c) + 0.2 || plots.some((q) => Math.abs(q.p[0].x - p.x) < 60 && Math.abs(q.p[0].z - p.z) < 60 && sdPolygon(p, q.p) < 0.8)) continue; steep++; most = Math.max(most, s); }
    expect(steep / moved).toBeLessThan(0.004); expect(most).toBeLessThan(1.8);
  });
});
it('leaves the houses made of the kit at the height old saves know them by', () => { for (const i of CONCRETE.kit) expect(CONCRETE.plots[i].floor).toBeCloseTo(BUILDINGS[i].high + 0.25, 6); });
it('has a landing after every six steps, and one at the door', () => {
  for (const drop of [0.15, 0.45, 1.1, 1.3, 2.4, 3.6]) {
    const list = treads(drop), rises = [0, ...list.map((t) => t.top)].slice(1); expect(list[0].z1 - list[0].z0).toBeGreaterThan(1); let run = 0;
    list.forEach((t, i) => { if (!i) return; expect(rises[i - 1] - t.top).toBeLessThan(0.2); expect(t.z0).toBeCloseTo(list[i - 1].z1); run = t.z1 - t.z0 > 1 ? 0 : run + 1; expect(run).toBeLessThan(RUN); }); expect(drop + list[list.length - 1].top).toBeLessThan(0.2);
  }
});
