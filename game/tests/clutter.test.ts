import { describe, expect, it } from 'vitest';
import { sdPolygon } from '../src/land/valley/geom';
import type { Road } from '../src/land/valley/types';
import { MODELS, type ModelName } from '../src/world/cars/models';
import { CARS, carSpots, isCar, solidOf } from '../src/world/clutter';
import { climbs } from '../src/world/climbs';
import { cast, type Solid } from '../src/gun/cast';
import { AREA, CLUTTER, CONCRETE, OPEN, PLOTS } from '../src/world/concrete';
import { along, street } from '../src/world/plots';

const { items, wires } = CLUTTER, solid = items.filter((i) => i.kind !== 'paper'), roads = CONCRETE.roads as Road[], count = (k: string) => items.filter((i) => i.kind === k).length;
describe('what is left in the streets', () => {
  it('is some of everything, and not too much', () => {
    for (const k of ['bin', 'bags', 'dumpster', 'pallets', 'bench', 'mailbox', 'fence', 'pole', 'paper', ...CARS]) expect(count(k), k).toBeGreaterThan(3);
    const was = items.slice(0, AREA.first!.items), cars = was.filter((i) => isCar(i.kind)).length; expect(cars).toBeGreaterThan(30); expect(cars).toBeLessThan(140); for (const part of [was, items.slice(was.length)]) expect(part.length).toBeLessThan(1500); /* the first square, and the land round it */ expect(wires.length).toBeGreaterThan(20);
  });
  it('is never in a building, nor in front of a door', () => {
    for (const i of solid) for (const q of PLOTS) if (Math.abs(q.p[0].x - i.x) < 90 && Math.abs(q.p[0].z - i.z) < 90) { for (const p of i.points) expect(sdPolygon(p, q.p)).toBeGreaterThan(0.1); expect(sdPolygon(along(q.sides[q.front], q.door, 1), i.points), i.kind).toBeGreaterThan(0.7); }
    expect(OPEN.length).toBeGreaterThan(5);
  });
  it('leaves room to get past: only cars on the road, and always a lane beside them', () => {
    for (const i of solid) {
      const on = street({ x: i.x, z: i.z }, roads);
      if (!isCar(i.kind)) { for (const p of i.points) expect(street(p, roads).d, i.kind).toBeGreaterThan(0); continue; }
      // straight across the road here, the widest open stretch
      const a = on.road.points, seg = a.slice(1).map((b, k) => ({ a: a[k], b })).reduce((m, s) => { const f = (q: typeof s) => { const dx = q.b.x - q.a.x, dz = q.b.z - q.a.z, t = Math.min(1, Math.max(0, ((i.x - q.a.x) * dx + (i.z - q.a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(i.x - q.a.x - dx * t, i.z - q.a.z - dz * t); }; return f(s) < f(m) ? s : m; });
      const L = Math.hypot(seg.b.x - seg.a.x, seg.b.z - seg.a.z), ux = (seg.b.x - seg.a.x) / L, uz = (seg.b.z - seg.a.z) / L, h = on.road.half;
      for (let back = -3; back <= 3; back += 0.5) {
        const m = (i.x - seg.a.x) * ux + (i.z - seg.a.z) * uz + back; let run = 0, best = 0;
        for (let s = -h; s <= h; s += 0.1) { const p = { x: seg.a.x + ux * m - uz * s, z: seg.a.z + uz * m + ux * s }; run = solid.some((o) => Math.abs(o.x - p.x) < 5 && Math.abs(o.z - p.z) < 5 && sdPolygon(p, o.points) < 0) ? 0 : run + 0.1; best = Math.max(best, run); }
        expect(best).toBeGreaterThan(2);
      }
    }
  });
  it('never puts two things on one spot', () => { expect(new Set(items.map((i) => `${i.x},${i.z}`)).size).toBe(items.length); });
  it('can be climbed: the hood first, then the roof', () => {
    const car = items.find((i) => i.kind === 'sedan')!, parts = solidOf(car, () => 0), up = climbs(parts), x = Math.cos(car.yaw), z = -Math.sin(car.yaw);
    expect(up.topAt(car.x + x * 1.8, car.z + z * 1.8, 2)).toBeCloseTo(MODELS[car.look!.model as ModelName].belt); expect(up.topAt(car.x - x * 0.4, car.z - z * 0.4, 2)).toBeCloseTo(car.high); expect(up.push(car.x, car.z, 0.3, 0)).not.toBeNull(); expect(up.push(car.x, car.z, 0.3, car.high)).toBeNull();
  });
  it('stops a bullet, near or far, and lets one by that misses', () => {
    const solids: Solid[] = items.flatMap((i) => solidOf(i, () => 0)), car = items.find((i) => i.kind === 'sedan')!, w = { solids: solids.filter((s) => Math.hypot(s.points[0].x - car.x, s.points[0].z - car.z) < 4), heightAt: () => -50, trunksNear: () => [] };
    const nx = Math.sin(car.yaw), nz = Math.cos(car.yaw), o = { x: car.x + nx * 40, y: 0.6, z: car.z + nz * 40 };
    expect(cast(o, { x: -nx, y: 0, z: -nz }, 100, w)!.distance).toBeCloseTo(40 - car.wide / 2, 0); expect(cast({ ...o, y: 3 }, { x: -nx, y: 0, z: -nz }, 100, w)).toBeNull(); expect(cast(o, { x: nx, y: 0, z: nz }, 100, w)).toBeNull();
  });
  it('can be searched: the trunk from behind, the glovebox from either front door, and nothing from the hood or turned away', () => {
    const by = carSpots(items);
    for (const car of items.filter((i) => isCar(i.kind))) {
      const c = Math.cos(car.yaw), s = Math.sin(car.yaw), from = (u: number, v: number, away = 0) => { const x = car.x + u * c + v * s, z = car.z - u * s + v * c, near = { u: Math.max(-car.long / 2, Math.min(car.long / 2, u)), v: Math.max(-car.wide / 2, Math.min(car.wide / 2, v)) }, tx = car.x + near.u * c + near.v * s, tz = car.z - near.u * s + near.v * c; return by({ x, z, yaw: Math.atan2(-(tx - x), -(tz - z)) + away }); };
      const back = from(-car.long / 2 - 0.5, 0), door = from(0.4, car.wide / 2 + 0.5);
      expect(back?.spot).toBe(car.kind === 'pickup' ? 'bed' : 'trunk'); expect(back?.vehicle).toBe(car); expect(back?.car).toBe(car.saveAt); expect(door?.spot).toBe('glovebox'); expect(from(0.4, -car.wide / 2 - 0.5)).toBe(door); // one glovebox, two doors
      expect(from(car.long / 2 + 0.5, 0)?.vehicle).not.toBe(car); expect(from(-car.long / 2 - 0.5, 0, Math.PI)?.vehicle).not.toBe(car); expect(from(0, 0)?.vehicle).not.toBe(car); expect(from(-car.long / 2 - 1.5, 0)?.vehicle).not.toBe(car);
    }
  });
});
