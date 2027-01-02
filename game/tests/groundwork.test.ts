import { readFileSync, writeFileSync } from 'node:fs';
import { HOMES } from '../src/world/homes';
import { beforeAll, describe, expect, it } from 'vitest';
import { gradeStreets } from '../src/land/valley/generate/streets';
import { sampleHeight } from '../src/land/valley/generate/shape';
import { sdPolygon } from '../src/land/valley/geom';
import { loadReal } from '../src/land/valley/real';
import type { Pt } from '../src/land/valley/types';
import { AREA } from '../src/world/concrete';
import { AREA as OTHER } from '../src/world/rockport';
import { groundsOf, outOf } from '../src/world/grounds';
import { ALSO, BLOCKS, LAYS, OVER, OVER_LONG, PLACES, RUNWAY, WALK, doorAt, footOf, groundFloor, groundSolids, laid, overAt, overHigh, placedCount, roundOf, runwayPaint, signsOf, standing, visits, walkOf, type Block } from '../src/world/groundwork';
import { BASE_LINE, HOME, SCHOOL_HOME } from '../src/world/ballfield';
import { longOf } from '../src/world/letters';

import { along, street } from '../src/world/plots';
import { FIELD_AT, OVER as OVER_ROAD, SCHOOL_AT, WINGS, fieldGround } from '../src/world/school';
import { FIXTURES, fixtureSolids } from '../src/world/own';
import { FILLED, PLUS, STREETS, mapped } from '../src/world/groundwork';

globalThis.fetch = (async (u: string) => new Response(readFileSync(`public${u}`))) as unknown as typeof fetch;
const { plots, layout, clutter, first } = AREA, roads = layout.roads!, half = layout.size / 2;
/** Spots all over an outline: its edge, and every two metres inside. */
const over = (p: readonly Pt[], step = 2): Pt[] => { const xs = p.map((q) => q.x), zs = p.map((q) => q.z), out: Pt[] = p.flatMap((a, i) => { const b = p[(i + 1) % p.length], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / step)); return Array.from({ length: n }, (_, k) => ({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n })); }); for (let x = Math.min(...xs); x < Math.max(...xs); x += step) for (let z = Math.min(...zs); z < Math.max(...zs); z += step) if (sdPolygon({ x, z }, p as Pt[]) < 0) out.push({ x, z }); return out; };
const called = (b: Block) => `${b.n} at ${b.x},${b.z}`;
let at: (x: number, z: number) => number, wet: (x: number, z: number) => boolean;
beforeAll(async () => { const real = layout.real!, land = await loadReal(real.base, real.river, layout.size, real.inner, real.filled); gradeStreets(land.g, layout, land.water); at = (x, z) => sampleHeight(land.g, x, z); const w = land.water, m = w.mapGrid, cell = layout.size / (m - 1); wet = (x, z) => w.level[Math.round((z + half) / cell) * m + Math.round((x + half) / cell)] > at(x, z) + 0.1; }, 60000);

