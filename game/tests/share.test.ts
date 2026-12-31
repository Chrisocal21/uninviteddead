/** The same dead for two players: what is said about them, and how the other computer turns that back into moving bodies. */
import { describe, expect, it } from 'vitest';
import { LONGEST, crowdMsgs, read, write, type Msg } from '../src/net/msg';
import { Room, type Heard } from '../src/net/room';
import { Raid } from '../src/life/raid';
import type { PlayerState } from '../src/player/state';
import { Route } from '../src/zombie/route';
import { Crowd, LATE, SILENT, packStand, standOf, type Sight, type Stand } from '../src/zombie/share';
import { styleFrom } from '../src/zombie/gait';

const stand = (more: Partial<Stand> = {}): Stand => ({ i: 3, g: 1234, x: -12.34, y: 81.5, z: 640.02, yaw: 1.57, speed: 1.7, health: 75, state: 'hunt', time: 2.5, feeds: false, runs: true, beat: null, climb: null, ...more });
const crowd = (n: number, more: Partial<Stand> = {}): Sight => ({ up: new Map(Array.from({ length: n }, (_, i) => [i, stand({ i, x: i - 700.55, z: -712.25, g: 4000 + i, ...more })])), lie: new Map([[30, 17]]), raid: true });
const me: PlayerState = { x: 1, y: 2, z: 3, yaw: 0, pitch: 0, speed: 0, grounded: true, running: false, crouched: 0, prone: 0, lean: 0, climbing: null, gun: 'pistol', ammo: 2, aiming: false, reload: null, bash: null, shots: 0, down: false, use: null };

