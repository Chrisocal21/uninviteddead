import { describe, expect, it } from 'vitest';
import { POINT, REST, Rest, seatBy, worthPointing } from '../src/friend/rest';
import { Mind } from '../src/zombie/mind';
import { FOLDS, moveFor } from '../src/player/moves';

const run = (r: Rest, secs: number, may: boolean, there = true, hurry = false) => { for (let t = 0; t < secs; t += 0.05) r.update(0.05, may, there, hurry); };
describe('a companion with nothing to do', () => {
  it('sits down by a fire once it is quiet, and stays there', () => {
    const r = new Rest(); run(r, REST.quiet - 1, true); expect(r.on).toBe(false); run(r, 1.5, true); expect(r.shows?.move).toBe('rise'); // backwards is sitting down
    const a = r.shows!.at; run(r, 0.5, true); expect(r.shows!.at).toBeLessThan(a); run(r, 4, true); expect(r.shows?.move).toBe('warm'); run(r, 60, true); expect(r.shows?.move).toBe('warm');
  });
  it('gets up when you go, and faster when it has to', () => {
    const up = (hurry: boolean) => { const r = new Rest(); run(r, 15, true); let t = 0; while (t < 9) { r.update(0.05, false, true, hurry); t += 0.05; if (!r.on) break; } return t; };
    expect(up(false)).toBeLessThan(2.3); expect(up(true)).toBeLessThan(1.2); const r = new Rest(); run(r, 7, true); run(r, 3, false); expect(r.on).toBe(false); // half way down
  });
  it('waits until it is at its spot, on its own side of the fire', () => {
    const r = new Rest(); run(r, 20, true, false); expect(r.on).toBe(false); expect(r.ready).toBe(true); const p = seatBy({ x: 5, z: 5 }, { x: 9, z: 5 }); expect(p.x).toBeCloseTo(5 + REST.from); expect(p.z).toBeCloseTo(5);
  });
  it('points out the nearest that nobody has noticed, once', () => {
    const me = { x: 0, z: 0 }, f = (x: number, hunts = false) => ({ x, z: 0, hunts }), a = f(20), b = f(15), told = new Set([b]);
    expect(worthPointing(me, [a, b], new Set(), () => true)).toBe(b); expect(worthPointing(me, [a, b], told, () => true)).toBe(a); expect(worthPointing(me, [a], new Set(), () => false)).toBeNull();
    expect(worthPointing(me, [f(POINT.near - 1), f(POINT.far + 1)], new Set(), () => true)).toBeNull(); expect(worthPointing(me, [a, f(12, true)], new Set(), () => true)).toBeNull();
  });
  it('folds its arms only with nothing in its hands', () => {
    const s = { grounded: true, climbing: null, prone: 0, crouched: 0, lean: 0, bash: null, reload: null, aiming: false, use: null, down: false, gun: 'hunting' } as unknown as Parameters<typeof moveFor>[0], a = { speed: 0, still: FOLDS.from + 1, vault: false, hurt: false };
    expect(moveFor(s, a)).toMatchObject({ move: 'arms_folded', away: true }); expect(moveFor({ ...s, gun: 'pistol' }, a)?.move).toBe('idle'); expect(moveFor({ ...s, light: true }, a)?.move).not.toBe('arms_folded'); expect(moveFor({ ...s, foes: true }, a)?.move).toBe('stance'); expect(moveFor({ ...s, points: true }, a)?.move).toBe('point');
  });
});
describe('the dead and a dead animal', () => {
  it('goes to it, kneels, and leaves it for you', () => {
    const m = new Mind('walker', () => 0.5), me = { x: 0, z: 0 }, meal = { x: 10, z: 0 }, far = { x: 500, z: 0 };
    m.update(0.1, { me, you: far, sees: false, noise: null, meal }); expect(m.goal).toEqual(meal); expect(m.feeds).toBe(false);
    me.x = 9.3; m.update(0.1, { me, you: far, sees: false, noise: null, meal }); expect(m.feeds).toBe(true); expect(m.pace).toBe(0);
    m.update(0.1, { me, you: { x: 14, z: 0 }, sees: true, noise: null, meal }); expect(m.state).toBe('hunt'); expect(m.feeds).toBe(false);
  });
  it('does not smell one a long way off', () => { const m = new Mind('walker', () => 0.5); m.update(0.1, { me: { x: 0, z: 0 }, you: { x: 500, z: 0 }, sees: false, noise: null, meal: { x: 90, z: 0 } }); expect(m.goal).toBeNull(); });
});
