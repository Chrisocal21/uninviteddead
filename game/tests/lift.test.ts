import { describe, expect, it } from 'vitest';
import { ON_LIFT, SIZE, carSolids, onCar, shut, sits, type Pose } from '../src/car/car';
import { Drive, UNDER } from '../src/car/drive';
import { newCars, oldCars, restore } from '../src/save/save';
import { read, tookMsgs, write } from '../src/net/msg';
import { climbs } from '../src/world/climbs';
import { PLOTS, OPEN } from '../src/world/concrete';
import { openingsOf } from '../src/world/daylight';
import { insideOf, isWall } from '../src/world/inside';
import { CLEARS, FEEDS, LOWERED, LOWERS, ROLLED, ROLLS, UP, facedAt, feeds, garageOf, inWay, lowered, rolled, shutter, under } from '../src/world/lift';
import { walls } from '../src/world/solid';

const o = OPEN.find((q) => q.plan === 'auto')!, ground = () => 0, s = insideOf(PLOTS[o.plot], 'auto', ground), g = garageOf([s])!, at = { hours: 9, home: { x: 0, z: 0 } };
const outline = s.blocks.filter((b) => isWall(b) && b.y0 < 1.6).map((b) => s.outline(b)), things = climbs(s.blocks.filter((b) => !isWall(b)).map((b) => ({ points: s.outline(b), y0: s.floor + b.y0, y1: s.floor + b.y1 })));
const heightAt = (x: number, z: number) => Math.max(ground(), s.floorAt(x, z));
/** Drives straight ahead from the lift for some seconds, against the walls and all that stands in the garage. */
const drive = (from: Pose, open: number, secs = 6) => {
  const pose = { ...from }, solid = walls([...outline, ...[shutter(g, open)].filter((q) => q !== null).map((q) => q.points)]); let knock = 0;
  const d = new Drive(pose, { heightAt, waterDepthAt: () => 0, slopeAt: () => 0, inside: () => true, roofAt: () => Infinity, trunksNear: () => [], wallPush: (x: number, z: number, r: number, feet?: number) => { const a = solid(x, z, r), b = things.push(a?.x ?? x, a?.z ?? z, r, feet); return b ?? a; } } as never, () => UNDER.road);
  for (let i = 0; i < secs * 60; i++) { d.update(1 / 60, { go: 0.5, turn: 0, brake: false }, true); knock = Math.max(knock, d.knocked); d.knocked = 0; }
  return { pose, knock, in: s.into(pose.x, pose.z) };
};

