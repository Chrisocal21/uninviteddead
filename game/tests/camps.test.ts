import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { sampleHeight, type HeightGrid } from '../src/land/valley/generate/shape';
import { sdPolygon } from '../src/land/valley/geom';
import { unpack } from '../src/land/valley/real';
import type { Road } from '../src/land/valley/types';
import { CAMPS, CLEARED, campSolids, chestBy, inCamp } from '../src/world/camps';
import { climbs } from '../src/world/climbs';
import { CONCRETE, PLOTS } from '../src/world/concrete';
import { street } from '../src/world/plots';

const read = (f: string) => { const b = gunzipSync(readFileSync(`public/assets/map/${f}.dat`)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const g: HeightGrid = { grid: 2049, size: 1600, cell: 1600 / 2048, h: unpack(read('land'), 2049, 0.02, -100) }, land = (x: number, z: number) => sampleHeight(g, x, z), wet = new Uint8Array(read('water')), M = 1025;
describe('the camps', () => {
  it('hang the pot over the middle of the fire, and the tripod stands round it', () => { // the hook and the feet as they are in the model
    const hung = CAMPS.flatMap((c) => c.parts.filter((p) => p.what === 'cooking_tripod')); expect(hung.length).toBeGreaterThan(0); for (const p of hung) { const at = (x: number, z: number) => ({ x: p.x + x * Math.cos(p.yaw) + z * Math.sin(p.yaw), z: p.z - x * Math.sin(p.yaw) + z * Math.cos(p.yaw) }), hook = at(-0.18, 0); expect(Math.hypot(hook.x, hook.z)).toBeLessThan(0.01); for (const [x, z] of [[-0.444, -0.526], [-0.443, 0.531], [0.454, -0.009]]) { const f = at(x, z); expect(Math.hypot(f.x, f.z)).toBeGreaterThan(0.55); } }
  });
  it('are on flat dry ground in the woods, off the roads and away from houses', () => {
    for (const c of CAMPS) {
      const h: number[] = [];
      for (let a = 0; a < 6.28; a += 0.4) for (let r = 0; r <= CLEARED; r += 1) { const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; h.push(land(x, z)); expect(wet[Math.round(((z + 800) / 1600) * (M - 1)) * M + Math.round(((x + 800) / 1600) * (M - 1))]).toBe(0); }
      expect(Math.max(...h) - Math.min(...h)).toBeLessThan(0.8); expect(street(c, CONCRETE.roads as Road[]).d).toBeGreaterThan(CLEARED);
      for (const q of PLOTS) expect(sdPolygon(c, q.p)).toBeGreaterThan(15);
    }
  });
  it('have everything inside the clearing, apart, with room to walk between', () => {
    for (const c of CAMPS) {
      const all = campSolids(c, land);
      for (const [i, a] of all.entries()) { for (const p of a.points) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeLessThan(CLEARED); for (const b of all.slice(i + 1)) for (const p of a.points) expect(sdPolygon(p, b.points)).toBeGreaterThan(0.4); }
      const top = climbs(all), chest = c.parts.find((p) => p.what === 'storage_chest')!, front = inCamp(c, chest.x + Math.sin(chest.yaw) * 0.8, chest.z + Math.cos(chest.yaw) * 0.8), at = inCamp(c, chest.x, chest.z);
      expect(top.push(front.x, front.z, 0.32, land(front.x, front.z))).toBeNull();
      const yaw = Math.atan2(-(at.x - front.x), -(at.z - front.z)); expect(chestBy({ ...front, yaw })?.camp).toBe(c); expect(chestBy({ ...front, yaw: yaw + Math.PI })).toBeNull();
    }
    expect(chestBy({ x: 0, z: 0, yaw: 0 })).toBeNull();
  });
  it('have a model file for every part that is not drawn in code', () => { for (const p of CAMPS.flatMap((c) => c.parts)) if (p.what !== 'log' && p.what !== 'tarp') expect(existsSync(`public/assets/props/${p.what}.glb`), p.what).toBe(true); });
});
