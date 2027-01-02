import { describe, expect, it } from 'vitest';
import { sdPolygon } from '../src/land/valley/geom';
import { AREA } from '../src/world/concrete';
import { Leaving, STORE, heard, wayOut, wayOutOf } from '../src/world/cars/leaving';
import { BLOCKS, doorAt } from '../src/world/groundwork';
import { MARKET, marketSolids, marketOf } from '../src/world/market';
import { street } from '../src/world/plots';

const roads = AREA.layout.roads!, out = wayOut(...wayOutOf(roads)), things = AREA.clutter.items.filter((i) => i.kind !== 'paper'), run = (dt: number, people: { x: number; z: number }[] = []) => { const c = new Leaving(out), all: { x: number; z: number; yaw: number; v: number }[] = []; let t = 0; for (; t < 300 && !c.over; t += dt) { c.update(dt, people); all.push({ ...c.pose, v: c.speed }); } return { c, all, t }; };
describe('the new start spot at the grocery store', () => {
  it('is on free ground in front of the door, for two', () => { const b = BLOCKS.find((v) => v.n === 30)!, d = doorAt(b); expect(Math.hypot(STORE.x - d.x, STORE.z - d.z)).toBeLessThan(10); for (const p of [STORE, { x: STORE.x + Math.cos(STORE.yaw) * 1.7, z: STORE.z - Math.sin(STORE.yaw) * 1.7 }]) for (const i of things) expect(Math.hypot(i.x - p.x, i.z - p.z)).toBeGreaterThan(3); });
  it('has nothing in the way', () => {
    const { all, t, c } = run(1 / 30); expect(c.over).toBe(true); expect(t).toBeGreaterThan(45); expect(t).toBeLessThan(120);
    for (const p of all) { if (p.x > -1248) expect(street(p, roads).d, `${p.x} ${p.z}`).toBeLessThan(-0.4); for (const i of things) if (Math.abs(i.x - p.x) < 8 && Math.abs(i.z - p.z) < 8) expect(sdPolygon(p, i.points), `${i.kind} ${i.x} ${i.z}`).toBeGreaterThan(1.15); }
    const stalls = marketSolids(marketOf([]), () => 10).solids; for (const p of all) for (const s of stalls) if (s.y0 < 12 && Math.abs(s.points[0].x - p.x) < 8 && Math.abs(s.points[0].z - p.z) < 8) expect(sdPolygon(p, s.points)).toBeGreaterThan(1.15); expect(MARKET.tables.length).toBeGreaterThan(20);
  });
  it('is steady', () => { const { all } = run(1 / 30); for (let i = 1; i < all.length; i++) { const a = all[i - 1], b = all[i], turn = Math.abs(Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw))); expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(1); expect(turn).toBeLessThan(0.05); } expect(Math.max(...all.map((p) => p.v))).toBeGreaterThan(20); expect(Math.max(...all.filter((p) => p.x < -1160 && p.z > 445).map((p) => p.v))).toBeLessThan(11); });
  it('leaves everybody alone', () => { const c = new Leaving(out), p = c.pose, me = { x: p.x + 4, z: p.z }; for (let i = 0; i < 300; i++) c.update(1 / 30, [me]); expect(c.gone).toBeLessThan(0.1); for (let i = 0; i < 300; i++) c.update(1 / 30, []); expect(c.gone).toBeGreaterThan(20); expect(new Leaving(out).push({ x: p.x, z: p.z + 0.5 }, 0.35)!.z).toBeGreaterThan(p.z + 1.2); expect(new Leaving(out).push(STORE, 0.35)).toBeNull(); });
  it('fades', () => { expect(heard(3)).toBeGreaterThan(0.95); expect(heard(120)).toBeLessThan(0.3); expect(heard(120)).toBeGreaterThan(0.05); expect(heard(300)).toBe(0); });
});