describe('the truck on the lift', () => {
  it('stands between the two posts of the auto shop, its nose to the street', () => {
    expect(ON_LIFT.x).toBeCloseTo(g.pose.x, 2); expect(ON_LIFT.z).toBeCloseTo(g.pose.z, 2); expect(Math.cos(ON_LIFT.yaw - g.pose.yaw)).toBeCloseTo(1, 5);
    expect(s.into(onCar(ON_LIFT, 0, SIZE.front).x, onCar(ON_LIFT, 0, SIZE.front).z).d).toBeGreaterThan(1); for (const p of g.posts) { const x = (p.x0 + p.x1) / 2, m = s.into(ON_LIFT.x, ON_LIFT.z).x; expect(Math.abs(x - m) - (p.x1 - p.x0) / 2).toBeGreaterThan(SIZE.half + 0.2); }
  });
  it('fits under the ceiling, and you can walk under it but not through it once it is down', () => {
    expect(UP + SIZE.tall).toBeLessThan(s.ceiling - 0.1); const seat = sits(ON_LIFT, heightAt), high = climbs(carSolids(ON_LIFT, { ...seat, y: seat.y + UP }, shut(), true)), low = climbs(carSolids(ON_LIFT, seat, shut()));
    expect(high.push(g.mid.x, g.mid.z, 0.3, s.floor)).toBeNull(); expect(low.push(g.mid.x, g.mid.z, 0.3, s.floor)).not.toBeNull();
  });
  it('comes down in about seven seconds and the door goes up in six, and both can stop on the way', () => {
    let up = UP, t = 0; while (up > 0) { up = lowered(up, 0.1); t += 0.1; } expect(t).toBeCloseTo(LOWERS, 0); let k = 0; for (let i = 0; i < ROLLS * 10; i++) k = rolled(k, true, 0.1); expect(k).toBeCloseTo(1); expect(rolled(1, false, ROLLS / 2)).toBeCloseTo(0.5); expect(rolled(0.4, true, 0)).toBe(0.4);
  });
  it('needs a generator that runs, near by, and set down', () => {
    const run = { ...g.mid, y: s.floor, yaw: 0, left: 5, on: true, held: false }; expect(feeds(run, g.mid)).toBe(true); expect(feeds({ ...run, on: false }, g.mid)).toBe(false); expect(feeds({ ...run, held: true }, g.mid)).toBe(false); expect(feeds({ ...run, x: run.x + FEEDS + 1 }, g.mid)).toBe(false); expect(feeds(null, g.mid)).toBe(false);
  });
  it('rolls out onto the street through the open door, and not through a shut one', () => {
    const out = drive(g.pose, 1); expect(out.in.d).toBeLessThan(-5); expect(out.knock).toBeLessThan(1); const kept = drive(g.pose, 0); expect(kept.in.d).toBeGreaterThan(2);
  });
  it('has a door in the wall: a real hole, shut by something solid until it is nearly up', () => {
    const m = (g.roll.from + g.roll.to) / 2; expect(s.blocks.some((b) => b.what === 'wall' && b.d0 < 0.1 && b.x0 < m && b.x1 > m && b.y0 < 2)).toBe(false); expect(shutter(g, 0)).not.toBeNull(); expect(shutter(g, 0.5)!.y0).toBeGreaterThan(s.floor + 1); expect(shutter(g, CLEARS)).toBeNull();
    expect(inWay(g, g.way)).toBe(true); expect(inWay(g, g.mid)).toBe(false); expect(under(g, g.mid)).toBe(true); expect(under(g, g.way)).toBe(false); expect(openingsOf(s).filter((q) => q.rolls).length).toBe(1);
    for (const d of [-0.2, -0.9, -1.7]) { const p = s.at(m, d); expect(s.floorAt(p.x, p.z)).toBeLessThan(s.floor); expect(s.floorAt(p.x, p.z)).toBeGreaterThanOrEqual(0); }
  });
  it('is what you face from close by: the lift or the door, from inside and outside', () => {
    const face = (x: number, d: number, tx: number, td: number) => { const p = s.at(x, d), q = s.at(tx, td); return facedAt(g, { ...p, y: s.floor, yaw: Math.atan2(-(q.x - p.x), -(q.z - p.z)) }); }, c = s.into(g.mid.x, g.mid.z);
    expect(face(10.2, 5.5, c.x, c.d)).toBe('lift'); expect(face(c.x, 9.5, c.x, c.d)).toBeNull(); expect(face(c.x, 8.2, c.x, c.d)).toBe('lift'); expect(face(13.2, 1.6, 13.2, 0)).toBe('door'); expect(face(13.2, -1.5, 13.2, 0)).toBe('door'); expect(face(13.2, -1.5, 13.2, -5)).toBeNull(); expect(face(4, 5, 4, 2)).toBeNull();
  });
});
describe('the trucks in a save', () => {
  it('starts a new game with this one, and leaves every old save its own', () => {
    expect(newCars()).toHaveLength(1); expect(newCars()[0].up).toBe(true); expect(newCars('rockport')).toEqual([]); expect(oldCars()).toHaveLength(3); expect(oldCars().some((c) => c.up)).toBe(false);
    const mine = [{ x: 5, z: 6, yaw: 1, wired: true }], kept = restore({ ...at, cars: mine })!.cars; expect(kept).toHaveLength(1); expect(kept[0]).toMatchObject({ x: 5, z: 6, wired: true }); expect(kept[0].up).toBeUndefined();
    expect(restore({ ...at, cars: newCars() })!.cars).toEqual(newCars()); const { up: _, ...down } = newCars()[0]; expect(restore({ ...at, cars: [down] })!.cars).toEqual([down]); expect(restore({ ...at })!.cars).toEqual(oldCars());
  });
});
describe('with two players', () => {
  it('tells the other one that the truck came down and how the big door is, up or shut again', () => {
    for (const all of [[[LOWERED, [1e9]], [ROLLED, [1e9]]], [[ROLLED, [0]]]] as [string, number[]][][]) expect(tookMsgs('abcd', all).flatMap((m) => { const got = read(write(m)); return got?.t === 'took' ? got.k : []; })).toEqual(all);
    expect(restore({ ...at, picked: { [ROLLED]: 1e9, [LOWERED]: 1e9 } })!.picked).toMatchObject({ [ROLLED]: 1e9, [LOWERED]: 1e9 }); expect(restore({ ...at, picked: { [ROLLED]: 0 } })!.picked[ROLLED] || 0).toBe(0);
  });
});
