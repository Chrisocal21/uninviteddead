import { describe, expect, it } from 'vitest';
import { Arms, BASH, HELD_IDS, KICK, MELEE, MELEE_IDS, SHOVE, stops, turnOf, type MeleeId } from '../src/gun/rules';
import { Swings, kickAt, shoveAt, swingAt, timesOf, wayOf } from '../src/gun/swing';
import { BLOWS, blowAt } from '../src/player/moves';
import { KNOCKED, Mind, REEL } from '../src/zombie/mind';
import { Pack } from '../src/loot/loot';

const armed = (...blades: MeleeId[]) => new Arms({ pistol: 20, shotgun: 5, pump: 0, rifle: 0 }, () => blades, undefined, () => ['pistol', 'shotgun']);
const run = (a: Arms, seconds: number, w = {}) => { const out: string[] = []; for (let t = 0; t < seconds; t += 1 / 60) out.push(...a.update(1 / 60, w)); return out; };
describe('knives and the hatchet', () => {
  it('have to be found before they can be held', () => {
    const k = new Pack(), a = new Arms(k.spare(), () => k.blades());
    expect(a.update(0.1, { pick: 'melee' })).toEqual([]); expect(a.id).toBe('pistol');
    k.add({ id: 'bat', n: 1 }); expect(k.blades()).toEqual([]);
    k.add({ id: 'hatchet', n: 1 }); expect(a.update(0.1, { pick: 'melee' })).toEqual(['swap']); expect(a.id).toBe('hatchet'); expect(a.update(0.1, { pick: 'melee' })).toEqual([]);
  });
  it('are the one you held last when you go back to them, or the one you just took', () => {
    const a = armed('hunting', 'hatchet', 'fireaxe'), melee = () => { a.update(0.1, { pick: 'melee' }); return a.id; }, gun = () => a.update(0.1, { pick: 'pistol' });
    expect(a.blade).toBe('hunting'); melee(); melee(); gun(); expect(a.blade).toBe('hatchet'); expect(melee()).toBe('hatchet');
    gun(); a.took('hunting'); melee(); a.took('fireaxe'); expect(melee()).toBe('fireaxe'); // straight from another one, too
    gun(); a.took('fireaxe'); expect(a.blade).toBe('fireaxe'); expect(melee()).toBe('fireaxe'); expect(melee()).toBe('hunting');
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
    expect(MELEE_IDS.map(blows)).toEqual([3, 4, 2, 2, 3, 3]); for (const id of ['hunting', 'hatchet'] as const) expect(rate(MELEE[id])).toBeGreaterThan(rate(BASH)); // better than a gun butt
    expect(MELEE.hatchet.shove).toBe(true); expect(MELEE.hunting.shove).toBe(false); expect(MELEE.hunting.seconds).toBeLessThan(MELEE.hatchet.seconds);
  });
});
describe('the blows of a knife', () => {
  const round = [1, 2, 3, 4], knives = ['hunting', 'stone'] as const;
  it('are all different, and come to just what the table says over a round', () => { for (const id of knives) { const all = round.map((n) => turnOf(MELEE[id], id, n)), mean = (f: (s: (typeof all)[number]) => number) => all.reduce((t, s) => t + f(s), 0) / 4; expect(mean((s) => s.seconds)).toBeCloseTo(MELEE[id].seconds); expect(mean((s) => s.damage)).toBeCloseTo(MELEE[id].damage); expect(all[0].seconds).toBeLessThan(all[1].seconds); expect(all[3].damage).toBe(Math.max(...all.map((s) => s.damage))); expect(all[3].seconds).toBe(Math.max(...all.map((s) => s.seconds))); } });
  it('bring one of the dead down with as many as before, whichever comes first', () => { for (const id of knives) for (const from of round) { let left = 100, n = 0; while (left > 0) left -= turnOf(MELEE[id], id, from + n++).damage; expect(n, `${id} from ${from}`).toBe(Math.ceil(100 / MELEE[id].damage)); } });
  it('are the same ones you see, with a shove in between or not', () => { const a = armed('hunting'), seen = new Swings(); a.update(0.1, { pick: 'melee' }); run(a, 0.5); for (const w of [{ fire: true }, { bash: true }, { fire: true }, { fire: true }, { fire: true }]) { a.update(1 / 60, w); const n = seen.see(a.bashing); if (!a.off) expect(a.hit).toEqual(timesOf('hunting', null, n)); run(a, 1); seen.see(a.bashing); } });
  it('leave a gun and the hatchet as they are', () => { for (const n of round) { expect(turnOf(BASH, 'pistol', n)).toBe(BASH); expect(turnOf(MELEE.hatchet, 'hatchet', n)).toBe(MELEE.hatchet); } });
});
describe('a shove', () => {
  it('is what the other key does with a blade, and hardly hurts but always knocks them back', () => {
    const a = armed('hunting'); a.update(0.1, { pick: 'melee' }); run(a, 0.5); expect(a.update(1 / 60, { bash: true })).toEqual(['swing']); expect(a.off).toBe('shove'); expect(a.hit).toBe(SHOVE);
    expect(run(a, SHOVE.lands + 0.03)).toEqual(['bash']); run(a, 1); expect(a.bashing).toBeNull(); a.update(1 / 60, { fire: true }); expect(a.off).toBeNull(); expect(a.hit).toEqual(turnOf(MELEE.hunting, 'hunting', 2));
    expect(SHOVE.shove).toBe(true); expect(SHOVE.damage).toBeLessThan(10);
  });
  it('is never one with a gun', () => { const a = armed(); a.update(1 / 60, { bash: true }); expect(a.off).toBeNull(); expect(a.hit).toBe(BASH); });
  it('draws the free hand back, is furthest out as it lands, and ends at rest', () => { const { seconds, lands } = SHOVE; expect(shoveAt(null)).toBe(0); expect(shoveAt(0)).toBeCloseTo(0); expect(shoveAt((lands * 0.45) / seconds)).toBeLessThan(-0.3); expect(shoveAt(lands / seconds)).toBeCloseTo(1); expect(shoveAt(1)).toBeCloseTo(0); });
  it('holds them back longer than a cut does', () => { const m = (shove: boolean) => { const z = new Mind('walker', () => 0.5); z.hurt(5, { x: 0, z: 1 }, shove); return z.reel; }; expect(m(true)).toBe(KNOCKED); expect(m(false)).toBe(REEL); expect(KNOCKED).toBeGreaterThan(REEL); });
});
describe('a raised blade', () => {
  it('turns the shove into a kick: slower, but it sends them further', () => {
    const a = armed('hatchet'); a.update(0.1, { pick: 'melee' }); run(a, 0.5); a.update(1 / 60, { bash: true, guard: true }); expect(a.off).toBe('kick'); expect(a.hit).toBe(KICK); expect(run(a, KICK.lands + 0.03)).toEqual(['bash']);
    expect(KICK.push).toBeGreaterThan(SHOVE.push); expect(KICK.lands).toBeGreaterThan(SHOVE.lands); const g = armed(); g.update(1 / 60, { bash: true, guard: true }); expect(g.off).toBeNull();
  });
  it('stops what comes from in front, not from behind', () => { const me = { x: 5, z: 5, yaw: 0 }; expect(stops(me, { x: 5, z: 4 })).toBe(true); expect(stops(me, { x: 5.8, z: 4.2 })).toBe(true); expect(stops(me, { x: 5, z: 6 })).toBe(false); expect(stops(me, { x: 6, z: 5.3 })).toBe(false); expect(stops({ ...me, yaw: Math.PI / 2 }, { x: 4, z: 5 })).toBe(true); });
  it('has the foot furthest out as it lands, and on the ground at both ends', () => { for (const k of [null, 0, 1]) { const f = kickAt(k); expect(f.up).toBeCloseTo(0); expect(f.out).toBeCloseTo(0); } const f = kickAt(KICK.lands / KICK.seconds); expect(f.up).toBeCloseTo(1); expect(f.out).toBeCloseTo(1); });
});
describe('a blow that meets something', () => {
  it('stays there a moment, lands only once, and then goes on', () => {
    const a = armed('hatchet'); a.update(0.1, { pick: 'melee' }); run(a, 0.5); a.update(1 / 60, { fire: true }); while (!a.update(1 / 60, {}).includes('bash')); const k = a.bashing!;
    a.catch(0.08); a.update(1 / 60, {}); a.update(1 / 60, {}); expect(a.bashing).toBe(k); expect(run(a, 0.3)).toEqual([]); expect(a.bashing!).toBeGreaterThan(k); expect(run(a, 1)).toEqual([]); expect(a.bashing).toBeNull();
  });
  it('takes the same time however fast the game draws', () => { const long = (dt: number) => { const a = armed('hatchet'); a.update(0.1, { pick: 'melee' }); run(a, 0.5); a.update(dt, { fire: true }); let t = 0; while (a.bashing !== null) { if (a.update(dt, {}).includes('bash')) a.catch(0.08); t += dt; } return t; }; expect(Math.abs(long(1 / 30) - long(1 / 144))).toBeLessThan(0.05); });
  it('does nothing when no swing is on', () => { const a = armed(); a.catch(1); expect(a.update(1 / 60, { fire: true })).toEqual(['shot']); });
});
describe('a swing', () => {
  it('starts and ends at rest, is furthest forward as it lands, and never stops there', () => {
    for (const id of HELD_IDS) for (const n of [1, 2, 3, 4]) {
      const { seconds, lands } = timesOf(id, null, n), all = Array.from({ length: 101 }, (_, i) => swingAt(id, i / 100, n)), far = all.reduce((b, p, i) => (p[2] < all[b][2] ? i : b), 0) / 100;
      for (const v of [...all[0], ...all[100], ...swingAt(id, null, n)]) expect(v).toBeCloseTo(0, 5);
      expect(Math.abs(far * seconds - lands)).toBeLessThan(0.07); expect(all.some((p) => p[2] > 0.005)).toBe(true);
      for (let i = 1; i <= 100; i++) for (let j = 0; j < 6; j++) expect(Math.abs(all[i][j] - all[i - 1][j])).toBeLessThan(0.2); // no jumps
      const a = swingAt(id, (lands - 0.01) / seconds, n), b = swingAt(id, (lands + 0.01) / seconds, n); expect(Math.max(...a.map((v, i) => Math.abs(v - b[i])))).toBeGreaterThan(0.01);
    }
  });
  it('is not the same twice running with a blade', () => {
    const s = new Swings(), n: number[] = []; for (const k of [null, 0.1, 0.5, null, 0.1, 0.9, 0.05]) n.push(s.see(k)); expect(n).toEqual([0, 1, 1, 1, 2, 2, 3]);
    expect([1, 2, 3, 4, 5].map((i) => wayOf('stone', i))).toEqual(['thrust', 'cut', 'cut_back', 'stab', 'thrust']); expect([1, 2, 3].map((i) => wayOf('hatchet', i))).toEqual(['chop', 'hack', 'chop']); expect(wayOf('hatchet', 1, 'shove')).toBe('shove'); expect([1, 2].map((i) => wayOf('shotgun', i))).toEqual(['club', 'club']);
  });
  it('lands in the recorded move just when it lands in the rules', () => {
    for (const [way, b] of Object.entries(BLOWS)) { const hit = way === 'shove' ? SHOVE : BASH, long = 1.3; expect(blowAt(0, hit, b.lands, long, b.from)).toBe(b.from ?? 0); expect(blowAt(hit.lands / hit.seconds, hit, b.lands, long, b.from)).toBeCloseTo(b.lands); expect(blowAt(1, hit, b.lands, long)).toBeCloseTo(long); }
  });
});
