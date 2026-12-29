import { describe, expect, it } from 'vitest';
import { SIZE, onCar } from '../src/car/car';
import { Companion, DOOR, FIRST, UP, keptOf, toDoor, type Foe, type Kept, type Sense } from '../src/friend/companion';
import { marker } from '../src/hud/rules';

const mate = (k: Partial<Kept> = {}) => new Companion({ ...FIRST, met: true, order: 'follow', ...k });
const sense = (gap: number, s: Partial<Sense<Foe>> = {}, you: Partial<Sense<Foe>['you']> = {}): Sense<Foe> => ({ me: { x: 0, z: gap }, you: { x: 0, z: 0, yaw: 0, speed: 0, running: false, crouched: false, down: false, ...you }, foes: [], clear: () => true, ...s });
const DT = 1 / 60;

describe('a companion', () => {
  it('follows when you get ahead, runs when far behind, and stops short of you', () => {
    const m = mate(); expect(m.think(DT, sense(3)).to).toBeNull();
    const a = m.think(DT, sense(5)); expect([a.to, a.run]).toEqual([{ x: 0, z: 0 }, false]);
    expect(m.think(DT, sense(3)).to).not.toBeNull(); expect(m.think(DT, sense(2)).to).toBeNull(); expect(m.think(DT, sense(12)).run).toBe(true);
    expect(m.think(DT, sense(5, {}, { crouched: true })).crouch).toBe(true);
  });
  it('stays where it is told to', () => { const m = mate({ order: 'wait' }); expect(m.think(DT, sense(30)).to).toBeNull(); m.order = 'follow'; expect(m.think(DT, sense(30)).to).not.toBeNull(); });
  it('steps aside when you walk at it', () => {
    const to = mate().think(DT, sense(-1.5, {}, { speed: 4 })).to!; expect(Math.abs(to.x)).toBeGreaterThan(1); // you look along -z
    expect(mate().think(DT, sense(1.5, {}, { speed: 4 })).to).toBeNull(); expect(mate().think(DT, sense(0.5)).to).not.toBeNull();
  });
  it('fights only as much as you tell it to', () => {
    const idle: Foe = { x: 0, z: 9, hunts: false }, hunts: Foe = { ...idle, hunts: true }, goes = (manner: Kept['manner'], f: Foe, more = {}) => { const m = mate({ manner }); m.think(DT, sense(2.5, { foes: [f], ...more })); return m.after === f; };
    expect([goes('passive', hunts), goes('protective', idle), goes('protective', hunts), goes('aggressive', idle)]).toEqual([false, false, true, true]);
    expect(goes('aggressive', idle, { clear: () => false })).toBe(false); expect(goes('protective', { ...hunts, z: 40 })).toBe(false);
    const new_ = mate({ met: false }); new_.think(DT, sense(2.5, { foes: [hunts] })); expect(new_.after).toBeNull();
  });
  it('lands one hit to a swing, rests between them, and misses what has stepped away', () => {
    const f: Foe = { x: 0, z: 3.5, hunts: true }, m = mate(); let hits = 0;
    for (let t = 0; t < 1.3; t += DT) if (m.think(DT, sense(2.5, { foes: [f] })).hit) hits++;
    expect(hits).toBe(1);
    const n = mate(); let missed = 0; for (let t = 0; t < 0.8; t += DT) { if (t > 0.1) f.z = 9; if (n.think(DT, sense(2.5, { foes: [f] })).hit) missed++; } expect(missed).toBe(0);
  });
  it('goes down, and gets up with your help or in the end without it, but not among the dead', () => {
    const m = mate(); expect(m.hurt(40)).toBe(false); expect(m.hurt(80)).toBe(true); expect(m.hurt(5)).toBe(false); m.rise(true); expect([m.down, m.health]).toEqual([null, 60]);
    m.hurt(99); const near = sense(3, { foes: [{ x: 0, z: 5, hunts: false }] });
    for (let t = 0; t < UP + 5; t++) m.think(1, near); expect(m.down).not.toBeNull();
    m.think(1, sense(3)); expect([m.down, m.health]).toEqual([null, 30]);
    for (let t = 0; t < 120; t++) m.think(1, sense(3)); expect(m.health).toBe(100);
  });
  it('walks round the truck to the far door, never through it', () => {
    for (const yaw of [0, 1.1, -2.5]) for (const [l, a] of [[1.7, 0], [1.7, -2], [1.6, 2.5], [0, 5], [0.3, -5], [-1.8, -2]]) {
      const car = { x: 10, z: -4, yaw }, me = onCar(car, l, a), door = onCar(car, DOOR.left, DOOR.ahead); let there = false;
      for (let i = 0; i < 400 && !there; i++) {
        const to = toDoor(car, me), d = Math.hypot(to.x - me.x, to.z - me.z) || 1, dx = me.x - car.x, dz = me.z - car.z;
        me.x += ((to.x - me.x) / d) * Math.min(d, 0.07); me.z += ((to.z - me.z) / d) * Math.min(d, 0.07);
        const left = dx * Math.cos(yaw) - dz * Math.sin(yaw), on = dx * Math.sin(yaw) + dz * Math.cos(yaw);
        expect(Math.abs(left) < SIZE.half && on < SIZE.front && on > SIZE.back).toBe(false); there = Math.hypot(door.x - me.x, door.z - me.z) < 0.3;
      }
      expect(there).toBe(true);
    }
  });
  it('comes back from a save, and old saves have a new one', () => {
    const k: Kept = { x: 5, z: 6, yaw: 1, health: 40, order: 'follow', manner: 'passive', met: true };
    expect(keptOf(JSON.parse(JSON.stringify(k)), FIRST, 800)).toEqual(k); expect(keptOf(undefined, FIRST, 800)).toEqual(FIRST); expect(keptOf({ ...k, x: 9999 }, FIRST, 800)).toEqual(FIRST);
    expect(keptOf({ x: 1, z: 2, health: -4, order: 'dance', manner: 3 }, FIRST, 800)).toEqual({ x: 1, z: 2, yaw: 0, health: 1, order: 'wait', manner: 'protective', met: false });
  });
  it('shows on the round map, at its edge when far off', () => {
    const o = { x: 0, y: 0, z: 0 }; expect(marker(o, { x: 40, y: 0, z: 0 })).toEqual({ u: 0.25, v: 0, edge: false }); const f = marker(o, { x: 0, y: 0, z: 900 }); expect([f.v, f.edge]).toEqual([0.46, true]);
  });
});
