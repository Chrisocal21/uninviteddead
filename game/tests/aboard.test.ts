/** The truck for two players: who sits where, how it moves as its driver tells it, and what belongs to it. */
import { describe, expect, it } from 'vitest';
import { Followed, Track, aboardOf, aboardRow, aside, yields, type Aboard, type Going } from '../src/car/aboard';
import { carFound, carRows, carTold } from '../src/car/carRows';
import { SIZE, shut, type Opened } from '../src/car/car';
import { UNDER, stepOut } from '../src/car/drive';
import { oldCars, type Car } from '../src/save/save';
import { LONGEST, read, setMsgs, told, write, type Msg } from '../src/net/msg';
import { Room } from '../src/net/room';
import { BEHIND } from '../src/player/wire';
import type { PlayerState } from '../src/player/state';
import type { Row } from '../src/world/shared';

const going = (more: Partial<Going> = {}): Going => ({ x: 10, y: 5, z: -20, yaw: 0, pitch: 0, lean: 0, speed: 10, slide: 0, turn: 0, steer: 0, engine: true, lit: false, stopping: false, ...more });
const me = (more: Partial<PlayerState> = {}): PlayerState => ({ x: 10, y: 5, z: -20, yaw: 0, pitch: 0, speed: 0, grounded: true, running: false, crouched: 0, prone: 0, lean: 0, climbing: null, gun: 'pistol', ammo: 12, aiming: false, reload: null, bash: null, shots: 0, down: false, use: null, ...more });

describe('who sits where', () => {
  it('gets there as it was told', () => {
    const all: Aboard[] = [{ car: 2, seat: 'wheel', go: going({ x: -531.12, yaw: 1.64, pitch: -0.08, lean: 0.03, speed: 21.4, slide: -0.6, turn: 0.31, steer: -0.22, lit: true, stopping: true }) }, { car: 0, seat: 'beside' }, { car: 1, seat: 'bed', at: [0.31, 0.62, -1.4] }];
    for (const a of all) {
      expect(aboardOf(JSON.parse(JSON.stringify(aboardRow(a))))).toEqual(a);
      const raw = write(told('a'.repeat(36), 1234.567, me(), a, false)), m = read(raw) as Extract<Msg, { t: 'me' }>; expect(raw.length).toBeLessThan(LONGEST); expect(m.more.ride).toEqual(a);
    }
    expect((read(write(told('abcd', 1, me(), null))) as Extract<Msg, { t: 'me' }>).more.ride).toBeUndefined();
  });
  it('refuses what makes no sense', () => { for (const v of [null, true, 'x', [], [0], [0, 7], [-1, 1], [99, 1], [0.5, 1], [0, 0, 1, 2, 3], [0, 0, 1e9, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 'x', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 2, 9, 0, 0]]) expect(aboardOf(v)).toBeNull(); });
  it('two on one seat: whoever was here first keeps it', () => {
    const wheel: Aboard = { car: 1, seat: 'wheel', go: going() }, beside: Aboard = { car: 1, seat: 'beside' };
    expect(yields(wheel, wheel, true)).toBeNull(); expect(yields(wheel, wheel, false)).toBe('beside'); expect(yields(beside, beside, true)).toBeNull(); expect(yields(beside, beside, false)).toBe('out');
    expect(yields(beside, wheel, false)).toBeNull(); expect(yields(wheel, { ...wheel, car: 0 }, false)).toBeNull(); expect(yields(wheel, null, false)).toBeNull(); expect(yields(null, wheel, false)).toBeNull();
  });
});

