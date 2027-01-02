import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { sampleHeight, type HeightGrid } from '../src/land/valley/generate/shape';
import { toSegment } from '../src/land/valley/generate/places';
import { sdPolygon } from '../src/land/valley/geom';
import { loadReal, unpack } from '../src/land/valley/real';
import { Walker, type Ground } from '../src/player/walker';
import { WEST_LAYS } from '../src/world/west';
import { parkedPose } from '../src/world/clutter';
import { CLUTTER, CONCRETE, OPEN, PLOTS } from '../src/world/concrete';
import { AREA as ROCKPORT } from '../src/world/rockport';
import { LEANS, spotName } from '../src/world/steep';
import { OPEN_AT } from '../src/world/open';
import { ears } from '../src/world/fronts';
import { along, grown } from '../src/world/plots';
import { insideOf, isWall, spotBy } from '../src/world/inside';
import { walls } from '../src/world/solid';
import { rampOf } from '../src/world/station';

const b = gunzipSync(readFileSync('public/assets/map/land.dat'));
const g: HeightGrid = { grid: 2049, size: 1600, cell: 1600 / 2048, h: unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, 2049, 0.02, -100) };
globalThis.fetch = (async (u: string) => new Response(readFileSync(`public${u}`))) as unknown as typeof fetch;
/** The land round the first square, for what stands out there. */ const wide = (await loadReal(CONCRETE.real!.base, CONCRETE.real!.river, CONCRETE.size, CONCRETE.real!.inner)).g;
const land = (x: number, z: number) => sampleHeight(Math.max(Math.abs(x), Math.abs(z)) < 790 ? g : wide, x, z), size = (p: { x: number; z: number }[]) => Math.abs(p.reduce((s, a, i) => { const c = p[(i + 1) % p.length]; return s + a.x * c.z - c.x * a.z; }, 0) / 2);

describe('the town', () => {
  it('has every door on a wall, with outdoors in front of it', () => {
    for (const q of PLOTS) { const s = q.sides[q.front]; expect(q.door).toBeGreaterThan(0.5); expect(q.door).toBeLessThan(s.L - 0.5); expect(sdPolygon(along(s, q.door, 0.5), q.p)).toBeGreaterThan(0.3); }
  });
  it('covers every outline with a roof', () => {
    for (const q of PLOTS) expect(ears(q.p).reduce((s, t) => s + size(t.map((i) => q.p[i])), 0)).toBeCloseTo(size(q.p), 0);
  });
  it('has no car on a bank of earth: what this lists belongs in `steep.ts`', async () => {
    const { real, size: far } = ROCKPORT.layout, there = (await loadReal(real!.base, real!.river, far, real!.inner)).g;
    const steep = ([[CLUTTER.items, land], [ROCKPORT.clutter.items, (x: number, z: number) => sampleHeight(there, x, z)]] as const).flatMap(([items, at]) => items.filter((i) => i.look && i.level === undefined).filter((i) => { const { roll, pitch } = parkedPose(i, at); return Math.abs(roll) > LEANS.across || Math.abs(pitch) > LEANS.along; }).map(spotName));
    expect(steep).toEqual([]);
  });
  it('moves an outline out by the distance asked', () => {
    expect(size(grown([{ x: 0, z: 0 }, { x: 0, z: 4 }, { x: 6, z: 4 }, { x: 6, z: 0 }], 1)!)).toBeCloseTo(48);
  });
  it('has pavement between most shops and their street', () => {
    let near = 0, paved = 0;
    for (const q of PLOTS) if (q.kind === 'shop' || q.kind === 'public') {
      const p = along(q.sides[q.front], q.door, 1); near++;
      if (CONCRETE.walks!.some((w) => (w.solid ? sdPolygon(p, w.points) : Math.min(...w.points.slice(1).map((c, i) => toSegment(p.x, p.z, w.points[i], c).d))) < w.half) || (q.home && WEST_LAYS.some((l) => l.as === 'tar' && sdPolygon(p, l.p.map(([x, z]) => ({ x, z }))) < 2))) paved++; // the strip mall and the storage stand on tar of their own
    }
    expect(near).toBeGreaterThan(50); expect(paved).toBe(near);
  });
});