describe('the table of places', () => {
  it('has all 61, each once, on the map and with a name of its own', () => {
    expect(PLACES.map((p) => p.n)).toEqual(Array.from({ length: 61 }, (_, i) => i + 1)); expect(new Set(PLACES.map((p) => p.name)).size).toBe(61); expect(placedCount().placed).toBe(61);
    for (const p of [...PLACES, ...ALSO]) expect(Math.max(Math.abs(p.x), Math.abs(p.z)), p.name).toBeLessThan(half);
  });
  it('a place that stands already is a building of the town, and gets no second one', () => {
    for (const p of PLACES) if (p.how === 'stands' && ![1, 9, 33].includes(p.n)) expect(Math.min(...plots.map((q) => sdPolygon(p, q.p))), p.name).toBeLessThan(4);
    for (const b of BLOCKS) if (b.main) expect(PLACES.find((p) => p.n === b.n)!.how).toBe('new');
  });
  it('a door looks the way the table says', () => { const b = BLOCKS.find((q) => q.n === 2 && q.main)!, d = doorAt(b, 5); expect(d.x).toBeLessThan(b.x - 20); expect(d.z).toBeCloseTo(b.z, 5); });
  it('you can go to every sign: on dry ground, out of every block, and looking at it', () => {
    const all = visits(); expect(all.length).toBe(signsOf().length); for (const v of all) { expect(v.name).toMatch(/^[0-9A-Z]+\. \S/); expect(wet(v.x, v.z), v.name).toBe(false); for (const b of BLOCKS) expect(sdPolygon(v, roundOf(b)), `${v.name}, ${b.n}`).toBeGreaterThan(0.4); }
    const s = signsOf()[0], v = all[0]; expect(Math.hypot(v.x - Math.sin(v.yaw) * 5 - s.x, v.z - Math.cos(v.yaw) * 5 - s.z)).toBeLessThan(0.01);
  });
  it('every number can be written', () => { for (const s of signsOf()) for (const c of s.text) expect(longOf(c), c).toBeGreaterThan(0.01); });
});
describe('the blocks', () => {
  it('stand on no street, no other building, no door and nothing that was there', () => {
    const bad: string[] = [], doors = plots.flatMap((q) => { const s = q.sides[q.front]; return [0.5, 1.5, 3].map((o) => along(s, q.door, o)); });
    for (const b of BLOCKS) { const p = roundOf(b), all = over(p); for (const q of all) { if (street(q, roads).d < 0.2) { bad.push(`${called(b)} on a street`); break; } } plots.forEach((o, i) => { if (all.some((q) => sdPolygon(q, o.p) < 0.3) || o.p.some((q) => sdPolygon(q, p) < 0.3)) bad.push(`${called(b)} in building ${i}`); }); if (doors.some((d) => sdPolygon(d, p) < 0.4)) bad.push(`${called(b)} before a door`); for (const i of clutter.items) if (i.kind !== 'paper' && i.points.some((q) => sdPolygon(q, p) < 0.1)) bad.push(`${called(b)} in a ${i.kind}`); }
    expect(bad).toEqual([]);
  });
  it('stand on no other block and on dry ground, and their foot is in the ground all round', () => {
    const bad: string[] = []; for (const b of BLOCKS) { const p = roundOf(b); for (const o of BLOCKS) if (o !== b && over(p).some((q) => sdPolygon(q, roundOf(o)) < -0.05)) bad.push(`${called(b)} in ${called(o)}`); if (p.some((q) => wet(q.x, q.z))) bad.push(`${called(b)} in the water`); const f = footOf(b, at); for (const q of over(p)) if (at(q.x, q.z) < f.low - 0.01) bad.push(`${called(b)} hangs over the ground`); if (over(p).some((q) => at(q.x, q.z) > f.y + Math.max(2, b.high * 0.5))) bad.push(`${called(b)} is under the hill`); }
    expect([...new Set(bad)]).toEqual([]);
  });
  it('a way leads from each new one with a door to a street', () => {
    for (const b of BLOCKS) if (b.door && ![2, 4, 37, 38].includes(b.n)) { const mine = LAYS.filter((l) => l.n === b.n && l.as !== 'grass'); expect(mine.some((l) => over(l.round, 1).some((q) => street(q, roads).d < 1.5)), called(b)).toBe(true); }
  });
});
describe('the ten fixes', () => {
  const school = [...WINGS, OVER_ROAD].map((w) => w.map((p) => ({ x: p.x + SCHOOL_AT.x, z: p.z + SCHOOL_AT.z })));
  it('the gym and its round hall stand against the high school, and nothing is inside of anything', () => { for (const b of BLOCKS) for (const w of school) for (const q of over(roundOf(b), 1)) expect(sdPolygon(q, w), called(b)).toBeGreaterThan(1); });
  it('six hangars stand by the runway, higher than a plane, with their front free', () => {
    const h = plots.filter((q) => q.own === 'hangar'); expect(h.length).toBe(6);
    for (const q of h) { const xs = q.p.map((p) => p.x), z = Math.max(...q.p.map((p) => p.z)), x = (Math.min(...xs) + Math.max(...xs)) / 2; expect(q.top - q.floor).toBeGreaterThan(4); expect(q.roofPeak!).toBeGreaterThan(q.top); expect(RUNWAY.at(x) - z).toBeLessThan(70); for (let o = 1; o < 12; o += 2) { for (const p of plots) expect(sdPolygon({ x, z: z + o }, p.p)).toBeGreaterThan(0); expect(Math.abs(at(x, z + o) - q.floor), `${x}`).toBeLessThan(1.2); } }
  });
  it('the pool is gone: a dry, level yard you can drive round in, and out of', () => {
    const p = [...FILLED.round], yard = over(p, 2); for (const q of yard) { expect(wet(q.x, q.z), `${q.x},${q.z}`).toBe(false); expect(at(q.x, q.z)).toBeGreaterThan(FILLED.high - 0.1); }
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, q = { x: 160 + Math.cos(a) * 15, z: 288 + Math.sin(a) * 15 }; expect(Math.abs(at(q.x, q.z) - FILLED.high), `${q.x},${q.z}`).toBeLessThan(0.8); for (const b of BLOCKS) expect(sdPolygon(q, roundOf(b))).toBeGreaterThan(3); for (const o of plots) expect(sdPolygon(q, o.p)).toBeGreaterThan(3); }
    for (const { p: w } of STREETS.slice(-2)) { for (let i = 1; i < w.length; i++) { const [ax, az] = w[i - 1], [bx, bz] = w[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2); for (let k = 0; k < n; k++) { const h = (t: number) => at(ax + (bx - ax) * t, az + (bz - az) * t); expect(Math.abs(h((k + 1) / n) - h(k / n)), `${ax},${az} ${k}`).toBeLessThan(0.75); } } const [x, z] = w[w.length - 1]; expect(street({ x, z }, roads).d).toBeLessThan(1); }
  });
  it('the new streets begin at a street, are dry, go round every house, and are on the maps', () => {
    expect(mapped().length).toBe(STREETS.length); expect(layout.mapped).toEqual(mapped());
    for (const s of STREETS) { const all = s.p.slice(1).flatMap(([bx, bz], i) => { const [ax, az] = s.p[i]; return [0, 0.25, 0.5, 0.75, 1].map((t) => ({ x: ax + (bx - ax) * t, z: az + (bz - az) * t })); }), from = { x: s.p[0][0], z: s.p[0][1] }; for (const q of all) { expect(wet(q.x, q.z), `${q.x},${q.z}`).toBe(false); for (const o of plots) expect(sdPolygon(q, o.p), `${q.x},${q.z}`).toBeGreaterThan(s.half - 0.2); } const to = { x: s.p[s.p.length - 1][0], z: s.p[s.p.length - 1][1] }; expect(Math.min(street(from, roads).d, street(to, roads).d, ...STREETS.filter((o) => o !== s).flatMap((o) => o.p.map(([x, z]) => Math.hypot(x - from.x, z - from.z)))), `${from.x},${from.z}`).toBeLessThan(2.6); }
  });
  it('the trails can be walked: no step of them is steeper than a flight of stairs', () => { for (const s of STREETS) if (s.as === 'dirt') for (let i = 1; i < s.p.length; i++) { const [ax, az] = s.p[i - 1], [bx, bz] = s.p[i], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 2); for (let k = 0; k < n; k++) { const h = (t: number) => at(ax + (bx - ax) * t, az + (bz - az) * t); expect(Math.abs(h((k + 1) / n) - h(k / n)) / (L / n), `${ax},${az}`).toBeLessThan(0.85); } } });
  it('the board of the green plus stands on the sidewalk side of its shop, in nobody\'s way', () => { const d = Math.min(...plots.map((q) => sdPolygon(PLUS, q.p))); expect(d).toBeGreaterThan(1); expect(d).toBeLessThan(5); expect(sdPolygon(PLUS, plots[94].p)).toBe(d); expect(street(PLUS, roads).d).toBeGreaterThan(0.7); for (const i of clutter.items) if (i.kind !== 'paper') expect(sdPolygon(PLUS, i.points), i.kind).toBeGreaterThan(0.3); });
  it('the field by the school has its things on dry and free ground', () => { const f = FIXTURES.filter((q) => q.x < -1100); expect(f.map((q) => q.what).sort()).toEqual(['backstop', 'bases', 'dugout', 'dugout']); for (const q of f) for (const s of fixtureSolids(q, at)) for (const p of s.points) { expect(wet(p.x, p.z)).toBe(false); for (const o of plots) expect(sdPolygon(p, o.p), q.what).toBeGreaterThan(0.5); } });
});
describe('the ground', () => {
  /** The self storage stands in its own yard: one sheet of tar with the units on it. */
  const storage = new Set(HOMES.filter((h) => h.kind === 'storage').map((h) => first!.plots + h.n));
  it('no lot and no path runs through a building', () => { const bad: string[] = []; for (const l of LAYS) plots.forEach((q, i) => { if (![5, 36].includes(l.n) && !(l.as === 'tar' && storage.has(i)) && over(l.round).some((s) => sdPolygon(s, q.p) < -0.2)) bad.push(`${l.n} ${l.as} in ${i}`); }); expect([...new Set(bad)]).toEqual([]); });
  it('the runway is long, straight and free, with a number at each end', () => {
    const paint = runwayPaint(); expect(paint.every((p) => p.long <= 3.001 && p.x - p.long / 2 > RUNWAY.x0 && p.x + p.long / 2 < RUNWAY.x1 && Math.abs(p.z - RUNWAY.at(p.x)) + p.wide / 2 < RUNWAY.half)).toBe(true); expect(paint.some((p) => p.x < -1290)).toBe(true); expect(paint.some((p) => p.x > -500)).toBe(true); expect(paint.some((p) => p.x > -1270 && p.x < -520)).toBe(false);
    for (let x = RUNWAY.x0; x < RUNWAY.x1; x += 4) for (const i of clutter.items) expect(Math.abs(i.x - x) < 4 && Math.abs(i.z - RUNWAY.at(x)) < RUNWAY.half, `${i.kind} ${i.x},${i.z}`).toBe(false);
  });
  it('the walk on the dam is level, covers the ridge under it, and you get on to it at the west end', () => {
    const f = groundFloor(at), l = WALK.mid; for (const out of [0.3, 1]) expect(Math.abs(at(l[0].x - out, l[0].z + out * 0.4) - WALK.high)).toBeLessThan(0.55);
    for (let i = 1; i < l.length; i++) for (let t = 0.02; t < 1; t += 0.06) for (const v of [-2, 0, 2]) { const a = l[i - 1], b = l[i], d = Math.hypot(b.x - a.x, b.z - a.z), x = a.x + (b.x - a.x) * t - ((b.z - a.z) / d) * v, z = a.z + (b.z - a.z) * t + ((b.x - a.x) / d) * v; if (v || i > 1 || t > 0.1) expect(f(x, z, WALK.high), `${x},${z}`).toBe(WALK.high); if (i < l.length - 1) expect(at(x, z), `${x},${z}`).toBeLessThan(WALK.high + 0.15); }
    expect(f(372, -864, 60)).toBe(-Infinity); for (const o of plots) for (const p of walkOf().flat()) expect(sdPolygon(p, o.p)).toBeGreaterThan(1);
  });
  it('the bridge meets both banks, hangs over the river, and you can walk over it', () => {
    const y = overHigh(at), f = groundFloor(at); for (const [u, out] of [[0, -1.5], [OVER_LONG, OVER_LONG + 1.5]]) { const p = overAt(out); expect(Math.abs(at(p.x, p.z) - y(u))).toBeLessThan(0.6); } let feet = y(0), over_ = 0;
    for (let u = 0.1; u < OVER_LONG; u += 0.5) { const p = overAt(u), g = f(p.x, p.z, feet); expect(g).toBeGreaterThan(at(p.x, p.z) - 0.35); expect(Math.abs(g - feet)).toBeLessThan(0.2); feet = g; if (wet(p.x, p.z)) over_++; } expect(over_).toBeGreaterThan(50); expect(f(OVER.a.x + 40, OVER.a.z - 5.2, 2)).toBe(-Infinity); expect(OVER_LONG).toBeLessThan(160);
    for (const o of plots) for (let u = 0; u < OVER_LONG; u += 2) expect(sdPolygon(overAt(u), o.p)).toBeGreaterThan(OVER.half);
  });
});
describe('an old save', () => {
  it('keeps every building, every car and everything in the old part of the town', () => { expect(plots.length).toBe(568); expect(first!.plots).toBe(266); expect(clutter.items.slice(0, first!.items).length).toBe(first!.items); expect(layout.tar).toBeUndefined(); });
  it('keeps what somebody built where a block would stand', () => { const b = BLOCKS[0], s = [{ x: b.x, z: b.z }]; expect(standing(s)).not.toContain(b); expect(standing([])).toEqual(BLOCKS); expect(laid(s).length).toBe(LAYS.length); });
});
it('only this town has it, and nothing of it is in the other one', () => { expect(AREA.sites!.some((s) => s.piece === 'groundwork')).toBe(true); expect((OTHER.sites ?? []).length).toBe(0); expect(groundsOf([], [], []).bare).toEqual([]); });
it('what stops you there is not much', () => { const s = groundSolids(BLOCKS, at); expect(s.solids.length).toBeLessThan(70); expect(s.solids.every((q) => q.y1 > q.y0)).toBe(true); });
// For the picture of the whole map (tools/map/overview.py): OVERVIEW=<folder> writes down what it draws. Does nothing in an ordinary run.
it.skipIf(!process.env.OVERVIEW)('writes down the map for its picture', () => {
  const n = Math.round(layout.size / 2), h = new Float32Array(n * n), w = new Uint8Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -half + i * 2 + 1, z = -half + j * 2 + 1; h[j * n + i] = at(x, z); w[j * n + i] = wet(x, z) ? 1 : 0; }
  const flat = (p: readonly Pt[]) => p.map((q) => [q.x, q.z]), out = process.env.OVERVIEW!; writeFileSync(`${out}/height.bin`, h); writeFileSync(`${out}/water.bin`, w);
  writeFileSync(`${out}/map.json`, JSON.stringify({ size: layout.size, n, plots: plots.map((q) => flat(q.p)), roads: roads.map((r) => ({ kind: r.kind, half: r.half, p: flat(r.points) })), lots: (layout.lots ?? []).map(flat), places: PLACES, also: ALSO, blocks: BLOCKS.map((b) => ({ n: b.n, p: flat(roundOf(b)) })), lays: LAYS.map((l) => ({ n: l.n, as: l.as, p: flat(l.round) })), over: [flat([OVER.a, OVER.b])], school: [...WINGS, OVER_ROAD].map((p) => flat(p.map((q) => outOf(SCHOOL_AT, q.x, q.z)))), hangars: plots.flatMap((q, i) => (q.own === 'hangar' ? [i] : [])), spans: AREA.bridges.map((b) => ({ half: b.half, p: flat([b.a, b.b]) })), field: [HOME, SCHOOL_HOME].map((h) => ({ ...h, line: BASE_LINE })), things: FIXTURES.filter((f) => ['backstop', 'dugout', 'stand', 'gear'].includes(f.what)).flatMap((f) => fixtureSolids(f, () => 0).map((s) => flat(s.points))), track: fieldGround().filter((b) => b.gravel).map((b) => flat((b.gravel as Pt[]).map((q) => outOf(FIELD_AT, q.x, q.z)))), runway: runwayPaint() }));
});