describe('a truck as its driver tells it', () => {
  it('goes on smoothly from one word to the next', () => {
    const k = new Track(); for (let i = 0; i <= 10; i++) k.push(going({ z: -20 + i, y: 5 + i / 10 }), i * 0.1); // ten a second, at 10 m/s
    for (const t of [0.2, 0.25, 0.333, 0.6]) { const g = k.at(t + BEHIND)!; expect(g.z).toBeCloseTo(-20 + t * 10, 3); expect(g.y).toBeCloseTo(5 + t, 3); }
  });
  it('takes a bend round, not in corners', () => {
    const k = new Track(), R = 12, w = 10 / R, on = (t: number) => ({ x: R - R * Math.cos(w * t), z: R * Math.sin(w * t), yaw: w * t }); for (let i = 0; i <= 10; i++) k.push(going({ ...on(i * 0.1), turn: w }), i * 0.1);
    for (const t of [0.15, 0.27, 0.55]) { const g = k.at(t + BEHIND)!, r = on(t); expect(Math.hypot(g.x - r.x, g.z - r.z)).toBeLessThan(0.004); expect(g.yaw).toBeCloseTo(r.yaw, 3); }
  });
  it('turns the short way round', () => { const k = new Track(); k.push(going({ yaw: 3.1, speed: 0 }), 0); k.push(going({ yaw: -3.1, speed: 0 }), 0.1); expect(Math.cos(k.at(0.05 + BEHIND)!.yaw)).toBeLessThan(-0.99); });
  it('rolls on for a moment when word is late, and then stands', () => {
    const k = new Track(); k.push(going({ z: 0 }), 0); k.push(going({ z: 1 }), 0.1); expect(k.at(0.2 + BEHIND)!.z).toBeCloseTo(2, 2); const a = k.at(1 + BEHIND)!, b = k.at(5 + BEHIND)!; expect(a.z).toBeLessThan(4); expect(b.z).toBeCloseTo(a.z, 6); expect(a.speed).toBe(0);
  });
  it('is not dragged through the town when it was set down somewhere else', () => { const k = new Track(); k.push(going({ x: 0 }), 0); k.push(going({ x: 300 }), 0.1); expect(k.at(0.05 + BEHIND)!.x).toBe(0); expect(k.at(0.1 + BEHIND)!.x).toBe(300); });
  it('nothing before the first word', () => { const k = new Track(); expect(k.at(1)).toBeNull(); k.push(going(), 2); expect(k.at(1)!.x).toBe(10); });
  it('a wall is felt once, and braking is not', () => {
    const k = new Track(); for (let i = 0; i <= 5; i++) k.push(going({ speed: 15 - i * 0.9 }), i * 0.1); expect(k.knock(0.5 + BEHIND)).toBe(0); // the brakes
    k.push(going({ speed: 1 }), 0.6); expect(k.knock(0.55 + BEHIND)).toBe(0); expect(k.knock(0.62 + BEHIND)).toBeCloseTo(9.5, 3); expect(k.knock(0.7 + BEHIND)).toBe(0);
  });
});

describe('a truck somebody else drives', () => {
  const flat = () => new Followed({ x: 0, z: 0, yaw: 0 }, { ahead: 0, across: 0, y: 0 }, () => 0, () => UNDER.gravel);
  it('sits and rolls as it is told, and its wheels are on the ground', () => {
    const d = flat(); d.follow(going({ x: 1, y: 0.05, z: 2, yaw: 0.4, pitch: 0.1, lean: -0.05, steer: 0.2 }), 0.1);
    expect(d.at).toEqual({ x: 1, z: 2, yaw: 0.4 }); expect(d.sits.y).toBe(0.05); expect(d.sits.ahead).toBeCloseTo(Math.tan(0.1), 6); expect(d.rolled[2]).toBeCloseTo(1, 6); expect(d.still).toBe(false); expect(d.under.loose).toBe(UNDER.gravel.loose);
    for (const s of d.springs) expect(Math.abs(s)).toBeLessThanOrEqual(0.14); d.follow(null, 0.1); expect(d.still).toBe(true); expect(d.at.x).toBe(1);
  });
  it('keeps the same place in the world for whoever looks for the truck', () => { const at = { x: 0, z: 0, yaw: 0 }, d = new Followed(at, { ahead: 0, across: 0, y: 0 }, () => 0, () => UNDER.road); d.follow(going({ x: 7 }), 0.1); expect(at.x).toBe(7); });
});