const insides = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, land));
describe('more houses you can walk into', () => {
  const homes = OPEN.filter((o) => o.plan === 'house').map((o) => PLOTS[o.plot]), mid = (q: (typeof PLOTS)[number]) => ({ x: q.p.reduce((n, p) => n + p.x, 0) / q.p.length, z: q.p.reduce((n, p) => n + p.z, 0) / q.p.length });
  it('there are at least fifteen, no plot twice, and one of the new ones is near where you start', () => {
    expect(homes.length).toBeGreaterThanOrEqual(15); expect(new Set(OPEN.map((o) => o.plot)).size).toBe(OPEN.length); expect(homes.filter((q) => Math.hypot(mid(q).x - 98, mid(q).z + 18) < 100).length).toBeGreaterThanOrEqual(3);
  });
  it('they lie all over town: west, south and across the river', () => { const all = homes.map(mid); for (const there of [(p: { x: number; z: number }) => p.x < -250, (p: { x: number; z: number }) => p.z > 380, (p: { x: number; z: number }) => p.x > 150]) expect(all.some(there)).toBe(true); });
  it('the ones there were keep their place in the list, so an old save finds the same things in the same drawers', () => { expect(OPEN_AT.slice(0, 4).map((o) => o.plan)).toEqual(['store', 'house', 'house', 'house']); expect(OPEN_AT.findIndex((o) => o.plan === 'florist')).toBe(22); });
  it('a deep one has more rooms, not one big empty one', () => { for (const s of insides.filter((k) => k.plan === 'house')) for (const z of s.zones!) expect((z.x1 - z.x0) * (z.d1 - z.d0), `${s.W.toFixed(1)} x ${s.D.toFixed(1)}`).toBeLessThan(62); });
});

