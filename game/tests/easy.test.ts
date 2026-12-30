import { describe, expect, it } from 'vitest';
import { ABOUT } from '../src/friend/easy';
import { Companion, FIRST, type Foe, type Kept, type Sense } from '../src/friend/companion';

const DT = 1 / 30, far = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z), turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** The same dice every time. */
const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const mate = (seed = 7, k: Partial<Kept> = {}) => new Companion({ ...FIRST, met: true, order: 'follow', ...k }, dice(seed));
type You = Sense<Foe>['you'];
const still = (yaw = 0): You => ({ x: 0, z: 0, yaw, speed: 0, running: false, crouched: false, down: false });
/** They walk and turn as `friend.ts` has them do it, and every frame is written down. `eyes`: they look at you. `body`: how far they are turned away from you (rad). */
function live(m: Companion, seconds: number, you: You, me: { x: number; z: number; yaw: number }, more: Partial<Sense<Foe>> = {}, moves: (t: number) => void = () => {}) {
  const log: { t: number; gap: number; speed: number; eyes: boolean; body: number; x: number; z: number; run: boolean }[] = [];
  for (let t = 0; t < seconds; t += DT) {
    moves(t); const a = m.think(DT, { me, you, foes: [], clear: () => true, ...more }), at = a.to ?? a.face; let speed = 0;
    if (at) { const want = Math.atan2(me.x - at.x, me.z - at.z), off = turn(me.yaw, want); me.yaw += Math.sign(off) * Math.min(Math.abs(off), DT * (a.to ? 4.5 : 2.4)); if (a.to) speed = Math.max(0, Math.cos(off)) * (a.pace ?? 1) * (a.run ? 7.2 : 4.4); }
    me.x -= Math.sin(me.yaw) * speed * DT; me.z -= Math.cos(me.yaw) * speed * DT;
    log.push({ t, gap: far(me, you), speed, eyes: !a.eyes, body: Math.abs(turn(me.yaw, Math.atan2(me.x - you.x, me.z - you.z))), x: me.x - you.x, z: me.z - you.z, run: a.run });
  }
  return log;
}
const share = <T>(all: T[], is: (t: T) => boolean) => all.filter(is).length / all.length;
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

