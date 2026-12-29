import { describe, expect, it } from 'vitest';
import { FAR, NEAR, Outside, REST, WIDE, wideAt } from '../src/car/outside';
import { airborne, looseness, newWheel, onGround } from '../src/car/spin';
import { Drive, UNDER, type Pedals, type Under } from '../src/car/drive';
import type { Ground } from '../src/player/walker';

const flat = () => 0, all = () => 1, car = { x: 0, y: 0, z: 0, yaw: 0, speed: 0 }, run = (o: Outside, s: number, at = car, h: (x: number, z: number) => number = flat, open: () => number = all) => { let e = o.eye; for (let t = 0; t < s; t += 1 / 60) e = o.update(1 / 60, at, h, open).eye; return e; };
describe('the view from behind the truck', () => {
  it('starts behind it, over it, and pulls back with speed', () => { const o = new Outside(), e = run(o, 1 / 60); expect(e.z).toBeLessThan(-6); expect(Math.abs(e.x)).toBeLessThan(0.01); expect(e.y).toBeGreaterThan(2); const z = e.z; expect(run(o, 2, { ...car, speed: 25 }).z).toBeLessThan(z - 1.5); });
  it('swings round the truck and never through it', () => { const o = new Outside(); run(o, 0.1); let least = Infinity; for (let i = 0; i < 40; i++) { const e = run(o, 1 / 60, { ...car, yaw: Math.PI }); least = Math.min(least, Math.hypot(e.x, e.z)); } expect(least).toBeGreaterThan(6); expect(o.eye.z).toBeGreaterThan(5); });
  it('looks where you turn it, then drifts back behind', () => { const o = new Outside(); o.look(1, 0.4); run(o, 1); expect(o.yaw).toBeCloseTo(-1); run(o, 6); expect(Math.abs(o.yaw)).toBeLessThan(0.02); expect(o.pitch).toBeCloseTo(REST, 1); o.look(0, 99); expect(o.pitch).toBeLessThan(1.4); });
  it('stays over the ground, and comes in at once when a wall is in the way', () => {
    const hill = (_: number, z: number) => Math.max(0, -z), o = new Outside(), e = run(o, 1, car, hill); expect(e.y).toBeGreaterThan(hill(0, e.z) + 0.7);
    const w = new Outside(), z = run(w, 1).z, near = run(w, 1 / 60, car, flat, () => 0.4).z; expect(near).toBeGreaterThan(z * 0.5); expect(run(w, 1 / 60).z).toBeGreaterThan(z * 0.6); expect(run(w, 4).z).toBeCloseTo(z, 1);
  });
  it('zooms within limits and widens with speed', () => { const o = new Outside(); for (let i = 0; i < 40; i++) o.zoom(1); expect(o.back).toBe(FAR); for (let i = 0; i < 40; i++) o.zoom(-1); expect(o.back).toBe(NEAR); expect(wideAt(3)).toBe(WIDE); expect(wideAt(-25)).toBeGreaterThan(WIDE + 5); });
});
describe('wheels that break loose', () => {
  const g: Ground = { heightAt: () => 0, waterDepthAt: () => 0, trunksNear: () => [], inside: () => true }, off: Pedals = { go: 0, turn: 0, brake: false }, on = (u: Under) => new Drive({ x: 0, z: 0, yaw: 0 }, g, () => u), go = (d: Drive, s: number, p: Pedals) => { let most = 0; for (let t = 0; t < s; t += 1 / 60) { d.update(1 / 60, p, true); most = Math.max(most, looseness(d.wheels[2])); } return most; };
  it('hold on the road and spin on wet ground, front ones never', () => { const road = on(UNDER.road), wet = on(UNDER.wet); expect(go(road, 2, { ...off, go: 1 })).toBeLessThan(0.05); expect(go(wet, 2, { ...off, go: 1 })).toBeGreaterThan(0.3); expect(looseness(wet.wheels[0])).toBe(0); expect(wet.rolled[2]).toBeGreaterThan(wet.rolled[0] + 1); expect(wet.speed).toBeLessThan(road.speed); });
  it('grip again once you ease off', () => { const d = on(UNDER.wet); go(d, 2, { ...off, go: 1 }); go(d, 1.5, off); expect(d.wheels[2].state).toBe(''); expect(d.wheels[2].u).toBeCloseTo(d.speed, 0); });
  it('lock under the hand brake and stop turning', () => { const d = on(UNDER.road); go(d, 5, { ...off, go: 1 }); go(d, 0.4, { ...off, brake: true }); expect(d.wheels[2].state).toBe('lock'); expect(Math.abs(d.wheels[2].u)).toBeLessThan(0.5); expect(d.wheels[0].u).toBeGreaterThan(3); go(d, 12, { ...off, brake: true }); expect(d.still).toBe(true); });
  it('spin up in the air and give no push', () => { const w = newWheel(); airborne(w, { drive: 3000, brake: 0, r: 0.38, front: false, most: 27, dt: 0.1 }); expect(w.u).toBeGreaterThan(5); expect(looseness(w)).toBe(0); expect(onGround(newWheel(), { along: 2, side: 0, cap: 4000, room: 4000, grip: { x: 100, y: 0 }, drive: 100, brake: 0, r: 0.38, front: false, dt: 0.01 })).toEqual({ x: 100, y: 0 }); });
});