describe.each(insides.map((s, i) => ({ s, name: `${s.plan} ${i}` })))('going into the $name', ({ s }) => {
  const blocks = s.blocks.filter((b) => b.y0 < 1.6), push = walls(blocks.map(s.outline)), N = 0.5, ramp = rampOf([s], land);
  const ground: Ground = { heightAt: (x, z) => Math.max(land(x, z), s.floorAt(x, z), ramp?.at(x, z) ?? -Infinity), waterDepthAt: () => 0, trunksNear: () => [], inside: () => true, wallPush: push, roofAt: s.roofAt };
  /** Everywhere the dead can get to from the street, on the same half metre squares they find their way by. */
  const reached = new Set<string>(), key = (i: number, j: number) => `${i},${j}`, out = s.at(s.doors[0].hole.from + 0.65, -3), queue = [[Math.floor(out.x / N), Math.floor(out.z / N)]];
  for (let q = queue.shift(); q; q = queue.shift()) {
    const [i, j] = q, x = (i + 0.5) * N, z = (j + 0.5) * N, p = s.into(x, z);
    if (reached.has(key(i, j)) || p.x < -4 || p.x > s.W + 4 || p.d < -4 || p.d > s.D + 0.3 || push(x, z, 0.32)) continue;
    reached.add(key(i, j)); queue.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  const spots = [...reached].map((k) => k.split(',').map((v) => (Number(v) + 0.5) * N)).map(([x, z]) => ({ x, z, ...{ p: s.into(x, z) } })), indoors = spots.filter(({ p }) => p.x > 0 && p.x < s.W && p.d > 0 && p.d < s.D);
  it('can be walked into at the front and the back', () => {
    for (const { d, out: way, hole } of s.doors) {
      const w = new Walker(ground), m = (hole.from + hole.to) / 2, from = s.at(m, d + way * 3), to = s.at(m, d - way * 0.9);
      w.place(from.x, from.z, Math.atan2(-(to.x - from.x), -(to.z - from.z)));
      for (let i = 0; i < 240 && Math.hypot(to.x - w.x, to.z - w.z) > 0.2; i++) w.update(1 / 60, { forward: 1, strafe: 0, run: false, crouch: false, jump: false });
      expect(Math.hypot(to.x - w.x, to.z - w.z)).toBeLessThan(0.25); expect(w.y).toBeCloseTo(s.floor, 1);
    }
  });
  it('has a way for the dead into every room, right through to the back door', () => {
    const back = s.doors[1], m = (back.hole.from + back.hole.to) / 2;
    expect(indoors.some(({ p }) => Math.abs(p.x - m) < 0.6 && p.d > s.D - 1)).toBe(true);
    // every open spot indoors that a body fits in is joined to the rest
    const lost: string[] = []; let all = 0;
    for (let x = 0.5; x < s.W - 0.4; x += 0.25) for (let d = 0.5; d < s.D - 0.4; d += 0.25) { const p = s.at(x, d); if (push(p.x, p.z, 0.45)) continue; all++; if (!indoors.some(({ p: q }) => Math.hypot(q.x - x, q.d - d) < 0.6)) lost.push(`${x} ${d}`); }
    expect(all).toBeGreaterThan(20); expect(lost).toEqual([]);
  });
  it('lets you reach everything there is to search, and nothing through a wall', () => {
    const places = s.blocks.filter((b) => b.spot); expect(places.length).toBeGreaterThan(2);
    for (const b of places) expect(spots.some(({ x, z, p }) => { const t = s.at(Math.min(b.x1, Math.max(b.x0, p.x)), Math.min(b.d1, Math.max(b.d0, p.d))); return spotBy([s], { x, z, y: s.floor, yaw: Math.atan2(-(t.x - x), -(t.z - z)) })?.block === b; }), `${b.what} ${b.spot}`).toBe(true);
    const wall = s.blocks.find((b) => b.what === 'inner' && b.y0 === 0);
    if (wall) for (const { x, z, p } of indoors) for (let a = 0; a < 6.2; a += 0.8) { const hit = spotBy([s], { x, z, y: s.floor, yaw: a }); if (hit && wall.d1 - wall.d0 < 0.2 && p.x > wall.x0 && p.x < wall.x1) expect(p.d < wall.d0).toBe((hit.block.d0 + hit.block.d1) / 2 < wall.d0); }
  });
  it('has its things inside its walls, clear of each other, and no wall you can walk through', () => {
    const things = s.blocks.filter((b) => !isWall(b) && b.what !== 'boards' && b.what !== 'rig'), solid = s.blocks.filter((b) => b.what !== 'rig'); // the engine's nose stands out of its door: `station.test.ts`
    for (const b of things) { expect(b.x1 - b.x0, b.what).toBeGreaterThan(0.2); expect(b.d1 - b.d0, b.what).toBeGreaterThan(0.2); expect(b.x0).toBeGreaterThan(0.2); expect(b.x1).toBeLessThan(s.W - 0.2); expect(b.d0).toBeGreaterThan(0.2); expect(b.d1).toBeLessThan(s.D - 0.2); }
    for (const [i, a] of solid.entries()) for (const b of solid.slice(i + 1)) if (!isWall(a) || !isWall(b)) expect(Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.01 && Math.min(a.d1, b.d1) - Math.max(a.d0, b.d0) > 0.01 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.01, `${a.what} in ${b.what}`).toBe(false);
    for (let x = 0.1; x < s.W; x += 0.4) for (let d = 0.1; d < s.D; d += 0.4) { const p = s.at(x, d); expect(s.floor).toBeGreaterThan(land(p.x, p.z)); }
    expect(indoors.some(({ p }) => p.x < 0.2 || p.x > s.W - 0.2)).toBe(false);
  });
});
