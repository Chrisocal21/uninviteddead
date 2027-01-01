import { describe, expect, it } from 'vitest';
import { TILE_SIZE, TRUNK_STRIDE, tilesOf, type ValleyData } from '../src/land/valley/types';
import { createValley } from '../src/land/valley/valley';
import { Route } from '../src/zombie/route';

const TILES = tilesOf(1600);
/** A flat, dry land with trunks all over it, filed by tile as the land's maker does. */
function woods(n: number) {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, all: number[][] = Array.from({ length: TILES * TILES }, () => []);
  for (let i = 0; i < n; i++) { const x = (rnd() - 0.5) * 1596, z = (rnd() - 0.5) * 1596, t = (v: number) => Math.min(TILES - 1, Math.floor((v + 800) / TILE_SIZE)); all[t(z) * TILES + t(x)].push(x, z, rnd() < 0.1 ? 1 + rnd() * 2.8 : 0.1 + rnd() * 0.5, rnd() < 0.8 ? Infinity : rnd() * 3); }
  const tiles = all.map((k, i) => ({ tx: i % TILES, tz: Math.floor(i / TILES), trunks: Float32Array.from(k) }));
  const d = { size: 1600, grid: 2, height: new Float32Array(4), river: [], tiles, cover: new Uint8Array(4), biomes: new Uint8Array(24), water: { mapGrid: 2, kind: new Uint8Array(4), level: new Float32Array(4).fill(NaN), flow: new Float32Array(8) } } as unknown as ValleyData;
  const slow = (x: number, z: number, r: number) => tiles.flatMap(({ trunks: k }) => { const out: string[] = []; for (let i = 0; i < k.length; i += TRUNK_STRIDE) if (Math.hypot(k[i] - x, k[i + 1] - z) <= r + k[i + 2]) out.push(`${k[i]} ${k[i + 1]} ${k[i + 3]}`); return out; }).sort();
  return { tiles, valley: createValley(d), slow, rnd };
}
describe('the trunks near a spot', () => {
  const { tiles, valley, slow, rnd } = woods(20000), quick = (x: number, z: number, r: number) => valley.trunksNear(x, z, r).map((t) => `${t.x} ${t.z} ${t.top}`).sort();
  it('are the same as when you look at every one of them, each only once', () => { for (let i = 0; i < 300; i++) { const x = (rnd() - 0.5) * 1610, z = (rnd() - 0.5) * 1610, r = [0, 0.3, 1.5, 5, 30][i % 5]; expect(quick(x, z, r)).toEqual(slow(x, z, r)); } });
  it('know when one was cut down', () => {
    const k = tiles.find((t) => t.trunks.length > 8)!.trunks, x = k[0], z = k[1]; expect(valley.trunksNear(x, z, 0).length).toBeGreaterThan(0);
    k[3] = 0.4; expect(valley.trunksNear(x, z, 0).some((t) => t.x === x && Math.abs(t.top - 0.4) < 1e-6)).toBe(true); k[0] = k[1] = 1e6; expect(valley.trunksNear(x, z, 0).some((t) => t.x === x)).toBe(false);
  });
});
it('ways are found a little at a time, and come out the same', () => {
  let asked = 0; const wall = (x: number, z: number) => { asked++; return Math.abs(x) < 0.6 && Math.abs(z) < 20 && Math.abs(z - 8) > 0.7; }, a = new Route(wall), b = new Route(wall), you = { x: 5, z: 0 }, me = { x: -5, z: 0 };
  for (let i = 0; i < 60; i++) a.update(you);
  for (let i = 0; i < 300; i++) { const was = asked; b.update(you, 250); expect(asked - was).toBeLessThanOrEqual(253); }
  expect(b.step(me)).toEqual(a.step(me)); expect(b.step(me)).not.toBeNull();
});
