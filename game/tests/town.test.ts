import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { sampleHeight, type HeightGrid } from '../src/land/valley/generate/shape';
import { toSegment } from '../src/land/valley/generate/places';
import { sdPolygon } from '../src/land/valley/geom';
import { unpack } from '../src/land/valley/real';
import { Walker, type Ground } from '../src/player/walker';
import { CONCRETE, PLOTS, SHOP_AT, SHOP_SIDE } from '../src/world/concrete';
import { ears } from '../src/world/fronts';
import { along, grown } from '../src/world/plots';
import { shopOf } from '../src/world/shop';
import { walls } from '../src/world/solid';

const b = gunzipSync(readFileSync('public/assets/map/land.dat'));
const g: HeightGrid = { grid: 2049, size: 1600, cell: 1600 / 2048, h: unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, 2049, 0.02, -100) };
const land = (x: number, z: number) => sampleHeight(g, x, z), size = (p: { x: number; z: number }[]) => Math.abs(p.reduce((s, a, i) => { const c = p[(i + 1) % p.length]; return s + a.x * c.z - c.x * a.z; }, 0) / 2);

describe('the town', () => {
  it('has every door on a wall, with outdoors in front of it', () => {
    for (const q of PLOTS) { const s = q.sides[q.front]; expect(q.door).toBeGreaterThan(0.5); expect(q.door).toBeLessThan(s.L - 0.5); expect(sdPolygon(along(s, q.door, 0.5), q.p)).toBeGreaterThan(0.3); }
  });
  it('covers every outline with a roof', () => {
    for (const q of PLOTS) expect(ears(q.p).reduce((s, t) => s + size(t.map((i) => q.p[i])), 0)).toBeCloseTo(size(q.p), 0);
  });
  it('moves an outline out by the distance asked', () => {
    expect(size(grown([{ x: 0, z: 0 }, { x: 0, z: 4 }, { x: 6, z: 4 }, { x: 6, z: 0 }], 1)!)).toBeCloseTo(48);
  });
  it('has pavement between most shops and their street', () => {
    let near = 0, paved = 0;
    for (const q of PLOTS) if (q.kind === 'shop' || q.kind === 'public') {
      const p = along(q.sides[q.front], q.door, 1); near++;
      if (CONCRETE.walks!.some((w) => (w.solid ? sdPolygon(p, w.points) : Math.min(...w.points.slice(1).map((c, i) => toSegment(p.x, p.z, w.points[i], c).d))) < w.half)) paved++;
    }
    expect(near).toBeGreaterThan(50); expect(paved).toBe(near);
  });
});

describe('the shop', () => {
  const shop = shopOf(PLOTS[SHOP_AT], SHOP_SIDE, land), push = walls(shop.blocks.filter((k) => k.y0 < 1.6).map(shop.outline));
  const ground: Ground = { heightAt: (x, z) => Math.max(land(x, z), shop.floorAt(x, z)), waterDepthAt: () => 0, trunksNear: () => [], inside: () => true, wallPush: push, roofAt: shop.roofAt };
  /** Walk to a spot in the shop's own frame. */
  const walk = (w: Walker, x: number, d: number) => { const to = shop.at(x, d); for (let i = 0; i < 600 && Math.hypot(to.x - w.x, to.z - w.z) > 0.15; i++) { w.yaw = Math.atan2(-(to.x - w.x), -(to.z - w.z)); w.update(1 / 60, { forward: 1, strafe: 0, run: false, crouch: false, jump: false }); } return Math.hypot(to.x - w.x, to.z - w.z); };
  it('lets you in at the front, through to the back room, and out at the back', () => {
    const w = new Walker(ground), start = shop.at(shop.W / 2, -4);
    w.place(start.x, start.z, 0);
    for (const [x, d] of [[shop.W / 2, 1.5], [shop.W / 2, 16.9], [shop.W - 1.95, 16.9], [shop.W - 1.95, 19.2], [1.7, shop.D - 2.4], [1.7, shop.D + 2]]) expect(walk(w, x, d), `${x}, ${d}`).toBeLessThan(0.2);
  });
  it('has a floor over all the ground under it, and walls you cannot walk through', () => {
    for (let x = 0.1; x < shop.W; x += 0.4) for (let d = 0.1; d < shop.D; d += 0.4) { const p = shop.at(x, d); expect(shop.floor).toBeGreaterThan(land(p.x, p.z)); }
    const w = new Walker(ground), start = shop.at(-3, 8);
    w.place(start.x, start.z, 0);
    expect(walk(w, 3.5, 8)).toBeGreaterThan(3);
  });
});
