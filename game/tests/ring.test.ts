import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sampleHeight } from '../src/land/valley/generate/shape';
import { gradeStreets } from '../src/land/valley/generate/streets';
import { sdPolygon } from '../src/land/valley/geom';
import { loadReal } from '../src/land/valley/real';
import type { Road } from '../src/land/valley/types';
import { isCar } from '../src/world/clutter';
import { AREA, BUILDINGS } from '../src/world/concrete';
import { BEGAN, GATES, REACHED } from '../src/world/places';
import { insideOf } from '../src/world/inside';
import { along, street } from '../src/world/plots';
import { walls } from '../src/world/solid';
import { RAMP, rampOf, stepsOf, yardOf } from '../src/world/station';
import { Walker } from '../src/player/walker';

/** The land that came later, round the square Concrete began with: its streets, its houses and what lies about there. */
const { plots, years, layout, clutter, first } = AREA, was = first!, roads = layout.roads! as Road[], far = (p: { x: number; z: number }) => Math.max(Math.abs(p.x), Math.abs(p.z));
const homes = plots.slice(was.plots), streets = roads.slice(was.roads), things = clutter.items.slice(was.items);
globalThis.fetch = (async (u: string) => new Response(readFileSync(`public${u}`))) as unknown as typeof fetch;

describe('the land round the first square', () => {
  it('comes after everything that was there before, under numbers of its own', () => {
    expect([was.plots, was.roads]).toEqual([266, 52]); expect(homes.length).toBeGreaterThan(250); expect(streets.length).toBe(40); expect([years.length, BUILDINGS.length]).toEqual([plots.length, plots.length]);
    for (const q of homes) expect(Math.max(...q.p.map(far))).toBeGreaterThan(BEGAN - 15); for (const q of plots.slice(0, was.plots)) expect(Math.min(...q.p.map(far))).toBeLessThan(BEGAN);
    expect(new Set(plots.map((q) => q.seed)).size).toBe(plots.length); expect(new Set(roads.map((r) => r.name)).size).toBe(roads.length);
  });
  it('has its houses beside each other, not in each other, and each within reach of a street', () => {
    homes.forEach((q, i) => plots.forEach((o, j) => { if (j !== i + was.plots && Math.hypot(o.p[0].x - q.p[0].x, o.p[0].z - q.p[0].z) < 120) for (const p of q.p) expect(sdPolygon(p, o.p), `${i + was.plots} in ${j}`).toBeGreaterThan(-0.05); }));
    const lost = homes.filter((q) => q.home?.kind !== 'storage' && street(along(q.sides[q.front], q.door, 1), roads).d > 150); /* the units of the self storage are reached over its own yard, from its gate on the street */ expect(lost.length).toBeLessThan(homes.length * 0.08);
  });
  it('joins on to the old streets, and its highway runs out at the gate', () => {
    for (const r of streets) { const rest = roads.filter((o) => o !== r); expect(r.points.some((p, k) => { const o = r.points[k - 1] ?? p, n = Math.ceil(Math.hypot(p.x - o.x, p.z - o.z)) + 1; return far(p) > layout.size / 2 || Array.from({ length: n }, (_, m) => ({ x: o.x + ((p.x - o.x) * m) / n, z: o.z + ((p.z - o.z) * m) / n })).concat(p).some((q) => street(q, rest).d < 1.5); }), r.name).toBe(true); } // one may also cross another on its way
    const [g] = GATES.concrete, on = street(g, roads); expect(on.d).toBeLessThan(-3); expect(on.road.half).toBe(5); expect(far(g)).toBeLessThan(layout.size / 2);
  });
  it('puts nothing on a street, or on top of anything old', () => {
    expect(things.length).toBeGreaterThan(300); for (const t of things) { if (!isCar(t.kind) && t.kind !== 'paper') for (const p of t.points) expect(street(p, roads).d, `${t.kind} ${t.x.toFixed()}, ${t.z.toFixed()}`).toBeGreaterThan(0); }
    for (const t of things) if (t.kind !== 'paper') for (const o of clutter.items.slice(0, was.items)) if (o.kind !== 'paper' && Math.hypot(o.x - t.x, o.z - t.z) < 12) for (const p of t.points) expect(sdPolygon(p, o.points), `${t.kind} on ${o.kind}`).toBeGreaterThan(0);
  });
  const graded = (async () => {
    const real = layout.real!, land = await loadReal(real.base, real.river, layout.size, real.inner), now = { ...land.g, h: land.g.h.slice() }, old = { ...land.g, h: land.g.h.slice() }, b = layout.before!;
    gradeStreets(now, layout, land.water); gradeStreets(old, { ...layout, before: undefined, roads: roads.slice(0, b.roads), walks: layout.walks!.slice(0, b.walks), pads: layout.pads!.slice(0, b.pads), lots: layout.lots!.slice(0, b.lots) }, land.water);
    const M = land.water.mapGrid, cell = layout.size / (M - 1), wet = (p: { x: number; z: number }) => land.water.kind[Math.round((p.z + layout.size / 2) / cell) * M + Math.round((p.x + layout.size / 2) / cell)] > 0;
    return { now, old, wet };
  })();
  it('has the fire hall where the real one is: on the south side of Main Street, its doors to the street, and level with the yard in front', async () => {
    const { now } = await graded, o = AREA.open.find((i) => i.plan === 'fire')!, q = plots[o.plot], ground = (x: number, z: number) => sampleHeight(now, x, z), s = insideOf(q, 'fire', ground), ramp = rampOf([s], ground)!, on = street(along(s.front, s.W / 2, 1), roads);
    expect(AREA.open.filter((i) => i.plan === 'fire')).toHaveLength(1); expect(o.plot).toBeGreaterThanOrEqual(was.plots); expect([s.W, s.D].map((v) => +v.toFixed(1))).toEqual([22.8, 13.8]); expect(s.front.a.z).toBeCloseTo(223.6); expect(on.road.half).toBe(4.4); expect(on.at.z).toBeLessThan(s.front.a.z); expect(years[o.plot].gone).toBeFalsy();
    for (const x of [RAMP.from, 12, 17, RAMP.to]) for (let out = 0.1; out <= RAMP.out; out += 0.5) { const p = s.at(x, -out), y = ramp.at(p.x, p.z); expect(s.floor - y).toBeLessThan(0.6); expect(y - ground(p.x, p.z)).toBeLessThan(0.5); expect(street(p, roads).d).toBeGreaterThan(0); }
    const st = stepsOf(s, ground)!; expect(st.n).toBeGreaterThan(3); expect(st.n).toBeLessThan(16); for (const x of [st.x0, st.x1]) { const p = s.at(x, s.D + st.out); expect(Math.abs(s.floor - st.n * 0.17 - ground(p.x, p.z))).toBeLessThan(0.4); }
    // from the grass behind it up the steps and in, between their walls, and back down again
    const solid = walls([...s.blocks.filter((b) => b.y0 < 1.6).map(s.outline), ...yardOf([s], ground).map((c) => c.points)]), hole = s.doors[1].hole, x = (hole.from + hole.to) / 2, down = s.at(x, s.D + st.out + 1.5), up = s.at(x, s.D - 0.9);
    for (const [from, to, high] of [[down, up, s.floor], [up, down, ground(down.x, down.z)]] as const) {
      const w = new Walker({ heightAt: (a, b) => Math.max(ground(a, b), s.floorAt(a, b), ramp.at(a, b)), waterDepthAt: () => 0, trunksNear: () => [], inside: () => true, wallPush: solid, roofAt: s.roofAt }); w.place(from.x, from.z, Math.atan2(-(to.x - from.x), -(to.z - from.z)));
      for (let i = 0; i < 420 && Math.hypot(to.x - w.x, to.z - w.z) > 0.2; i++) w.update(1 / 60, { forward: 1, strafe: 0, run: false, crouch: false, jump: false }); expect(Math.hypot(to.x - w.x, to.z - w.z)).toBeLessThan(0.25); expect(Math.abs(w.y - high)).toBeLessThan(0.15);
    }
  });
  it('buries nothing of an old save and leaves nothing of it in the air: as far as anybody could get, no ground moves and nothing new stands', async () => {
    const { now, old } = await graded, n = now.grid, out = (i: number) => Math.abs(i * now.cell - layout.size / 2); let inside = 0, beyond = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const d = Math.abs(now.h[j * n + i] - old.h[j * n + i]), r = Math.max(out(i), out(j)); if (r <= REACHED) inside = Math.max(inside, d); else if (r <= BEGAN) beyond = Math.max(beyond, d); }
    expect(inside).toBe(0); expect(beyond).toBeLessThan(0.5); // (m) in the strip where you were turned back
    for (const q of homes) for (const p of q.p) expect(far(p)).toBeGreaterThan(REACHED);
    for (const t of things) for (const p of t.points) expect(far(p), t.kind).toBeGreaterThan(REACHED);
    for (const [a, b] of clutter.wires) expect(clutter.items.includes(a) && clutter.items.includes(b)).toBe(true);
  }, 60_000);
  it('stands on its ground, with a door one can get to, and dry, and so are its streets', async () => {
    const { now, wet } = await graded;
    homes.forEach((q, i) => {
      const xs = q.p.map((p) => p.x), zs = q.p.map((p) => p.z), name = `house ${i + was.plots} at ${xs[0].toFixed()}, ${zs[0].toFixed()}`;
      for (let x = Math.min(...xs); x <= Math.max(...xs); x += 1.2) for (let z = Math.min(...zs); z <= Math.max(...zs); z += 1.2) { const d = sdPolygon({ x, z }, q.p); if (d < 0) expect(wet({ x, z }), `${name}: in the water`).toBe(false); if (d < -0.4) expect(sampleHeight(now, x, z), name).toBeLessThan(q.floor); }
      const d = along(q.sides[q.front], q.door, 0.6), step = q.floor - sampleHeight(now, d.x, d.z); expect(wet(d), `${name}: its door`).toBe(false); expect(step, `${name}: its door`).toBeGreaterThan(-0.3); expect(step, `${name}: its door`).toBeLessThan(2.6);
      for (const p of q.p) { expect(wet(p), `${name}: in the water`).toBe(false); expect(sampleHeight(now, p.x, p.z), `${name}: its foot`).toBeGreaterThan(q.low); }
    });
    for (const r of streets) for (const p of r.points) if (far(p) < layout.size / 2) expect(wet(p), `${r.name} in the water at ${p.x}, ${p.z}`).toBe(false);
  }, 60_000);
  it('has sidewalks with a curb, and no step where a car drives in', async () => {
    const { now, wet } = await graded, curb: number[] = [], drive: number[] = [];
    for (const w of layout.walks!.slice(was.walks)) if (w.sidewalk) for (const p of w.points.slice(1, -1)) {
      const { d, at, road } = street(p, roads); if (d < 0.55 || d > 1.2 || road.kind !== 'paved' || wet(p)) continue;
      const t = (road.half - 0.55) / (d + road.half), up = sampleHeight(now, p.x, p.z) - sampleHeight(now, at.x + (p.x - at.x) * t, at.z + (p.z - at.z) * t), lot = Math.min(...layout.lots!.map((o) => sdPolygon(p, o)));
      if (lot < 0) drive.push(up); else if (lot > 3.5) curb.push(up);
    }
    expect(curb.length).toBeGreaterThan(2000); expect(curb.filter((h) => h > 0.05).length / curb.length).toBeGreaterThan(0.99); expect(curb.sort((a, b) => a - b)[Math.floor(curb.length / 2)]).toBeGreaterThan(0.09); for (const h of drive) expect(Math.abs(h)).toBeLessThan(0.12);
  }, 60_000);
});
