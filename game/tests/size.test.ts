import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { baitsOf } from '../src/camp/bait';
import { trunksOf } from '../src/camp/felling';
import { scatterAll, scatterTile } from '../src/land/plants/scatter';
import { hash, hashNumbers } from '../src/land/util/hash';
import { computeBiomes, computeCover } from '../src/land/valley/generate/biomes';
import { firstOf, generateTogether, generateValley, plantShare, type Share } from '../src/land/valley/generate';
import { loadReal } from '../src/land/valley/real';
import { SAMPLE, TILE_SIZE, gridOf, tileDice, tileStart, tilesOf, type Layout, type ValleyData } from '../src/land/valley/types';
import { createValley, type Valley } from '../src/land/valley/valley';
import { restore } from '../src/save/save';
import { AREA as CONCRETE } from '../src/world/concrete';
import { FURTHEST, GATES, TOWNS, halfOf, type PlaceId } from '../src/world/places';
import { AREA as ROCKPORT } from '../src/world/rockport';
import { Route } from '../src/zombie/route';

const PLACES = Object.keys(TOWNS) as PlaceId[], AREAS = { concrete: CONCRETE, rockport: ROCKPORT }, BIG = 43 * TILE_SIZE;
describe('how big a place is', () => {
  it('is written down once, and its land has that size', () => {
    for (const id of PLACES) { expect(AREAS[id].layout.size).toBe(TOWNS[id].size); expect(tilesOf(TOWNS[id].size) % 2).toBe(1); expect(tilesOf(TOWNS[id].size) * TILE_SIZE).toBe(TOWNS[id].size); expect(halfOf(id)).toBeLessThanOrEqual(FURTHEST); for (const g of GATES[id]) expect(Math.max(Math.abs(g.x), Math.abs(g.z))).toBeGreaterThan(halfOf(id) - 14); }
  });
  it('can grow, and every height and tile of before is where it was, under its old number', () => {
    expect(gridOf(1600)).toBe(2049); expect([tilesOf(1600), tileStart(1600, 0), tileDice(1600, 0), tileDice(1600, 24)]).toEqual([25, -800, 0, 24]);
    const more = (gridOf(BIG) - gridOf(1600)) / 2; expect(more % 2).toBe(0); expect((gridOf(BIG) - 1) * SAMPLE).toBeGreaterThanOrEqual(BIG); // whole samples on each side, and whole ones of the maps too
    for (let t = 0; t < tilesOf(BIG); t++) { const n = tileDice(BIG, t); expect(tileStart(BIG, t)).toBe(-800 + n * TILE_SIZE); } expect([tileDice(BIG, 0), tileDice(BIG, 9), tileDice(BIG, 42)]).toEqual([-9, 0, 33]);
  });
  it('makes no difference to what grows on a spot', () => {
    const land = (size: number) => ({ size, isWater: () => false, coverAt: () => 0, normalAt: (x: number, z: number) => ({ x: Math.sin(x / 40) * 0.1, y: 0.99, z: Math.sin(z / 30) * 0.1 }), biomeAt: (x: number) => ({ forest: 0.5 + 0.5 * Math.sin(x / 70), meadow: 0.3, rock: 0, shore: 0, beach: 0 }), moistureAt: () => 0.2, waterDepthAt: () => 0, heightAt: (x: number, z: number) => 9 + Math.sin(x / 50) + Math.cos(z / 60), firAt: () => 0.5 }) as unknown as Valley;
    let many = 0; for (const [tx, tz] of [[0, 0], [24, 24], [7, 13], [12, 0]]) { const was = scatterTile(land(1600), tx, tz, 98237).plants, now = scatterTile(land(BIG), tx + 9, tz + 9, 98237).plants; many += was.kind.length; expect(now).toEqual(was); }
    expect(many).toBeGreaterThan(200); expect(scatterTile(land(BIG), 8, 9, 98237).plants).not.toEqual(scatterTile(land(BIG), 9, 9, 98237).plants);
  });
});

describe('planting by three at once', () => {
  it('gives the very same land as one alone, and everybody has something to do', async () => {
    const size = 13 * TILE_SIZE, inner = 5 * TILE_SIZE, grid = gridOf(size), m = (grid - 1) / 2 + 1, cell = ((grid - 1) * SAMPLE) / (grid - 1); expect((grid - gridOf(inner)) % 4).toBe(0);
    const layout: Layout = { seed: 7, size, floor: 0, rim: 0, base: 'meadow', ridges: [], areas: [], viewpoints: [], lake: { outline: [], depth: 0, level: 0 }, river: { points: [], width0: 0, width1: 0, depth: 0 }, real: { base: '', version: 1, river: [], inner }, roads: [{ kind: 'paved', half: 3, points: [{ x: -400, z: 20 }, { x: 380, z: -30 }] }] as Layout['roads'], clear: [[{ x: 10, z: 30 }, { x: 40, z: 30 }, { x: 40, z: 60 }, { x: 10, z: 60 }]], overgrown: { age: 1, kept: [] } };
    const real = () => ({ g: { grid, cell, size: (grid - 1) * cell, h: Float32Array.from({ length: grid * grid }, (_, i) => 20 + 6 * Math.sin((i % grid) / 40) + 5 * Math.cos(i / grid / 55)) }, water: { mapGrid: m, level: new Float32Array(m * m).fill(NaN), flow: new Float32Array(m * m * 2), kind: new Uint8Array(m * m) }, river: [], woods: Uint8Array.from({ length: m * m }, (_, i) => ((i % m) * 3) % 256), firs: new Uint8Array(m * m).fill(90) });
    const shares: Share[] = [], alone = generateValley(layout, { real: real() }), together = await generateTogether(layout, { real: real() }, async (s) => { shares.push(s); return plantShare(structuredClone(s)); });
    expect(shares).toHaveLength(2); for (const s of shares) expect(plantShare(s).length).toBeGreaterThan(20); expect(together.tiles).toHaveLength(169); expect(alone.tiles.reduce((n, t) => n + t.plants.kind.length, 0)).toBeGreaterThan(500);
    expect(together).toEqual(alone);
  });
});

