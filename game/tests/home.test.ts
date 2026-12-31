import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync } from 'node:fs';
import { appendFileSync } from 'node:fs';
import { fits, shapeOf, townHouse } from '../src/build/house';
import { roomsOf } from '../src/build/home';
import { mulberry32 } from '../src/land/util/rng';
import { isWall, roomPlaces } from '../src/world/inside';
import { KIT, PLOTS } from '../src/world/concrete';
import { FILES, SLOTS, modelFor, slot } from '../src/world/furniture';
import { dress } from '../src/world/dressing';
import { fresh, wear, worn } from '../src/build/pieces';
import { siegeOf } from '../src/build/siege';
import { standOf, standsOf } from '../src/build/stand';

const FIT = PLOTS.filter((q) => q.kind === 'house' && fits(q)), HOMES = FIT.map((q) => ({ q, ...townHouse(q) }));
const FOLDER = new URL('../public/assets/furniture/', import.meta.url);

describe('the rooms of a town house', () => {
  it('fill every storey, and every room can be reached', () => {
    for (const q of FIT) {
      const s = shapeOf(q.sides[q.front].L, q.sides[(q.front + 1) % 4].L, q.floors, q.door);
      for (const storey of roomsOf(s, mulberry32(q.seed))) {
        expect(storey.rooms.flatMap((r) => r.cells)).toHaveLength(s.nx * s.nd);
        const of = (i: number, j: number) => storey.rooms.find((r) => r.cells.some(([a, b]) => a === i && b === j)), seen = new Set([storey.rooms[0]]);
        for (let more = true; more;) { more = false; for (const e of storey.inner) if (e.way) { const a = of(e.i, e.j)!, b = of(e.row ? e.i : e.i - 1, e.row ? e.j - 1 : e.j)!; if (seen.has(a) !== seen.has(b)) { seen.add(a); seen.add(b); more = true; } } }
        expect(seen.size, `${s.nx} by ${s.nd}`).toBe(storey.rooms.length);
      }
    }
  });
  it('have furniture that touches no wall, no stairs and no other piece', () => {
    for (const { rooms } of HOMES) for (const s of rooms) {
      const things = s.blocks.filter((b) => !isWall(b)), walls = s.blocks.filter(isWall);
      for (const [n, a] of things.entries()) {
        expect(a.x0 >= 0.21 && a.d0 >= 0.21 && a.x1 <= s.W - 0.21 && a.d1 <= s.D - 0.21).toBe(true);
        for (const b of [...things.slice(n + 1), ...walls]) expect(a.x0 < b.x1 - 1e-6 && a.x1 > b.x0 + 1e-6 && a.d0 < b.d1 - 1e-6 && a.d1 > b.d0 + 1e-6, `${a.what} in ${b.what}`).toBe(false);
      }
    }
  });
  it('leave room to stand at everything there is to search', () => {
    for (const { rooms } of HOMES) for (const p of roomPlaces(rooms)) expect(p.stands.length, p.place.what).toBeGreaterThan(0);
  });
  it('nearly all have a kitchen, a couch and a bed', () => {
    const has = (w: string) => HOMES.filter((h) => h.rooms.some((s) => s.blocks.some((b) => b.what === w))).length / HOMES.length;
    for (const w of ['counter', 'sofa', 'bed']) expect(has(w), w).toBeGreaterThan(0.9);
  });
  it('are the same every time', () => { expect(townHouse(FIT[3]).rooms.map((s) => s.blocks)).toEqual(HOMES[3].rooms.map((s) => s.blocks)); });
  it('stand in the first group of houses too', () => { expect(KIT.length).toBeGreaterThan(0); for (const i of KIT) expect(fits(PLOTS[i])).toBe(true); });
});

