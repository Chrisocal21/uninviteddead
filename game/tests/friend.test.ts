import { describe, expect, it } from 'vitest';
import { SIZE, onCar } from '../src/car/car';
import { Pack, hand } from '../src/loot/loot';
import { Companion, DOOR, FIRST, THEIRS, UP, keptOf, through, toDoor, type Foe, type Kept, type Sense } from '../src/friend/companion';
import { marker } from '../src/hud/rules';

const mate = (k: Partial<Kept> = {}) => new Companion({ ...FIRST, met: true, order: 'follow', stance: 'close', ...k });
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
  it('never hits through you: it comes round, and holds back when you step into the blow', () => {
    for (const blade of ['hatchet', 'hunting', 'stone'] as const) for (const x of [-0.5, 0, 0.3]) {
      const f: Foe = { x, z: -0.9, hunts: true }, m = mate({ weapon: blade, pack: [{ id: blade === 'hatchet' ? 'hatchet' : blade, n: 1 }] as Kept['pack'] }), me = { x: 0.1, z: 1 }; let hit = 0;
      for (let t = 0; t < 6 && !hit; t += DT) { const a = m.think(DT, { ...sense(0, { foes: [f] }), me }); if (a.to) { const d = Math.hypot(a.to.x - me.x, a.to.z - me.z) || 1, k = Math.min(1, (3 * DT) / d); me.x += (a.to.x - me.x) * k; me.z += (a.to.z - me.z) * k; } if (a.hit) { hit++; expect(through(me, f, { x: 0, z: 0 })).toBe(false); } }
      expect(hit, `${blade} ${x}`).toBe(1);
    }
    const f: Foe = { x: 0, z: 3.5, hunts: true }, m = mate(); let hits = 0, began = false;
    for (let t = 0; t < 0.6; t += DT) { const s = sense(2.5, { foes: [f] }); if (t > 0.1) Object.assign(s.you, { x: 0.1, z: 3.1 }); if (m.think(DT, s).hit) hits++; began ||= m.swing !== null; } expect([began, hits]).toEqual([true, 0]);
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
    const k: Kept = { x: 5, z: 6, yaw: 1, health: 40, order: 'follow', manner: 'passive', met: true, pack: [{ id: 'stone', n: 1 }, { id: 'beans', n: 2 }], weapon: 'stone', trip: { went: 30, back: 32.5, places: 4 } };
    expect(keptOf(JSON.parse(JSON.stringify(k)), FIRST, 800)).toEqual(k); expect(keptOf(undefined, FIRST, 800)).toEqual(FIRST); expect(keptOf({ ...k, x: 9999 }, FIRST, 800)).toEqual(FIRST);
    expect(keptOf({ x: 1, z: 2, health: -4, order: 'dance', manner: 3 }, FIRST, 800)).toEqual({ x: 1, z: 2, yaw: 0, health: 1, order: 'wait', manner: 'protective', met: false, pack: [{ id: 'hatchet', n: 1 }], weapon: 'hatchet', trip: null });
    const junk = keptOf({ ...k, pack: [null, { id: 'nope', n: 1 }, { id: 'beans', n: 1e9 }], weapon: 'spoon' }, FIRST, 800); expect(junk.pack.length).toBeLessThanOrEqual(THEIRS); expect(junk.weapon).toBe('hatchet'); expect(junk.pack.some((s) => s.id === 'hatchet')).toBe(true);
  });
  it('has a pack of their own, and fights with what you give them', () => {
    const m = mate({ pack: [{ id: 'hatchet', n: 1 }] }), you = new Pack(); you.add({ id: 'hunting', n: 1 }); expect(m.weapon).toBe('hatchet'); expect(m.wield('hunting')).toBe(false); expect(m.parts('hatchet')).toBe(false);
    expect(hand(you, m.pack, 0)).toBe(1); expect(you.stacks).toEqual([]); expect(m.wield('hunting')).toBe(true); expect(m.weapon).toBe('hunting'); expect(m.parts('hunting')).toBe(true);
    hand(m.pack, you, m.pack.stacks.findIndex((s) => s.id === 'hunting')); expect(m.weapon).toBe('hatchet'); expect(m.parts('hatchet')).toBe(false);
  });
  it('hands over one or all, and only what fits', () => {
    const a = new Pack(), b = new Pack(1); a.add({ id: 'beans', n: 3 }); a.add({ id: 'water', n: 1 }); expect(hand(a, b, 0, false)).toBe(1); expect(a.count('beans')).toBe(2); expect(hand(a, b, 1)).toBe(0); expect(a.count('water')).toBe(1); expect(hand(a, b, 0)).toBe(2); expect(b.count('beans')).toBe(3); expect(hand(a, b, 9)).toBe(0);
  });
  it('goes where they are sent, searches there, and fights first', () => {
    const m = mate({ order: 'follow' }), job = { x: 5, z: 0, reach: 0.4, at: { x: 6, z: 0 } }, s = { ...sense(2), job };
    const a = m.think(DT, s); expect(a.to).toMatchObject({ x: 5, z: 0 }); expect(a.work).toBe(false); const b = m.think(DT, { ...s, job: { ...job, x: s.me.x, z: s.me.z } }); expect(b.work).toBe(true); expect(b.face).toEqual({ x: 6, z: 0 });
    const c = m.think(DT, { ...s, foes: [{ x: s.me.x + 3, z: s.me.z, hunts: true }] }); expect(c.work).toBe(false); expect(m.after).not.toBeNull();
  });
  it('sees to a bad wound with what is in their pack, once it is quiet', () => {
    const m = mate({ health: 40, pack: [{ id: 'hatchet', n: 1 }, { id: 'bandage', n: 1 }] }); m.hurt(1); let used = 0;
    for (let i = 0; i < 3 / DT; i++) if (m.think(DT, sense(2)).used) used++; expect(used).toBe(0); for (let i = 0; i < 3 / DT; i++) if (m.think(DT, sense(2)).used) used++; expect(used).toBe(1); expect(m.health).toBeGreaterThan(70); expect(m.pack.count('bandage')).toBe(0);
  });
  it('shows on the round map, at its edge when far off', () => {
    const o = { x: 0, y: 0, z: 0 }; expect(marker(o, { x: 40, y: 0, z: 0 })).toEqual({ u: 0.25, v: 0, edge: false }); const f = marker(o, { x: 0, y: 0, z: 900 }); expect([f.v, f.edge]).toEqual([0.46, true]);
  });
});
