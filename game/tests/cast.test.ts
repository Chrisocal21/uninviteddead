import { describe, expect, it } from 'vitest';
import { cast, type Solid, type Vec, type World } from '../src/gun/cast';
import { townHouse } from '../src/build/house';
import { solidsOf } from '../src/build/stand';
import { mulberry32 } from '../src/land/util/rng';
import { KIT, PLOTS } from '../src/world/concrete';

const town: Solid[] = [...PLOTS.filter((_, i) => !KIT.includes(i)).map((q) => ({ points: q.p, y0: q.low, y1: q.top })), ...KIT.flatMap((i) => townHouse(PLOTS[i]).pieces.flatMap(solidsOf))];
const world = (solids: Solid[]): World => ({ solids, heightAt: () => -Infinity, trunksNear: () => [] });
/** The slow way: every solid on its own, the nearest of them all, the first listed when two are as near. */
const slowly = (o: Vec, d: Vec, range: number) => { let best: ReturnType<typeof cast> = null; for (const s of town) { const h = cast(o, d, range, world([s])); if (h && (!best || h.distance < best.distance)) best = h; } return best; };

describe('a line through the town', () => {
  it('meets the very same thing as when every wall in town is looked at', () => {
    const rnd = mulberry32(7), w = world(town); let hits = 0;
    for (let i = 0; i < 1500; i++) {
      const q = PLOTS[Math.floor(rnd() * PLOTS.length)], o = { x: q.p[0].x + (rnd() - 0.5) * 40, y: q.low + rnd() * 5, z: q.p[0].z + (rnd() - 0.5) * 40 }, a = i % 10 ? rnd() * Math.PI * 2 : (Math.floor(rnd() * 4) * Math.PI) / 2, up = (rnd() - 0.5) * 0.4, d = i % 10 ? { x: Math.cos(a) * Math.cos(up), y: Math.sin(up), z: Math.sin(a) * Math.cos(up) } : { x: Math.round(Math.cos(a)), y: 0, z: Math.round(Math.sin(a)) }, range = 5 + rnd() * 200, got = cast(o, d, range, w);
      expect(got).toEqual(slowly(o, d, range)); hits += Number(got !== null);
    }
    expect(hits).toBeGreaterThan(500);
  });
  it('knows a truck, where a shot leaves no mark, from the wall behind it', () => {
    const slab = (z: number, y1: number, clean?: boolean): Solid => ({ points: [{ x: -2, z }, { x: 2, z }, { x: 2, z: z + 1 }, { x: -2, z: z + 1 }], y0: 0, y1, clean }), w = world([slab(5, 1.4, true), slab(9, 3)]), at = (y: number) => cast({ x: 0, y, z: 0 }, { x: 0, y: 0, z: 1 }, 40, w)!;
    expect(at(1)).toMatchObject({ distance: 5, clean: true }); expect(at(2).distance).toBe(9); expect(at(2).clean).toBeUndefined();
  });
  it('sees a new list as soon as there is one', () => { const wall = (z: number): Solid => ({ points: [{ x: -9, z }, { x: 9, z }, { x: 9, z: z + 0.2 }, { x: -9, z: z + 0.2 }], y0: 0, y1: 3 }), many = Array.from({ length: 80 }, (_, i) => wall(50 + i)), w = world(many), o = { x: 0, y: 1, z: 0 }, d = { x: 0, y: 0, z: 1 }; expect(cast(o, d, 200, w)!.distance).toBeCloseTo(50); w.solids = [...many, wall(20)]; expect(cast(o, d, 200, w)!.distance).toBeCloseTo(20); });
});