type Has = { car: Car; opened: Opened; rest: { x: number; z: number; yaw: number } };
const fleet = (): Has[] => oldCars().map((car) => ({ car, opened: shut(), rest: { x: car.x, z: car.z, yaw: car.yaw } })), rows = (all: Has[]) => new Map<string, Row>(all.flatMap((t, i) => [...carRows(i, t)]));
/** What one of them says goes to the other as it would over the line. */
const say = (from: Has[], to: Has[]) => { const a = rows(from), b = rows(to), all: [string, Row][] = [...a].filter(([k, r]) => JSON.stringify(r) !== JSON.stringify(b.get(k))); for (const k of b.keys()) if (!a.has(k)) all.push([k, null]); const got = setMsgs('abcd', all).flatMap((m) => (read(write(m)) as Extract<Msg, { t: 'set' }>).k); expect(got.length).toBe(all.length); for (const [k, r] of got) { const f = r && carFound(k, r); expect(r === null || f !== null).toBe(true); expect(carTold(to, k, f)).not.toBeNull(); } };

describe('what belongs to a truck', () => {
  it('is the same for both after one of them changed it', () => {
    const a = fleet(), b = fleet(); expect(rows(a)).toEqual(rows(b));
    a[0].car.wired = true; a[0].opened.tailgate = true; a[0].rest = { x: 12.5, z: -40.25, yaw: 2.2 }; a[0].car.box.length = 0;
    a[0].car.bed = [{ game: { kind: 'deer', size: 1.1, buck: true }, at: 0 }, { box: 'crate', stacks: [{ id: 'potato', n: 3 }], at: 7 }, { roll: true, at: 8 }]; a[1].car.parts = { front: 'bullbar' }; a[1].car.roof = []; a[2].car.parts = { front: 'bullbar', hood: 'hoodrack', roof: 'roofrack' }; a[2].car.hood = { kind: 'rabbit', size: 1, buck: false }; a[2].car.roof = [{ id: 'plank', n: 6 }];
    say(a, b); expect(rows(b)).toEqual(rows(a)); expect(b[0].car.wired).toBe(true); expect(b[0].opened.tailgate).toBe(true); expect(b[0].rest).toEqual(a[0].rest); expect(b[0].car.box).toEqual([]); expect(b[0].car.bed.length).toBe(3); expect(b[2].car.hood?.kind).toBe('rabbit');
    b[0].car.bed = b[0].car.bed.filter((l) => !('game' in l)); say(b, a); expect(rows(a)).toEqual(rows(b)); expect(a[0].car.bed.length).toBe(2);
  });
  it('says where it was parked last, not where it is on the road', () => { const a = fleet(); const was = rows(a).get('car:0'); a[0].car.x += 50; expect(rows(a).get('car:0')).toEqual(was); });
  it('a full crate fits in one message', () => { const a = fleet(); a[0].car.bed = [{ box: 'crate', stacks: Array.from({ length: 24 }, () => ({ id: 'potato' as const, n: 1, by: 12345.67 })), at: 0 }]; for (const m of setMsgs('a'.repeat(36), [...carRows(0, a[0])])) expect(write(m).length).toBeLessThanOrEqual(LONGEST); });
  it('refuses what makes no sense', () => {
    for (const [k, r] of [['car:0', [1, 2]], ['car:0', ['x', 0, 0, 0, 0]], ['car:0', [5000, 0, 0, 0, 0]], ['car:x', [0, 0, 0, 0, 0]], ['car:77', [0, 0, 0, 0, 0]], ['load:0:99', ['roll']], ['load:0:1', ['bear', 1]], ['load:0:1', ['game', 'dragon', 1, 0]], ['wall:0', [1]]] as [string, Row][]) expect(carFound(k, r!)).toBeNull();
    expect(carTold(fleet(), 'car:9', carFound('car:9', [0, 0, 0, 0, 0]))).toBeNull(); // no such truck here
  });
});

