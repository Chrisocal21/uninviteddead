import { expect, it } from 'vitest';
import { does } from '../src/hud/words';
import { Needs, RESTS, firstDay, type Sits } from '../src/life/needs';
import { REST, BODY, FIRST_DAY, SODA } from '../src/camp/numbers';
import { clockLeft, clockTo } from '../src/life/raid';
import { item } from '../src/loot/loot';

it('something sweet lifts you at once, and a second one soon after only half', () => {
  const n = new Needs(); n.energy = 10; n.take(item('candy')); expect(n.energy).toBe(25); n.take(item('candy')); expect(n.energy).toBe(32.5); n.pass(4); n.energy = 10; n.take(item('candy')); expect(n.energy).toBe(25);
});
it('an energy drink lifts you most, and then you tire faster; after coffee you tire slower', () => {
  const run = (n: Needs) => { n.tired = 0; n.energy = 100; n.breathe(10, true); return 100 - n.energy; }, plain = run(new Needs()), can = new Needs(), cup = new Needs(); can.energy = 5; can.take(item('energyDrink')); expect(can.energy).toBe(55); cup.good({ what: 'awake', hours: 6 });
  expect(run(can)).toBeGreaterThan(plain * 1.4); expect(run(cup)).toBeLessThan(plain * 0.8); can.pass(4); cup.pass(7); expect(run(can)).toBeCloseTo(plain, 0); expect(run(cup)).toBeCloseTo(plain, 0);
});
it('standing fills it in about four minutes, sitting faster', () => { expect(RESTS).toBe(240); const rest = (sits: Sits | null) => { const n = new Needs(); n.energy = 0; n.breathe(60, false, sits); return n.energy; }; expect(rest(null)).toBeGreaterThan(20); expect(rest('chair')).toBeCloseTo(rest(null) * 2, 5); });
it('the clock counts down to the next horde, however far off', () => {
  expect(clockTo(8, 0)).toBeCloseTo(4 * 24 + 12.5, 5); expect(clockTo(4 * 24 + 22, 0)).toBe(0); expect(clockTo(4 * 24 + 22, 5)).toBeGreaterThan(110); expect(clockLeft(0.5)).toBe('0:30'); expect(clockLeft(59.5)).toBe('59:30'); expect(clockLeft(108.5)).toBe('1:48:30');
});
it('tells what you can do from what it only tells you', () => { for (const s of ['G to open the trunk', 'Hold G to take it apart', 'Left click to cut it down. More', 'Square to eat']) expect(does(s), s).toBe(true); for (const s of ['A stump. An axe digs it out', 'Your pack is full', 'You have to sit down', 'Not deep enough here']) expect(does(s), s).toBe(false); });
/** So many hours go by in small steps, as they do in the game. */
const live = (n: Needs, hours: number, sits: Sits | null = null) => { let down = 0; for (let i = 0; i < hours * 20; i++) { n.breathe(3, false, sits); if (n.pass(0.05)) down++; } return down; };
it('the longer you are up, the more of the bar turns red, and energy does not go into it', () => {
  const n = new Needs(); live(n, 5); expect(n.tired).toBeCloseTo(5 * BODY.tires, 1); expect(n.energy).toBeCloseTo(n.top, 1); n.take(item('energyDrink')); expect(n.energy).toBeCloseTo(100 - n.tired, 5); live(n, 60); expect(n.tired).toBe(BODY.most); expect(n.top).toBeGreaterThan(20);
});
it('a night in a bed takes all of the red away, one on a bedroll half of it, and a nap a little', () => {
  const up = () => { const n = new Needs(); live(n, 10); return n; }, bed = up(), roll = up(), nap = up(), was = roll.tired; bed.slept(); expect([bed.tired, bed.energy]).toEqual([0, 100]); roll.slept(1 - REST.roll); expect(roll.tired).toBeCloseTo(was / 2, 5); expect(roll.energy).toBe(roll.top); nap.napped(1); expect(nap.tired).toBeCloseTo(was - BODY.nap, 5);
});
it('sitting wins a little back: most by a fire, then a chair, then a car, and only so much a day', () => {
  const back = (s: Sits, h = 1) => { const n = new Needs(); live(n, 10); const was = n.tired; live(n, h, s); return was - n.tired; }; expect(back('fire')).toBeGreaterThan(back('chair')); expect(back('chair')).toBeGreaterThan(back('car')); expect(back('car')).toBeGreaterThan(0); expect(back('fire', 8)).toBeCloseTo(BODY.wins, 5);
});
it('a soda does about half of what water does, lifts you a little, and then costs you more than it gave, once', () => {
  expect(item('soda').wets! / item('water').wets!).toBeCloseTo(0.5, 1); expect(SODA.crash.costs).toBeGreaterThan(SODA.lifts); const n = new Needs(); n.energy = 50; n.take(item('soda')); expect(n.energy).toBe(50 + SODA.lifts); expect(n.pass(SODA.crash.after - 0.1)).toBe(false); expect(n.pass(0.2)).toBe(true); expect(n.energy).toBeCloseTo(50 + SODA.lifts - SODA.crash.costs, 5); expect(n.pass(5)).toBe(false);
  const low = new Needs(); low.energy = 2; low.take(item('soda')); low.energy = 8; low.pass(3); expect(low.winded).toBe(false);
});
it('on the first day you get hungry, thirsty and tired slower, and then it goes over into the usual', () => {
  expect(firstDay(0)).toBe(FIRST_DAY.slower); expect(firstDay(FIRST_DAY.until + FIRST_DAY.over / 2)).toBeCloseTo((1 + FIRST_DAY.slower) / 2, 5); expect(firstDay(200)).toBe(1); const day = (pace: number) => { const n = new Needs(); n.pace = pace; n.breathe(20, true); const ran = 100 - n.energy; n.pass(5); return [ran, 80 - n.food, 80 - n.water, n.tired]; }; day(0.5).forEach((v, i) => expect(v).toBeCloseTo(day(1)[i] / 2, 5));
});