describe('one of the dead, on the way to the other player', () => {
  it('arrives as it was', () => {
    for (const s of [stand(), stand({ feeds: true, state: 'wander', runs: false }), stand({ beat: { t: 0.45, how: 'grab', far: 0.62, high: 1.3 } }), stand({ state: 'reel', climb: { ax: 1.5, az: 2.25, bx: 1.5, bz: 3.75, y0: 81, y1: 81.6, sill: 82.4, t: 1.25, back: true } })]) expect(standOf(JSON.parse(JSON.stringify(packStand(s))))).toEqual(s);
  });
  it('is nothing if it is nonsense, and stays within bounds', () => {
    for (const bad of [null, 7, [], ['x'], packStand(stand()).slice(0, 5), packStand(stand()).map((v, i) => (i === 2 ? null : v)), packStand(stand({ beat: { t: 0.1, how: 'both', far: 0.5, high: 1 } })).slice(0, 11), [...packStand(stand()), 1]]) expect(standOf(bad), JSON.stringify(bad)).toBeNull();
    const far = standOf(packStand(stand()).map((v, i) => (i >= 2 && i <= 6 ? 1e12 : v)))!; expect(Math.abs(far.x)).toBeLessThanOrEqual(800); expect(far.speed).toBeLessThanOrEqual(12); expect(standOf(packStand(stand()).map((v, i) => (i === 0 ? 500 : v)))).toBeNull();
  });
  it('drags the same leg on both screens', () => { expect(styleFrom(1234)).toEqual(styleFrom(1234)); expect(new Set(Array.from({ length: 40 }, (_, g) => styleFrom(g).hunch)).size).toBeGreaterThan(30); });
});
describe('all of them', () => {
  it('fit through the relay however many there are, and come back whole', () => {
    for (const n of [0, 5, 12, 24]) {
      const all = crowd(n, n === 24 ? { climb: { ax: -700.55, az: -712.25, bx: -701.25, bz: -713.25, y0: 181.25, y1: 181.75, sill: 182.4, t: 1.25, back: false } } : {}), msgs = crowdMsgs('a'.repeat(36), 99999.123, all), c = new Crowd(); for (const m of msgs) { expect(write(m).length).toBeLessThanOrEqual(LONGEST); const back = read(write(m)) as Extract<Msg, { t: 'dead' }>; expect(back.t).toBe('dead'); c.push(back); }
      expect(c.at(99999.123 + LATE)).toEqual(all); if (n === 12) expect(msgs.length).toBeLessThanOrEqual(2);
    }
  });
  it('are not shown until the whole of it is there', () => { const msgs = crowdMsgs('aaaa', 1, crowd(24)), c = new Crowd(); expect(msgs.length).toBeGreaterThan(1); c.push(msgs[0] as never); expect(c.at(1 + LATE)).toBeNull(); });
  it('move smoothly in between, turn the short way, and walk on a little if the next word is late', () => {
    const c = new Crowd(), say = (at: number, x: number, yaw: number) => { for (const m of crowdMsgs('aaaa', at, { up: new Map([[0, stand({ i: 0, x, z: 0, yaw, speed: 2, time: at })]]), lie: new Map(), raid: false })) c.push(m as never); };
    say(1, 0, 3.1); say(1.1, 0.2, -3.1); const s = c.at(1.05 + LATE)!.up.get(0)!; expect(s.x).toBeCloseTo(0.1); expect(Math.abs(s.yaw)).toBeGreaterThan(3.09); expect(s.time).toBeCloseTo(1.05);
    const on = c.at(1.2 + LATE)!.up.get(0)!, later = c.at(1.9 + LATE)!.up.get(0)!; expect(Math.hypot(on.x - 0.2, on.z)).toBeCloseTo(0.2, 1); expect(Math.hypot(later.x - 0.2, later.z)).toBeLessThan(0.45);
  });
  it('jump, and do not glide, when another one takes the place of one that is gone', () => { const c = new Crowd(), say = (at: number, x: number, g: number) => { for (const m of crowdMsgs('aaaa', at, { up: new Map([[0, stand({ i: 0, x, g })]]), lie: new Map(), raid: false })) c.push(m as never); }; say(1, 0, 5); say(1.1, 90, 6); expect(c.at(1.05 + LATE)!.up.get(0)).toMatchObject({ x: 0, g: 5 }); });
});
describe('what happens to one of them', () => {
  it('is read back as it was sent', () => {
    const hit: Msg = { t: 'hit', id: 'aaaa', i: 4, g: 99, n: 25, by: [1.5, -2.25], b: [1, 2, 3, 0.5, 0, -0.5, 4], s: true, h: false, v: null }, lain: Msg = { t: 'lain', id: 'aaaa', i: 4, g: 99, x: 1.25, y: 80, z: -3, yaw: 0.5, life: 'nurse', has: [{ id: 'bandage', n: 1 }, { id: 'cloth', n: 2 }] }, bite: Msg = { t: 'bite', id: 'aaaa', at: 12.5, i: 4, g: 99 };
    for (const m of [hit, { ...hit, b: null, v: [1, 0, 2, 3] } as Msg, lain, { ...lain, has: [] } as Msg, bite]) expect(read(write(m))).toEqual(m);
  });
  it('is nothing if it is nonsense', () => { for (const bad of [{ t: 'hit', id: 'aaaa' }, { t: 'hit', id: 'aaaa', i: -1, g: 1, n: 5, by: [0, 0] }, { t: 'hit', id: 'aaaa', i: 1, g: 1, n: 5, by: ['x', 0], b: null, s: false, h: false, v: null }, { t: 'lain', id: 'aaaa', i: 1, g: 1, x: 0, y: 0, z: 0, yaw: 0, life: 'king', has: [] }, { t: 'bite', id: 'aaaa', i: 1 }]) expect(read(JSON.stringify(bad)), JSON.stringify(bad)).toBeNull(); expect((read(JSON.stringify({ t: 'lain', id: 'aaaa', i: 1, g: 1, x: 0, y: 0, z: 0, yaw: 0, life: 'hiker', has: [[9999, 1], [0, 1e9], 'x'] })) as Extract<Msg, { t: 'lain' }>).has.every((s) => s.n <= 999)).toBe(true); });
});
describe('two in a room', () => {
  const two = () => { const a = new Room('aaaa', 100), b = new Room('bbbb', 200), heard: Heard[] = []; let t = 0; const send = (to: Room, out: readonly Msg[]) => { for (const m of out) { const back: Msg[] = [], got = to.hear(write(m), t, null, back); if (to === b) heard.push(...got); for (const k of back) (to === a ? b : a).hear(write(k), t); } }; return { a, b, heard, send, get t() { return t; }, run(s: number, each: () => void = () => {}) { for (const end = t + s; t < end - 1e-9; t += 1 / 60) { send(b, a.tick(t, me, 8).out); send(a, b.tick(t, me, 8).out); each(); } } }; };
  it('see the same dead: the one who came first thinks for them', () => {
    const w = two(); w.run(0.5); expect(w.b.dead(w.t)).toBeNull(); let last = -1; w.run(1, () => { if (w.t - last > 0.1) { last = w.t; w.send(w.b, crowdMsgs('aaaa', w.t, crowd(5))); } }); expect(w.b.dead(w.t)!.up.size).toBe(5); expect(w.b.dead(w.t)!.raid).toBe(true);
    w.send(w.a, crowdMsgs('bbbb', w.t, crowd(9))); w.run(0.5); expect(w.a.dead(w.t)).toBeNull(); // the second one has no say in it
    w.run(SILENT + 0.2); expect(w.b.dead(w.t)).toBeNull(); // nothing for a while: theirs go on by themselves
  });
  it('hears of a bite when the blow is seen to land, and of a hit at once', () => {
    const w = two(); w.run(0.5); w.heard.length = 0; w.send(w.b, [{ t: 'bite', id: 'aaaa', at: w.t, i: 1, g: 2 }, { t: 'hit', id: 'aaaa', i: 1, g: 2, n: 25, by: [0, 0], b: null, s: false, h: false, v: null }]); expect(w.heard).toEqual([{ dead: expect.objectContaining({ t: 'hit' }) }]);
    expect(w.b.bites(w.t)).toEqual([]); w.run(LATE + 0.05); expect(w.b.bites(w.t)).toEqual([{ i: 1, g: 2 }]); expect(w.b.bites(w.t)).toEqual([]);
  });
});
describe('a big night for two', () => {
  it('begins and ends for the second one when it does for the first', () => { const r = new Raid(); expect(r.follow(false, 30, 2)).toBeNull(); expect(r.follow(true, 24 * 4 + 21, 3)).toBe('starts'); expect(r.on).toBe(true); expect(r.follow(true, 24 * 4 + 22, 3)).toBeNull(); expect(r.follow(false, 24 * 4 + 23, 0)).toBe('cleared'); expect(r.on).toBe(false); expect(r.stood).toBe(5); expect(r.tier).toBe(1); });
  it('is over at dawn too, and that is not a clear', () => { const r = new Raid(); r.follow(true, 24 * 4 + 21, 3); expect(r.follow(false, 24 * 5 + 4.8, 2)).toBe('dawn'); expect(r.tier).toBe(0); expect(r.stood).toBe(5); });
});
describe('the way to either of you', () => {
  it('is looked up once for both', () => { let asked = 0; const wall = () => { asked++; return false; }, a = new Route(wall), b = new Route(wall, a); for (let i = 0; i < 40; i++) a.update({ x: 0, z: 0 }); const n = asked; for (let i = 0; i < 40; i++) b.update({ x: 0, z: 0 }); expect(asked).toBe(n); expect(b.step({ x: 8, z: 0 })).not.toBeNull(); });
});