describe('the room knows about the truck', () => {
  it('shows it a little behind, and nothing once they are out', () => {
    const a = new Room('aaaa', 1, 'her'), b = new Room('bbbb', 2, 'him'), hand = (from: Room, to: Room, now: number, ride: Aboard | null) => { for (const m of from.tick(now, me(), 8, ride).out) to.hear(write(m), now, 8); };
    for (let i = 0; i <= 20; i++) { const now = i * 0.1; hand(a, b, now, { car: 1, seat: 'wheel', go: going({ z: i }) }); hand(b, a, now, { car: 1, seat: 'beside' }); }
    const t = b.truck(2)!; expect(t.car).toBe(1); expect(t.seat).toBe('wheel'); expect(t.go!.z).toBeGreaterThan(18); expect(t.go!.z).toBeLessThan(20); expect(a.truck(2)).toEqual({ car: 1, seat: 'beside', go: null, at: null, knock: 0 });
    hand(a, b, 2.1, null); expect(b.truck(2.1)).toBeNull();
  });
});

describe('getting out', () => {
  const ground = (wall: (x: number, z: number) => boolean = () => false) => ({ heightAt: () => 0, waterDepthAt: () => 0, inside: () => true, trunksNear: () => [], wallPush: (x: number, z: number) => (wall(x, z) ? { x: x + 1, z } : null) }) as unknown as Parameters<typeof stepOut>[1], p = { x: 0, z: 0, yaw: 0 };
  it('each by their own door, or by the other one if there is no room', () => {
    expect(stepOut(p, ground(), 0)!.x).toBeGreaterThan(0); expect(stepOut(p, ground(), 0, -1)!.x).toBeLessThan(0); expect(stepOut(p, ground((x) => x < 0), 0, -1)!.x).toBeGreaterThan(0);
  });
});

describe('somebody in the way of the truck the other one drives', () => {
  const car = { x: 10, z: -20, yaw: 0 }, half = SIZE.half + 0.35, nose = SIZE.front + 0.35;
  it('is left alone where they stand clear of it', () => { expect(aside(car, { x: 10 + half + 0.01, z: -20 }, 0.35, 10, 0.016)).toBeNull(); expect(aside(car, { x: 10, z: -20 + nose + 0.01 }, 0.35, 10, 0.016)).toBeNull(); });
  it('is kept ahead of the bumper and goes to the nearer side', () => {
    const p = aside(car, { x: 9.8, z: -20 + nose - 0.1 }, 0.35, 10, 0.016)!; expect(p.z).toBeCloseTo(-20 + nose, 5); expect(p.x).toBeLessThan(9.8); expect(p.x).toBeGreaterThan(9.5);
  });
  it('ends up beside it, however fast it comes and wherever they stood', () => {
    for (const v of [2, 10, 20]) for (const from of [-0.9, 0, 0.6]) {
      const c = { ...car, yaw: 0.7 }, dt = 1 / 60; let p = { x: c.x + 4 * Math.sin(0.7) + from * Math.cos(0.7), z: c.z + 4 * Math.cos(0.7) - from * Math.sin(0.7) }, most = 0;
      for (let t = 0; t < 4; t += dt) { c.x += v * Math.sin(0.7) * dt; c.z += v * Math.cos(0.7) * dt; const to = aside(c, p, 0.35, v, dt); if (to) { most = Math.max(most, Math.hypot(to.x - p.x, to.z - p.z)); p = to; } }
      expect(aside(c, p, 0.35, v, dt)).toBeNull(); expect(most).toBeLessThan(0.7); // never a jump
    }
  });
  it('goes out behind it when it backs into them', () => { const p = aside(car, { x: 10.2, z: -20 + SIZE.back - 0.35 + 0.05 }, 0.35, -3, 0.016)!; expect(p.z).toBeCloseTo(-20 + SIZE.back - 0.35, 5); expect(p.x).toBeGreaterThan(10.2); });
  it('goes out at the side when they are under the middle of it', () => { const p = aside(car, { x: 10.3, z: -20 }, 0.35, 0, 0.016)!; expect(p.x).toBeGreaterThan(10.3); expect(p.z).toBeCloseTo(-20, 5); });
});
