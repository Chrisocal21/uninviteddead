import { describe, expect, it } from 'vitest';
import { Arms, BOLT, GUNS, bolted, strayOf, twoHands, type GunId } from '../src/gun/rules';
import { hotbar } from '../src/hud/rules';
import { ITEMS, Pack } from '../src/loot/loot';
import { restore } from '../src/save/save';

/** The rifle in your hands, with this many in it and this many in your pack. */
const armed = (loaded: number, rounds: number, guns: readonly GunId[] = ['pistol', 'shotgun', 'pump', 'rifle']) => { const a = new Arms({ pistol: 24, shotgun: 6, pump: 6, rifle: rounds }, () => ['hunting'], undefined, () => guns); a.id = 'rifle'; a.ammo.rifle = loaded; return a; };
const run = (a: Arms, seconds: number) => { const out: string[] = []; for (let t = 0; t < seconds; t += 1 / 60) out.push(...a.update(1 / 60, {})); return out; };
const each = GUNS.rifle.each!, still = { speed: 0, grounded: true, crouched: 0, prone: 0, heat: 0 };

describe('the hunting rifle', () => {
  it('has its bolt worked after each shot, and only then shoots again', () => {
    const a = armed(4, 0); expect(a.update(0.016, { fire: true })).toEqual(['shot']); expect(a.update(0.016, { fire: true })).toEqual([]); expect(run(a, BOLT.after + 0.05)).toEqual(['rack']); expect(a.racking).toBeGreaterThan(0);
    expect(a.update(0.016, { fire: true })).toEqual([]); run(a, GUNS.rifle.between); expect(a.racking).toBeNull(); expect(a.update(0.016, { fire: true })).toEqual(['shot']); expect(a.ammo.rifle).toBe(2); expect(BOLT.after + BOLT.takes).toBeLessThan(GUNS.rifle.between);
  });
  it('turns its handle up before the bolt slides, and home again before it goes down', () => {
    let far = 0; for (let i = 0; i <= 200; i++) { const { up, back, hand } = bolted(i / 200); if (back > 0.05) expect(up).toBeGreaterThan(0.95); if (up > 0.05) expect(hand).toBeGreaterThan(0.95); far = Math.max(far, back); } expect(far).toBe(1); for (const k of [0, 1]) expect(bolted(k)).toEqual({ up: 0, back: 0, hand: 0 });
  });
  it('takes four rounds, one at a time, and an empty one needs no more than shutting it', () => { const a = armed(0, 9); a.update(0.016, { reload: true }); expect(run(a, BOLT.first + 4 * each + 1)).toEqual(['loaded', 'loaded', 'loaded', 'loaded']); expect([a.ammo.rifle, a.spare.rifle, a.reloading]).toEqual([4, 5, null]); });
  it('lets you stop after a round and shoot', () => { const a = armed(1, 9); a.update(0.016, { reload: true }); expect(run(a, BOLT.first + each + 0.2)).toEqual(['loaded']); a.update(0.016, { fire: true }); expect(a.reloading).toBeNull(); expect(run(a, BOLT.home + 0.1)[0]).toBe('shot'); expect([a.ammo.rifle, a.spare.rifle]).toEqual([1, 8]); });
  it('hits where you look at 150 m, and hardly anything from the hip', () => { const aimed = strayOf(GUNS.rifle, { aim: 1, ...still }), hip = strayOf(GUNS.rifle, { aim: 0, ...still, speed: 3 }); expect(Math.tan(aimed) * 150).toBeLessThan(0.12); expect(hip).toBeGreaterThan(strayOf(GUNS.pistol, { aim: 0, ...still, speed: 3 }) * 1.4); });
  it('shares a key and a place on the screen with the shotguns', () => { const a = armed(4, 9); a.id = 'pistol'; const seen: string[] = []; for (let i = 0; i < 4; i++) { a.update(0.016, { pick: 'shotgun' }); run(a, 1); seen.push(a.id); } expect(new Set(seen.slice(0, 3)).size).toBe(3); expect(seen[3]).toBe(seen[0]); expect(twoHands('rifle')).toBe(true); expect(hotbar(new Pack(), { held: 'rifle', shotgun: 'rifle', food: 90, water: 90, health: 90, using: null })[1]).toMatchObject({ name: 'Hunting rifle', on: true }); });
  it('takes rounds of its own out of your pack', () => { const p = new Pack(); p.add({ id: 'rifle', n: 1 }); p.add({ id: 'riflerounds', n: 9 }); p.add({ id: 'shells', n: 3 }); expect(p.guns()).toContain('rifle'); const s = p.spare(); expect([s.rifle, s.shotgun]).toEqual([9, 3]); s.rifle -= 4; expect([p.count('riflerounds'), p.count('shells')]).toEqual([5, 3]); expect(ITEMS.riflerounds.kind).toBe('ammo'); });
  it('is kept in a save, and an old save still loads', () => {
    const s = restore(JSON.parse(JSON.stringify({ hours: 30, home: { x: 1, z: 2 }, held: 'rifle', ammo: { pistol: 7, shotgun: 1, pump: 4, rifle: 3 }, pack: [{ id: 'rifle', n: 1 }, { id: 'riflerounds', n: 6 }], rifle: true, saw: true })))!; expect(s.held).toBe('rifle'); expect(s.ammo.rifle).toBe(3); expect(s.rifle).toBe(true); expect(s.pack.length).toBe(2);
    const old = restore({ hours: 30, home: { x: 1, z: 2 }, held: 'pump', ammo: { pistol: 7, shotgun: 1, pump: 2 } })!; expect(old.ammo).toEqual({ pistol: 7, shotgun: 1, pump: 2, rifle: 0 }); expect('rifle' in old).toBe(false);
  });
});
