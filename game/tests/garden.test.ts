import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { furn, keepThings, solidOf, spotFor, thingOf, unkept, type Around } from '../src/build/furnish';
import { STANDS } from '../src/camp/craft';
import { PLANTER } from '../src/camp/numbers';
import { partsOf, stays } from '../src/camp/whole';
import { APART, BOX, CROPS, CROP_IDS, DAMP, RIM, bedBy, bedSolid, corners, facedBox, jobAt, left, newYards, pass, pick, plant, pull, ripeOf, sizeOf, soilOf, water, type Bed } from '../src/farm/garden';
import { sampleHeight, type HeightGrid } from '../src/land/valley/generate/shape';
import { sdPolygon } from '../src/land/valley/geom';
import { unpack } from '../src/land/valley/real';
import type { Road } from '../src/land/valley/types';
import { ITEMS, Pack, PLACES, Pockets, eaten, seedOf } from '../src/loot/loot';
import { climbs } from '../src/world/climbs';
import { CLUTTER, CONCRETE, PLOTS } from '../src/world/concrete';
import { found, restOf, tended } from '../src/world/placed';
import { street } from '../src/world/plots';

const fresh = (): Bed => ({ x: 0, z: 0, yaw: 0, seed: 1, wet: 0, crop: null, grown: 0 });
describe('growing', () => {
  it('goes from an empty box to food, for every crop', () => {
    for (const c of CROP_IDS) {
      const b = fresh(); let waterings = 0, hours = 0;
      expect(jobAt(b)).toBe('plant'); expect(plant(b, c)).toBe(true); expect(plant(b, c)).toBe(false); expect(jobAt(b)).toBe('water'); expect(pick(b)).toBeNull();
      while (jobAt(b) !== 'pick' && hours < 60) { if (water(b)) waterings++; pass(b, 0.25); hours += 0.25; }
      expect(hours).toBeCloseTo(CROPS[c].ripe); expect(waterings).toBeLessThan(6); expect([sizeOf(b), ripeOf(b), left(b)]).toEqual([1, 1, 0]);
      const got = pick(b)!; expect(got).toMatchObject({ crop: c, n: CROPS[c].food, seeds: 'again' in CROPS[c] ? 1 : 2, fiber: c === 'nettle' ? 1 : 0 });
      if ('again' in CROPS[c]) { expect(b.crop).toBe(c); expect(pick(b)).toBeNull(); expect(left(b)).toBeGreaterThan(5); } else { expect(b.crop).toBeNull(); }
    }
  });
  it('only waits when the soil is dry, and nothing dies', () => { const b = fresh(); plant(b, 'corn'); pass(b, 500); expect(b.grown).toBe(0); water(b); expect(water(b)).toBe(false); pass(b, 500); expect(b.grown).toBeCloseTo(DAMP); expect(b.wet).toBe(0); expect(jobAt(b)).toBe('water'); });
  it('comes to the same in one long step or many short ones', () => { const a = fresh(), b = fresh(); for (const q of [a, b]) { plant(q, 'potato'); water(q); } pass(a, 10); for (let i = 0; i < 1000; i++) pass(b, 0.01); expect(b.grown).toBeCloseTo(a.grown, 6); expect(b.wet).toBeCloseTo(a.wet, 6); });
});
describe('a planter box of your own', () => {
  const at = { x: 3, y: 1, z: 4, yaw: 0.5 }, built = () => thingOf('planter_box', at);
  it('is the one from the back yards, empty and dry, for planks and nails', () => {
    const p = built(), q = furn('planter_box'); expect(p.soil).toEqual({ wet: 0, crop: null, grown: 0 }); expect(thingOf('crate', at).soil).toBeUndefined();
    expect([q.x1 - q.x0, q.y1, q.z1 - q.z0]).toEqual([BOX, RIM, BOX]); expect(solidOf(p)).not.toBeNull(); expect(STANDS.planter_box.needs).toEqual({ plank: 6, nails: 8 }); expect(q.cost).toEqual(STANDS.planter_box.needs);
  });
  it('grows what the others grow, and you find it by facing it', () => {
    const p = built(), s = p.soil!; plant(s, 'corn'); water(s); pass(s, 4); expect(s.grown).toBe(4); const b = { x: p.x + Math.sin(p.yaw), z: p.z + Math.cos(p.yaw), yaw: p.yaw }; expect(facedBox([p], b)).toBe(p); expect(facedBox([p], { ...b, yaw: b.yaw + Math.PI })).toBeNull();
  });
  it('comes apart for part of the wood, once nothing grows in it', () => {
    const p = built(), m = { is: 'thing' as const, p }; expect(partsOf(m)).toEqual([{ id: 'plank', n: PLANTER.back.plank }]); expect(PLANTER.back.plank).toBeLessThan(PLANTER.needs.plank);
    expect(stays(m, 0)).toBeNull(); plant(p.soil!, 'tomato'); expect(stays(m, 0)).toContain('grows in it'); pull(p.soil!); expect(stays(m, 0)).toBeNull(); expect(jobAt(p.soil!)).toBe('plant');
  });
  it('is kept in a save, and one without anything in it is empty', () => {
    const p = built(); Object.assign(p.soil!, { wet: 0.5, crop: 'onion', grown: 3, fed: true }); const [k, e] = keepThings([p, built()]); expect(unkept(JSON.parse(JSON.stringify(k))).soil).toEqual(p.soil); expect(e!.soil).toBeUndefined(); expect(unkept(e!).soil).toEqual({ wet: 0, crop: null, grown: 0 });
    expect(soilOf({ wet: 7, crop: 'gold', grown: 5 })).toEqual({ wet: 1, crop: null, grown: 0 }); expect(soilOf(null).crop).toBeNull();
  });
  it('is the same for a friend, and your finer count stays while both say the same', () => {
    const p = built(); Object.assign(p.soil!, { wet: 0.5, crop: 'potato', grown: 6.3 }); const [[key, row]] = [...restOf({ things: [p], boxes: [], rolls: [], fires: [], beds: [], gen: null })], f = found(key, JSON.parse(JSON.stringify(row)))!;
    if (f.is !== 'thing') throw new Error(f.is); expect(f.t.soil).toMatchObject({ wet: 0.5, crop: 'potato', grown: 6 }); tended(p.soil!, f.t.soil!); expect(p.soil!.grown).toBe(6.3); tended(p.soil!, soilOf(null)); expect(p.soil!.crop).toBeNull();
  });
  it('stands under the open sky, where it is flat enough', () => {
    const w = (roof: number, slope = 0): Around => ({ cast: () => ({ at: { x: 0, y: 0, z: -2 }, distance: 2.5, what: 'ground', normal: { x: 0, y: 1, z: 0 } }) as never, floor: (x) => x * slope, top: () => 0, push: () => null, over: () => roof, doors: () => [], wet: () => false }), eye = { x: 0, y: 1.6, z: 0 }, d = { x: 0, y: -0.62, z: -0.78 }, see = (a: Around) => spotFor('planter_box', eye, d, 0, true, a, [], { x: 0, y: 0, z: 0 })!.no;
    expect(see(w(Infinity))).toBeNull(); expect(see(w(3))).toContain('open sky'); expect(see(w(Infinity, 0.6))).toContain('level');
  });
});
describe('seeds and food', () => {
  it('have a pack item each, and food is found but crops are not', () => {
    const p = new Pockets(), found = new Set<string>();
    for (let i = 0; i < 20000; i++) for (const s of [...p.of(p.life()), ...p.in('tools')]) found.add(ITEMS[s.id].kind);
    expect(found.has('seeds')).toBe(true); expect(found.has('crop')).toBe(false);
    for (const c of CROP_IDS) { expect(ITEMS[c].kind).toBe('crop'); expect(ITEMS[seedOf(c)].kind).toBe('seeds'); expect(eaten(c)).toBe(c !== 'nettle' && c !== 'yarrow'); } expect(eaten('bandage')).toBe(false);
  });
  it('are eaten when you are hungry and not badly hurt, and the pack knows its room', () => {
    const k = new Pack(); k.add({ id: 'bandage', n: 1 }); k.add({ id: 'carrot', n: 4 }); k.add({ id: 'carrotSeed', n: 1 });
    expect(k.useful({ health: 95, food: 60, water: 100 })).toBe('carrot'); expect(k.useful({ health: 50, food: 60, water: 100 })).toBe('bandage'); expect(k.useful({ health: 100, food: 99, water: 99 })).toBeNull(); expect(k.seeds()).toEqual(['carrot']); expect(k.room('carrot')).toBe(4 + 8 * (PLACES - 3));
    for (let i = 0; i < PLACES; i++) k.add({ id: 'bat', n: 1 }); expect(k.room('carrot')).toBe(4); expect(k.room('corn')).toBe(0);
  });
});
const read = (f: string) => { const b = gunzipSync(readFileSync(`public/assets/map/${f}.dat`)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const g: HeightGrid = { grid: 2049, size: 1600, cell: 1600 / 2048, h: unpack(read('land'), 2049, 0.02, -100) }, land = (x: number, z: number) => sampleHeight(g, x, z);
describe('the yards', () => {
  const yards = newYards(), junk = CLUTTER.items.filter((i) => i.kind !== 'paper');
  it('are on open, nearly level ground, clear of houses, roads, paths and junk, near a house', () => {
    for (const y of yards) {
      expect(Math.min(...PLOTS.map((q) => sdPolygon(y, q.p)))).toBeLessThan(8);
      for (const b of y.beds) for (const p of corners(b)) {
        expect(Math.min(...PLOTS.map((q) => sdPolygon(p, q.p)))).toBeGreaterThan(1); expect(street(p, CONCRETE.roads as Road[]).d).toBeGreaterThan(1.5);
        for (const i of junk) expect(sdPolygon(p, i.points)).toBeGreaterThan(0.8);
        expect(Math.abs(land(p.x, p.z) - land(b.x, b.z))).toBeLessThan(0.2);
      }
    }
  });
  it('can be walked through and reached, one box at a time', () => {
    for (const y of yards) {
      const top = climbs(y.beds.map((b) => bedSolid(b, land))); expect(APART - BOX).toBeGreaterThan(0.8); expect(top.push(y.x, y.z, 0.32, land(y.x, y.z))).toBeNull();
      for (const b of y.beds) for (const a of [0, 1, 2, 3].map((k) => b.yaw + (k * Math.PI) / 2)) { const at = { x: b.x + Math.sin(a) * 0.95, z: b.z + Math.cos(a) * 0.95 }; expect(bedBy(yards, { ...at, yaw: a })).toBe(b); }
    }
    expect(bedBy(yards, { x: 0, z: 0, yaw: 0 })).toBeNull();
  });
  it('have something ripe to start with', () => { expect(yards.flatMap((y) => y.beds).filter((b) => jobAt(b) === 'pick').length).toBe(3); });
  it('have their files', () => { for (const f of ['corn.glb', 'roots.glb', 'greens.glb', 'planter.glb', 'watering-can.glb', 'tomato.bin', 'sounds/plant.mp3', 'sounds/pick.mp3', 'sounds/water.mp3']) expect(existsSync(`public/assets/garden/${f}`), f).toBe(true); });
});
