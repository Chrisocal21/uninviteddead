import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { ALL, AREAS, BUILT, FARS, NEXT, PITCH, REGION, glide, kept, over, roadEnds, slid, tall, type View } from '../src/menu/region';
import { CONCRETE } from '../src/world/concrete';
const at: View = { x: 0, z: 0, far: 2000, yaw: 0, pitch: 0.9 };
describe('the territory on the map', () => {
  it('has every area on the land, each with a middle of its own', () => { for (const a of AREAS) { expect(a.x - a.r).toBeGreaterThan(REGION.west); expect(a.x + a.r).toBeLessThan(REGION.east); expect(a.z - a.r).toBeGreaterThan(REGION.north); expect(a.z + a.r).toBeLessThan(REGION.south); expect(a.what).toBeTruthy(); for (const b of AREAS) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(Math.min(a.r, b.r)); } });
  it('starts from what is built, and closes the road at the edge of every other area', () => { expect(AREAS[0]).toMatchObject({ x: 0, z: 0, r: NEXT / 2 }); expect(NEXT).toBeGreaterThan(BUILT); expect(AREAS.filter((a) => a.open).map((a) => a.name)).toEqual(["Barlow's Crossing"]); for (const a of AREAS.slice(1)) if (a.open) expect(a.gate).toBeUndefined(); else expect(Math.abs(Math.hypot(a.gate![0] - a.x, a.gate![1] - a.z) - a.r)).toBeLessThan(300); });
  it('has a file of heights the size it says', () => { expect(gunzipSync(readFileSync('public/assets/map/region.dat')).length).toBe(REGION.grid[0] * REGION.grid[1] * 2); });
  it('knows where the roads leave the land you can walk', () => { const ends = roadEnds(CONCRETE.roads!, CONCRETE.size); expect(ends.length).toBeGreaterThan(1); for (const [x, z] of ends) expect(Math.max(Math.abs(x), Math.abs(z))).toBeGreaterThan(CONCRETE.size / 2 - 20); });
});
describe('looking at the map', () => {
  it('stays over the land, and within its zoom and tilt', () => { const v = kept({ x: 9e9, z: -9e9, far: 1, yaw: 9, pitch: 9 }); expect(v).toEqual({ x: REGION.east, z: REGION.north, far: FARS[0], yaw: 9, pitch: PITCH[1] }); expect(kept(ALL)).toEqual(ALL); for (const a of AREAS) expect(kept(over(a))).toEqual(over(a)); });
  it('slides the way you see it, however it is turned', () => { expect(slid(at, 0.1, 0).x).toBeGreaterThan(0); expect(slid(at, 0, 0.1).z).toBeGreaterThan(0); const q = slid({ ...at, yaw: Math.PI / 2 }, 0.1, 0); expect(q.x).toBeCloseTo(0); expect(q.z).toBeLessThan(0); });
  it('glides there, turning the short way', () => { const b = { x: 100, z: -50, far: 90000, yaw: -3, pitch: 0.5 }; const m = glide({ ...at, yaw: 3 }, b, 0.5); expect(Math.abs(m.yaw)).toBeGreaterThan(3); expect(m.far).toBeCloseTo(Math.sqrt(2000 * 90000)); const e = glide(at, b, 1); expect(e.x).toBe(100); expect(e.far).toBeCloseTo(90000); });
  it('draws true heights up close and taller ones from far away', () => { expect(tall(2000)).toBe(1); expect(tall(20000)).toBeGreaterThan(1); expect(tall(170000)).toBeCloseTo(2.1); });
});