describe('a companion left to themself', () => {
  it('is how a new game and an old save have them', () => expect(mate().stance).toBe('easy'));
  it('walks beside you and not in your steps, and keeps going as long as you do', () => {
    for (const s of SEEDS) {
      const you = { ...still(), speed: 4.4 }, me = { x: 0.4, z: 3, yaw: 0 }, log = live(mate(s), 30, you, me, {}, () => { you.z -= 4.4 * DT; }).filter((l) => l.t > 6); // you walk along minus z
      expect(share(log, (l) => Math.abs(l.x) > 1.2 && l.z > -1.5 && l.z < 3)).toBeGreaterThan(0.9); expect(share(log, (l) => l.speed > 2)).toBeGreaterThan(0.95); expect(Math.min(...log.map((l) => l.gap))).toBeGreaterThan(1.2);
    }
  });
  it('keeps to your pace when you stroll, and runs when you run', () => {
    const you = { ...still(), speed: 1.8 }, me = { x: 2, z: 1, yaw: 0 }, slow = live(mate(), 25, you, me, {}, () => { you.z -= 1.8 * DT; }).filter((l) => l.t > 6); expect(slow.reduce((n, l) => n + l.speed, 0) / slow.length).toBeLessThan(2.4); expect(Math.max(...slow.map((l) => l.gap))).toBeLessThan(5);
    Object.assign(you, { speed: 7.2, running: true }); const fast = live(mate(), 12, you, me, {}, () => { you.z -= 7.2 * DT; }).filter((l) => l.t > 3); expect(share(fast, (l) => l.run)).toBeGreaterThan(0.6); expect(Math.max(...fast.map((l) => l.gap))).toBeLessThan(9);
  });
  it('does not stare: eyes and body are mostly on something else while you stand about', () => {
    for (const s of SEEDS) {
      const log = live(mate(s), 120, still(), { x: 1.6, z: 2, yaw: 0.6 }, {}); // not right in front of you
      expect(share(log, (l) => l.eyes)).toBeLessThan(0.2); expect(share(log, (l) => l.eyes)).toBeGreaterThan(0.01); expect(share(log, (l) => l.body < 0.5)).toBeLessThan(0.35);
    }
  });
  it('strolls a few steps now and then, stays near and keeps out of your way', () => {
    for (const s of SEEDS) {
      const log = live(mate(s), 120, still(), { x: 1.6, z: 2, yaw: 0 }); let strolls = 0; log.forEach((l, i) => { if (i && l.speed > 0 && !log[i - 1].speed) strolls++; });
      expect(strolls).toBeGreaterThan(4); expect(strolls).toBeLessThan(22); expect(share(log, (l) => l.speed === 0)).toBeGreaterThan(0.6); expect(Math.max(...log.map((l) => l.gap))).toBeLessThan(ABOUT.goes); expect(Math.min(...log.slice(60).map((l) => l.gap))).toBeGreaterThan(1.2);
    }
  });
  it('waits a moment before it moves off after you, and is not glued to your heels', () => {
    const you = still(), me = { x: 2, z: 1, yaw: 0 }, m = mate(3); live(m, 2, you, me); you.speed = 4.4; const log = live(m, 1, you, me, {}, () => { you.z -= 4.4 * DT; }); expect(log.slice(0, 5).every((l) => l.speed === 0)).toBe(true); expect(log[log.length - 1].speed).toBeGreaterThan(1);
  });
  it('goes behind you where there is no room beside you, and when you sneak', () => {
    for (const more of [{ free: (p: { x: number }) => Math.abs(p.x) < 1 }, {}]) { const you = { ...still(), speed: 2, crouched: !more.free }, me = { x: 0.3, z: 3, yaw: 0 }, log = live(mate(), 20, you, me, more, () => { you.z -= 2 * DT; }).filter((l) => l.t > 5); expect(share(log, (l) => Math.abs(l.x) < 0.9 && l.z > 1)).toBeGreaterThan(0.9); }
  });
  it('has your back when the dead come, and goes back to their own ways once it is over', () => {
    const f: Foe = { x: 0, z: -19, hunts: true }, m = mate(5), you = still(), me = { x: -3, z: -2, yaw: 0 }, log = live(m, 8, you, me, { foes: [f] }); expect(me.z).toBeGreaterThan(1.5); expect(Math.min(...log.map((l) => l.gap))).toBeGreaterThan(0.95);
    const after = live(m, 60, you, me); expect(Math.max(...after.map((l) => Math.hypot(l.x - after[0].x, l.z - after[0].z)))).toBeGreaterThan(1.5);
  });
  it('turns to you when you come up to talk, and not for ever', () => {
    const m = mate(2), you = still(), me = { x: 0, z: -2, yaw: 0 }, log = live(m, 14, you, me); // right in front of you, and you look at them
    const talk = log.filter((l) => l.t > 1.6 && l.t < 4.8); expect(share(talk, (l) => l.eyes && l.body < 0.3)).toBeGreaterThan(0.95); expect(share(log.filter((l) => l.t > 5.5), (l) => l.eyes)).toBeLessThan(0.4);
  });
  it('stays where you told them to wait, and looks about there', () => { for (const s of SEEDS) { const log = live(mate(s, { order: 'wait' }), 60, still(), { x: 2, z: 2, yaw: 0 }); expect(log.every((l) => l.speed === 0)).toBe(true); expect(share(log, (l) => l.eyes)).toBeLessThan(0.25); } });
  it('stays by the fire', () => expect(live(mate(), 60, still(), { x: 2, z: 2, yaw: 0 }, { settled: true }).every((l) => l.speed === 0)).toBe(true));
  it('looks at the dead it can see, now and then', () => { const f: Foe = { x: 25, z: 5, hunts: false }, m = mate(4), me = { x: 2, z: 1, yaw: 0 }; let on = 0, n = 0; for (let t = 0; t < 60; t += DT) { const a = m.think(DT, { me, you: still(), foes: [f], clear: () => true, settled: true }); n++; if (a.eyes?.x === f.x) on++; } expect(on / n).toBeGreaterThan(0.2); expect(on / n).toBeLessThan(0.8); });
});
