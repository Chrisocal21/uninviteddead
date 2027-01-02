import { beforeAll, describe, expect, it } from 'vitest';
import { Herds, type Animal, type Spill } from '../src/animals/herds';
import { beastFrom, beastOf, packBeast } from '../src/animals/share';
import { Trail } from '../src/animals/trail';
import { HURT } from '../src/camp/numbers';
import { NATURE } from '../src/animals/kinds';
import { concreteLand } from './concreteLand';

let land: Awaited<ReturnType<typeof concreteLand>>; beforeAll(async () => { land = await concreteLand(); });
const ONE = (x: number, z: number, count = 3) => [{ name: 'Test', count, feed: { x, z, r: 8 }, cover: { x: x + 40, z, r: 8 } }], walks = (x: number, z: number, running = false) => ({ x, z, crouching: false, running, moving: true });
/** A herd on the east bank, and one of them hit from 20 m off. */
const shot = (seed = 1, where: 'body' | 'heart' | 'head' = 'body', at = { x: 300, z: -190 }) => { const h = new Herds(land.place, 8, seed, ONE(at.x, at.z)), a = h.animals[1], from = { x: a.x - 20, z: a.z }, spilt: Spill[] = [], start = { x: a.x, z: a.z }; const dead = h.strike(a, 25, from, where), run = (secs: number, you: ReturnType<typeof walks> | null = null, until: () => boolean = () => false) => { let t = 0; for (; t < secs && !until(); t += 0.05) { h.update(0.05, 8, from, you); spilt.push(...h.spilled.map((s) => ({ ...s }))); } return t; }; return { h, a, from, spilt, start, dead, run }; };
const far = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
describe('where you hit a deer', () => {
  it('the head drops it at once, the heart within a few steps, and anywhere else it runs off', () => {
    expect(shot(1, 'head').dead).toBe(true); const s = shot(1, 'heart'); expect(s.dead).toBe(false); s.run(5, null, () => s.a.state === 'dead'); expect(s.a.state).toBe('dead'); expect(far(s.a, s.start)).toBeLessThan(HURT.steps[1] + 0.5); expect(shot().a.state).toBe('flee');
  });
  it('a second hit brings it down, and a rabbit dies of any', () => { const s = shot(); s.run(1); expect(s.h.strike(s.a, 5, s.from)).toBe(true); const r = new Herds(land.place, 8, 1, [{ ...ONE(300, -190)[0], kind: 'rabbit' }]); expect(r.strike(r.animals[0], 1, { x: 0, z: 0 })).toBe(true); });
  it('leaves boar and bears as they were', () => { const h = new Herds(land.place, 8, 1, [{ ...ONE(300, -190)[0], kind: 'boar' }]), b = h.animals[0]; expect(h.strike(b, 25, { x: 290, z: -190 }, 'head')).toBe(false); expect(b.state).toBe('charge'); expect(b.bleeds).toBe(false); });
  it('tells them apart by the line of the bullet', () => {
    const h = new Herds(land.place, 8, 1, ONE(300, -190, 1)), a = h.animals[0]; Object.assign(a, { yaw: 0, graze: false, down: 0, bed: false, speed: 0 }); const from = (up: number, on: number) => h.hit({ x: a.x - 20, y: a.y + up, z: a.z + on }, { x: 1, y: 0, z: 0 }, 60), k = a.size, high = NATURE.deer.high * k;
    expect(from(high + 0.57 * k, 0.62 * k)?.where).toBe('head'); expect(from(high - 0.05, 0.19 * k)?.where).toBe('heart'); expect(from(high, -0.5 * k)?.where).toBe('body'); expect(from(high + 0.36 * k, 0.5 * k)?.where).toBe('body'); expect(from(high + 1.2, 0)).toBeNull(); expect(from(high - 0.7 * k, 0.1)).toBeNull();
    expect(h.hit({ x: a.x, y: a.y + high - 0.05, z: a.z - 20 }, { x: 0, y: 0, z: 1 }, 60)?.where).toBe('body'); expect(h.hit({ x: a.x, y: a.y + high - 0.05, z: a.z + 20 }, { x: 0, y: 0, z: -1 }, 60)?.where).toBe('heart');
  });
});
describe('a hurt deer', () => {
  it('runs 80 to 150 m over dry, open ground, and lies down', () => {
    let short = 0; const spots = [[300, -190], [60, -550], [-110, 490], [-455, 350]] as const; for (const [x, z] of spots) for (let seed = 1; seed <= 6; seed++) {
      const s = shot(seed, 'body', { x, z }), wet: number[] = []; let gone = 0, was = { ...s.start }; s.run(60, null, () => { gone += far(s.a, was); was = { x: s.a.x, z: s.a.z }; if (land.wet(s.a.x, s.a.z) || land.house(s.a.x, s.a.z) < 0) wet.push(1); return s.a.state === 'lame'; });
      expect(s.a.state, `${x} ${z} ${seed}`).toBe('lame'); expect(wet).toEqual([]); expect(gone).toBeLessThan(HURT.runs[1] + 2); if (gone < HURT.runs[0] - 2) short++;
      for (let i = 1; i < s.spilt.length; i++) expect(far(s.spilt[i], s.spilt[i - 1])).toBeLessThan(HURT.every[1] + 2); expect(far(s.spilt.at(-1)!, s.a)).toBeLessThan(HURT.every[1] + 2);
    } expect(short).toBe(0);
  });
  it('lets you come slowly, and gets up once more if you come running', () => {
    const s = shot(); s.run(60, null, () => s.a.state === 'lame'); const at = { x: s.a.x, z: s.a.z }, n = s.spilt.length; s.run(3, walks(at.x + 3, at.z)); expect(s.a.state).toBe('lame'); expect(s.h.lame(at, 2)).toBe(s.a);
    s.run(1, walks(at.x + 8, at.z, true)); expect(s.a.state).toBe('flee'); s.run(40, null, () => s.a.state === 'lame'); expect(far(s.a, at)).toBeGreaterThan(8); expect(s.spilt.length).toBeGreaterThan(n + 5); const then = { x: s.a.x, z: s.a.z }; s.run(3, walks(then.x + 8, then.z, true)); expect(s.a.state).toBe('lame');
  });
  it('the knife ends it without scaring the others, and without anybody it dies after two hours', () => {
    const s = shot(); s.run(60, null, () => s.a.state === 'lame'); const others = s.h.animals.filter((o) => o !== s.a); for (const o of others) Object.assign(o, { x: s.a.x + 5, z: s.a.z, state: 'stand', startle: 0 }); expect(s.h.strike(s.a, 999, s.from, 'finish')).toBe(true); expect(others.every((o) => (o as Animal & { startle: number }).startle === 0)).toBe(true);
    const t = shot(2); t.run(60, null, () => t.a.state === 'lame'); const secs = t.run(200, null, () => t.a.state === 'dead'); expect(secs).toBeGreaterThan(HURT.dies * 60 - 2); expect(secs).toBeLessThan(HURT.dies * 60 + 2);
  });
  it('is told to the other player whole', () => { const s = shot(); const b = beastFrom(s.a, 1); expect(beastOf(packBeast(b))).toMatchObject({ state: 'flee', bleeds: true }); s.run(60, null, () => s.a.state === 'lame'); expect(beastOf(packBeast(beastFrom(s.a, 1)))).toMatchObject({ state: 'lame', bleeds: true, bed: true, taken: false }); });
  it('can be put in front of you with its trail', () => { const h = new Herds(land.place, 8, 1, ONE(300, -190)), p = { x: 300, z: -185 }, all = h.bring('deer', p, { x: 295, z: -185 }, 'hurt')!; expect(all.length).toBeGreaterThan(15); expect(far(all[0], p)).toBeLessThan(3); expect(h.animals.some((a) => a.state === 'lame')).toBe(true); });
});
describe('its trail', () => {
  const trail = () => { const t = new Trail(); for (let n = 0; n < 5; n++) t.add({ i: 3, n, x: n * 4, z: 0, h: 10 }); return t; }, look = (t: Trail, x: number, low = true, helps = true, secs = 1) => { for (let k = 0; k < secs; k += 0.05) t.update(0.05, { x, z: 0 }, low, helps); return t.next?.n ?? null; };
  it('shows the next spot when you crouch by one, and only then', () => { const t = trail(); expect(look(t, 0.5, false)).toBeNull(); expect(look(t, 0.5)).toBe(1); expect(look(t, 4)).toBe(2); expect(look(t, 4, false, true, HURT.shows + 2)).toBeNull(); expect(look(t, 16)).toBeNull(); expect(look(t, -6)).toBe(0); expect(look(t, -20, true, true, 9)).toBeNull(); });
  it('can be switched off', () => { expect(look(trail(), 0.5, true, false)).toBeNull(); });
  it('is gone after a day', () => { const t = trail(); t.fade(10 + HURT.dries - 1); expect(t.size).toBe(5); t.fade(10 + HURT.dries + 1); expect(t.size).toBe(0); });
  it('comes over to the other player as it is', () => { const a = trail(), b = new Trail(); for (const [k, v] of a.rows()) expect(b.hear(k, v)).toBe(true); expect(b.rows()).toEqual(a.rows()); expect(b.hear('tree:1,2', [1])).toBeNull(); });
});
