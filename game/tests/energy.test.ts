import { expect, it } from 'vitest';
import { does } from '../src/hud/words';
import { Needs, RESTS } from '../src/life/needs';
import { clockLeft, clockTo } from '../src/life/raid';
import { item } from '../src/loot/loot';

it('something sweet lifts you at once, and a second one soon after only half', () => {
  const n = new Needs(); n.energy = 10; n.take(item('soda')); expect(n.energy).toBe(35); n.take(item('soda')); expect(n.energy).toBe(47.5); n.pass(4); n.energy = 10; n.take(item('candy')); expect(n.energy).toBe(25);
});
it('an energy drink lifts you most, and then you tire faster; after coffee you tire slower', () => {
  const run = (n: Needs) => { n.energy = 100; n.breathe(10, true); return 100 - n.energy; }, plain = run(new Needs()), can = new Needs(), cup = new Needs(); can.energy = 5; can.take(item('energyDrink')); expect(can.energy).toBe(55); cup.good({ what: 'awake', hours: 6 });
  expect(run(can)).toBeGreaterThan(plain * 1.4); expect(run(cup)).toBeLessThan(plain * 0.8); can.pass(4); cup.pass(7); expect(run(can)).toBeCloseTo(plain, 0); expect(run(cup)).toBeCloseTo(plain, 0);
});
it('standing fills it in about four minutes, sitting faster', () => { expect(RESTS).toBe(240); const rest = (sits: boolean) => { const n = new Needs(); n.energy = 0; n.breathe(60, false, sits); return n.energy; }; expect(rest(false)).toBeGreaterThan(20); expect(rest(true)).toBeCloseTo(rest(false) * 2, 5); });
it('the clock counts down to the next horde, however far off', () => {
  expect(clockTo(8, 0)).toBeCloseTo(4 * 24 + 12.5, 5); expect(clockTo(4 * 24 + 22, 0)).toBe(0); expect(clockTo(4 * 24 + 22, 5)).toBeGreaterThan(110); expect(clockLeft(0.5)).toBe('0:30'); expect(clockLeft(59.5)).toBe('59:30'); expect(clockLeft(108.5)).toBe('1:48:30');
});
it('tells what you can do from what it only tells you', () => { for (const s of ['G to open the trunk', 'Hold G to take it apart', 'Left click to cut it down. More', 'Square to eat']) expect(does(s), s).toBe(true); for (const s of ['A stump. An axe digs it out', 'Your pack is full', 'You have to sit down', 'Not deep enough here']) expect(does(s), s).toBe(false); });