describe('the furniture list', () => {
  it('has a file for each slot that says so, and no stray ones', () => {
    for (const s of FILES) expect(existsSync(new URL(`${s}.glb`, FOLDER)), s).toBe(true);
    expect(readdirSync(FOLDER).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4)).filter((f) => !(FILES as string[]).includes(f)), 'files whose slot still says code').toEqual([]);
  });
  it('fits its file to what stands in the rooms', () => {
    for (const { rooms } of HOMES.slice(0, 40)) for (const b of rooms.flatMap((s) => s.blocks)) { const m = modelFor(b); if (!m) continue; const narrow = m.slot === 'counter' && m.scale[0] < 0.9; if (narrow) expect(m.scale[0]).toBeCloseTo(1.2 / 1.8, 2); for (const k of narrow ? m.scale.slice(1) : m.scale) expect(k).toBeCloseTo(1, 1); } // a small kitchen has a narrow sink
    for (const s of SLOTS) expect(slot(s).size.every((v) => v > 0.2 && v < 2.5)).toBe(true);
  });
  it('dresses the rooms without a hitch', () => { for (const { rooms } of HOMES.slice(0, 30)) for (const s of rooms) for (const d of dress(s)) expect(d.x > 0 && d.x < s.W && d.d > 0 && d.d < s.D).toBe(true); });
});
if (process.env.SHOW) for (const { q, rooms } of HOMES.slice(0, 30)) rooms.forEach((s, f) => {
  const k = 0.25, rows: string[] = [`${q.p[0].x.toFixed(0)},${q.p[0].z.toFixed(0)} storey ${f} ${s.W.toFixed(1)} x ${s.D.toFixed(1)}`];
  for (let d = k / 2; d < s.D; d += k) { let r = ''; for (let x = k / 2; x < s.W; x += k) { const b = s.blocks.find((b) => x > b.x0 && x < b.x1 && d > b.d0 && d < b.d1); r += b ? (isWall(b) ? '#' : ({ sofa: 'S', screen: 'T', books: 'B', table: 't', armchair: 'A', counter: 'C', stove: 'V', fridge: 'F', seat: 'h', bed: 'b', nightstand: 'n', dresser: 'D', tub: 'U', toilet: 'o', cabinet: 'M', rack: 'R', boxes: 'x', crate: 'X', plant: 'p' } as Record<string, string>)[b.what] ?? '?') : '.'; } rows.push(r); }
  appendFileSync(process.env.SHOW!, rows.join('\n') + '\n\n');
});

describe('doors and windows of the town', () => {
  it('stay as you left them', () => {
    const [a, b] = [townHouse(PLOTS[KIT[0]]).pieces, townHouse(PLOTS[KIT[0]]).pieces], was = fresh(a); expect(worn(a, was)).toEqual({});
    const door = a.findIndex((p) => p.kind === 'door'), glass = a.findIndex((p) => p.kind === 'window'); a[door].open = !a[door].open; a[door].hurt = 40; a[glass].gone = true;
    const kept = JSON.parse(JSON.stringify(worn(a, was))); expect(Object.keys(kept)).toHaveLength(2); wear(b, kept);
    expect(b[door]).toEqual(a[door]); expect(b[glass]).toEqual(a[glass]); for (const bad of [null, 4, [], { x: 1 }, { [Object.keys(kept)[0]]: ['a'] }]) wear(townHouse(PLOTS[KIT[0]]).pieces, bad);
  });
  it('are quick to work out for a whole neighborhood', () => {
    const all = KIT.flatMap((i) => townHouse(PLOTS[i]).pieces), once = () => { const t = performance.now(); standOf(all, () => 0); const u = performance.now(); siegeOf(all, () => 0); return [u - t, performance.now() - u]; };
    // a busy computer can stop one try in the middle, never make one faster: the best of three is what the work really takes
    const [stand, siege] = [once(), once(), once()].sort((x, y) => x[0] + x[1] - y[0] - y[1])[0];
    if (process.env.SHOW) appendFileSync(process.env.SHOW, `${KIT.length} houses ${all.length} pieces: stand ${stand.toFixed(1)} ms, siege ${siege.toFixed(1)} ms\n`); expect(stand + siege).toBeLessThan(400);
  });
});

describe('the ground in and round the houses', () => {
  const houses = KIT.slice(0, 8).map((i) => townHouse(PLOTS[i]).pieces), of = new Map(houses.flatMap((h, i) => h.map((p) => [p, i] as const))), all = houses.flat(), whole = standOf(all, () => 0), parts = standsOf(all, () => 0, (p) => of.get(p) ?? -1);
  const same = (a: ReturnType<typeof standOf>) => { let n = 0; for (const p of all) for (const [a_, b] of [[0.3, 0.2], [-1, 0.8], [2.4, -1.7]]) for (const feet of [p.y, p.y - 1]) { const x = p.x + a_, z = p.z + b; n++; expect(parts.floorAt(x, z, feet)).toBe(a.floorAt(x, z, feet)); expect(parts.roofAt(x, z, feet)).toBe(a.roofAt(x, z, feet)); expect(parts.covers(x, z)).toBe(a.covers(x, z)); expect(parts.edge(x, z)).toBe(a.edge(x, z)); expect(parts.topAt(x, z, feet + 1)).toBe(a.topAt(x, z, feet + 1)); expect(parts.push(x, z, 0.3, feet)).toEqual(a.push(x, z, 0.3, feet)); } expect(n).toBeGreaterThan(1000); };
  it('is the same house by house as all at once', () => { same(whole); expect(parts.solids.length).toBe(whole.solids.length); });
  it('still is after a door shuts and a wall comes down', () => {
    const door = all.find((p) => p.kind === 'door' && p.open)!; door.open = false; parts.again([door]); same(standOf(all, () => 0));
    const [gone] = all.splice(all.findIndex((p) => p.kind === 'window'), 1); parts.again([gone]); same(standOf(all, () => 0));
  });
});
