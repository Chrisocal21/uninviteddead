import { describe, expect, it } from 'vitest';
import { Arms, BASH, HELD_IDS, MELEE, MELEE_IDS, isGun, swingOf, type MeleeId } from '../src/gun/rules';
import { Swings, swingAt, wayOf } from '../src/gun/swing';
import { Pack } from '../src/loot/loot';

const armed = (...blades: MeleeId[]) => new Arms({ pistol: 20, shotgun: 5 }, () => blades);
const run = (a: Arms, seconds: number, w = {}) => { const out: string[] = []; for (let t = 0; t < seconds; t += 1 / 60) out.push(...a.update(1 / 60, w)); return out; };
describe('knives and the hatchet', () => {
  it('have to be found before they can be held', () => {
    const k = new Pack(), a = new Arms(k.spare(), () => k.blades());
    expect(a.update(0.1, { pick: 'melee' })).toEqual([]); expect(a.id).toBe('pistol');
    k.add({ id: 'bat', n: 1 }); expect(k.blades()).toEqual([]);
    k.add({ id: 'hatchet', n: 1 }); expect(a.update(0.1, { pick: 'melee' })).toEqual(['swap']); expect(a.id).toBe('hatchet'); expect(a.update(0.1, { pick: 'melee' })).toEqual([]);
  });
  it('take turns on the same key, and come after the guns on the wheel', () => {
    const a = armed('hunting', 'hatchet'), seen: string[] = [];
    for (let i = 0; i < 3; i++) { a.update(0.1, { pick: 'melee' }); seen.push(a.id); } expect(seen).toEqual(['hunting', 'hatchet', 'hunting']);
    a.update(0.1, { pick: 'pistol' }); seen.length = 0; for (let i = 0; i < 4; i++) { a.update(0.1, { swap: true }); seen.push(a.id); } expect(seen).toEqual(['shotgun', 'hunting', 'hatchet', 'pistol']);
  });
  it('land once for each click, and use no rounds', () => {
    for (const id of MELEE_IDS) {
      const a = armed(id); a.update(0.1, { pick: 'melee' }); expect(a.update(0.1, { fire: true })).toEqual([]); run(a, 0.5); // not while it is still coming up
      expect(a.update(1 / 60, { fire: true })).toEqual(['swing']); expect(run(a, MELEE[id].lands - 0.03, { fire: true })).toEqual([]); expect(run(a, 0.08)).toEqual(['bash']);
      run(a, 1); expect(a.bashing).toBeNull(); expect(a.update(1, { reload: true })).toEqual([]); expect([a.reloading, a.shots, a.ammo.pistol, a.spare.pistol]).toEqual([null, 0, 12, 20]);
    }
  });
  it('each have a reason to be picked', () => {
    const blows = (id: MeleeId) => Math.ceil(100 / MELEE[id].damage), rate = (s: { damage: number; seconds: number }) => s.damage / s.seconds;
    expect(MELEE_IDS.map(blows)).toEqual([3, 4, 2]); for (const id of ['hunting', 'hatchet'] as const) expect(rate(MELEE[id])).toBeGreaterThan(rate(BASH)); // better than a gun butt
    expect(MELEE.hatchet.shove).toBe(true); expect(MELEE.hunting.shove).toBe(false); expect(MELEE.hunting.seconds).toBeLessThan(MELEE.hatchet.seconds);
  });
});
describe('a swing', () => {
  it('starts and ends at rest, and is furthest forward as it lands', () => {
    for (const id of HELD_IDS) for (const n of [1, 2]) {
      const { seconds, lands } = swingOf(id), all = Array.from({ length: 101 }, (_, i) => swingAt(id, i / 100, n)), far = all.reduce((b, p, i) => (p[2] < all[b][2] ? i : b), 0) / 100;
      for (const v of [...all[0], ...all[100], ...swingAt(id, null, n)]) expect(v).toBeCloseTo(0, 5);
      expect(Math.abs(far * seconds - lands)).toBeLessThan(0.07); expect(all.some((p) => p[2] > 0.02)).toBe(true);
      for (let i = 1; i <= 100; i++) for (let j = 0; j < 6; j++) expect(Math.abs(all[i][j] - all[i - 1][j])).toBeLessThan(0.2); // no jumps
    }
  });
  it('is not the same twice running with a knife', () => { const s = new Swings(), n: number[] = []; for (const k of [null, 0.1, 0.5, null, 0.1, 0.9, 0.05]) n.push(s.see(k)); expect(n).toEqual([0, 1, 1, 1, 2, 2, 3]); expect(wayOf('stone', 1)).not.toBe(wayOf('stone', 2)); expect(wayOf('hatchet', 1)).toBe(wayOf('hatchet', 2)); expect(HELD_IDS.filter(isGun)).toEqual(['pistol', 'shotgun']); });
});