/** What the real land and nothing else on it grew on Dec 31, 2026, before Concrete got bigger (heights in whole millimetres): streets and houses may change, this may not. If a kind of plant or the way they are scattered changes on purpose, write down the new ones and raise GENERATOR_VERSION. */
const GREW: Record<PlaceId, { height: string; tiles: string }> = { concrete: { height: '80bf33bf', tiles: '1a1258e9' }, rockport: { height: 'bcc01f9f', tiles: '3e30343f' } };
describe('the land there was before', () => {
  globalThis.fetch = (async (u: string) => new Response(readFileSync(`public${u}`))) as unknown as typeof fetch;
  for (const id of PLACES) it(`stands as it stood in ${TOWNS[id].name}, and the same grows on it, up to the old edge`, async () => {
    const { real } = AREAS[id].layout, bare: Layout = { seed: AREAS[id].layout.seed, size: TOWNS[id].size, floor: 0, rim: 0, base: 'meadow', unmown: true, ridges: [], areas: [], viewpoints: [], lake: { outline: [], depth: 0, level: 0 }, river: { points: [], width0: 0, width1: 0, depth: 0 } };
    const land = await loadReal(real!.base, real!.river, bare.size, real!.inner), on = ({ g, water, woods, firs }: Pick<typeof land, 'g' | 'water' | 'woods'> & { firs?: Uint8Array }) => createValley({ size: g.size, grid: g.grid, height: g.h, water, firs, river: land.river, biomes: computeBiomes(g, water, bare, woods), cover: computeCover(water, bare, g.size), tiles: [] } as unknown as ValleyData);
    const valley = on(land), first = real!.inner ? on(firstOf(land.g, land.water, land.woods, land.firs, real!.inner)) : null, tiles: string[] = [], heights: number[] = [], off = -tileDice(bare.size, 0), n = tilesOf(bare.size);
    const all = scatterAll(valley, bare, first, (tx, tz) => { const k = (tz - off) * 25 + tx - off; return tx >= off && tz >= off && tx < off + 25 && tz < off + 25 && k % 7 === 0; }); // as the game does it, and only some of them
    for (const { tx, tz, plants: { kind, variant, data } } of all) { expect(tx).toBeLessThan(n); tiles.push(`${(tz - off) * 25 + tx - off} ${hashNumbers(kind)} ${hashNumbers(variant)} ${hashNumbers(data)}`); }
    for (let z = -790; z <= 790; z += 10) for (let x = -790; x <= 790; x += 10) heights.push(Math.round(valley.heightAt(x, z) * 1000));
    expect(tiles).toHaveLength(90); expect({ height: hashNumbers(heights), tiles: hash(tiles) }).toEqual(GREW[id]);
  });
});

describe('what is far out', () => {
  const base = { v: 1, hours: 100, home: { x: 1, z: 2, yaw: 0 } }, out = halfOf('rockport') + 5;
  it('stays in a save if the land goes that far, and not if it does not', () => {
    const roll = (x: number) => ({ x, y: 4, z: 0, yaw: 0 }), kept = restore({ ...base, place: 'rockport', rolls: [roll(out - 10), roll(out)], away: { concrete: { hours: 50, rolls: [roll(halfOf('concrete') - 5), roll(halfOf('concrete') + 5)] } } })!;
    expect(kept.rolls.map((r) => r.x)).toEqual([out - 10]); expect(kept.away.concrete!.rolls.map((r) => r.x)).toEqual([halfOf('concrete') - 5]);
    expect(restore({ ...base, place: 'rockport', home: { x: out, z: 0, yaw: 0 } })).toBeNull();
    const bait = { x: 1200, y: 2, z: 0, left: 2 }, tree = { x: 1200, z: -3, way: 1, logs: 2, branches: 1 }; expect(baitsOf([bait], 1376)).toEqual([bait]); expect(baitsOf([bait], 800)).toEqual([]); expect(trunksOf([tree], 1376)).toEqual([tree]);
  });
  it('can be walked to by the dead, and only the ground somebody came to is kept in mind', () => {
    let asked = 0; const wall = (x: number, z: number) => { asked++; return Math.abs(x + 1240) < 0.6 && Math.abs(z - 900) < 6; }, r = new Route(wall), you = { x: -1236, z: 900 }, me = { x: -1244, z: 900 };
    for (let i = 0; i < 60; i++) r.update(you); const step = r.step(me)!; expect(step).not.toBeNull(); expect(r.clear(me, you)).toBe(false); expect(r.free(-1240, 900)).toBe(false); expect(r.free(-1240, 910)).toBe(true); const way = r.path(me, you)!; expect(Math.max(...way.map((p) => Math.abs(p.z - 900)))).toBeGreaterThan(5.5); expect(way.at(-1)).toEqual(you);
    const was = asked; r.free(-1240, 900); expect(asked).toBe(was); r.forget(-1240, 900, 2); r.free(-1240, 900); expect(asked).toBe(was + 1); expect(r.free(1e7, 0)).toBe(false);
  });
});
