import { describe, expect, it } from 'vitest';
import { MARKS, TILT, along, bearing, dayText, dose, driving, hotbar, onMap, snack, task } from '../src/hud/rules';
import { BREATH, Needs, RESTS, RUNS } from '../src/life/needs';
import { Pack, type Stack } from '../src/loot/loot';
import { actionOf, restore, standard } from '../src/player/keys';

const packed = (...s: Stack[]) => { const p = new Pack(); s.forEach((k) => p.add(k)); return p; };
describe('the compass', () => {
  it('names the way you walk: yaw 0 looks at -z, which is north', () => { expect(bearing(0)).toBe(0); expect(bearing(-Math.PI / 2)).toBeCloseTo(90); expect(bearing(Math.PI)).toBeCloseTo(180); expect(bearing(Math.PI / 2)).toBeCloseTo(270); expect(bearing(-9 * Math.PI)).toBeCloseTo(180); });
  it('has marks all the way past both ends, so it never runs out', () => { expect(MARKS[0].at).toBe(-90); expect(MARKS.at(-1)!.at).toBe(450); expect(MARKS.filter((m) => m.name === 'N').map((m) => m.at)).toEqual([0, 360]); expect(MARKS.find((m) => m.at === -90)!.name).toBe('W'); expect(along(-90)).toBe(0); expect(along(450)).toBe(1); });
  it('counts the days', () => { expect(dayText(4)).toBe('Day 04'); expect(dayText(12)).toBe('Day 12'); });
});
describe('the round map', () => { it('keeps true lengths on the level, and leans what stands up to the north', () => { expect(onMap(10, 0, 20)).toEqual({ u: 10, v: 20 }); expect(onMap(0, 10, 0).v).toBeCloseTo(-10 / Math.tan(TILT)); }); });
describe('the hotbar', () => {
  const s = { held: 'pistol' as const, health: 60, food: 80, water: 30, using: null };
  it('shows what is really carried, and what each key would use', () => {
    const p = packed({ id: 'beans', n: 2 }, { id: 'water', n: 3 }, { id: 'pills', n: 1 }, { id: 'kit', n: 1 }), b = hotbar(p, s);
    expect(b.map((k) => k.what)).toEqual(['pistol', 'shotgun', null, 'water', 'kit']); expect(b[3].n).toBe(3); expect(b.map((k) => k.on)).toEqual([true, false, false, false, false]);
    expect(snack(p, { food: 10, water: 90 })).toBe('beans'); expect(snack(p, { food: 100, water: 100 })).toBe('beans'); expect(dose(p, 90)).toBe('pills');
    expect(hotbar(p, { ...s, using: 'water' }).map((k) => k.on)).toEqual([false, false, false, true, false]);
  });
  it('is empty when the pack is', () => { expect(hotbar(packed(), s).slice(2).map((k) => k.what)).toEqual([null, null, null]); });
  it('shows the blade in your hand', () => { const p = packed({ id: 'hunting', n: 1 }, { id: 'hatchet', n: 1 }); expect(hotbar(p, s)[2].what).toBe('hunting'); const b = hotbar(p, { ...s, held: 'hatchet' }); expect(b[2]).toMatchObject({ what: 'hatchet', on: true }); expect(b[0].on).toBe(false); });
  it('has keys 4 and 5, also for somebody with older saved keys', () => { expect(actionOf(standard(), 'Digit4')).toBe('eat'); expect(actionOf(restore({ heal: ['KeyH', ''] }), 'Digit5')).toBe('medicine'); expect(restore({ heal: ['Digit4', ''] }).eat).toEqual(['', '']); });
});
describe('the task', () => {
  const well = { health: 100, food: 80, water: 80, hour: 10, loaded: 12, camp: true }, key = { eat: '4', medicine: '5', make: 'X' };
  it('is only there when something is needed', () => { expect(task(packed(), well, key)).toBeNull(); });
  it('puts wounds before thirst, thirst before hunger, and those before the night', () => {
    const bad = { ...well, health: 20, food: 10, water: 5, hour: 22 }; expect(task(packed(), bad, key)!.title).toBe('Find medicine'); expect(task(packed({ id: 'pills', n: 1 }), bad, key)).toEqual({ title: 'Treat your wounds', more: 'Press 5 to use medicine' });
    expect(task(packed(), { ...bad, health: 90 }, key)!.title).toBe('Find water'); expect(task(packed({ id: 'soda', n: 1 }), { ...bad, health: 90 }, key)!.title).toBe('Drink something'); expect(task(packed(), { ...bad, health: 90, water: 20 }, key)!.title).toBe('Find food'); expect(task(packed(), { ...bad, health: 90, food: 90, water: 90 }, key)!.title).toBe('Find shelter');
  });
  it('says the horde is here while it is, any hour of the night', () => { for (const hour of [21, 2]) expect(task(packed(), { ...well, hour, house: '', fort: { up: 9, eve: 0, on: true } }, key)!.title).toBe('The horde is here'); expect(task(packed(), { ...well, hour: 21, fort: { up: 9, eve: 0, on: false } }, key)!.title).toBe('The horde comes tonight'); });
  it('gives the next goal when nothing presses, and asks for rounds when you are out', () => { const goal = { title: 'Catch a fish', more: '' }; expect(task(packed(), { ...well, goal }, key)).toBe(goal); expect(task(packed(), { ...well, goal, water: 10 }, key)!.title).toBe('Find water'); expect(task(packed({ id: 'pills', n: 1 }), { ...well, sick: true, goal }, key)!.title).toBe('You are sick'); expect(task(packed(), { ...well, loaded: 0 }, key)!.title).toBe('Find ammunition'); });
});
describe('the driving controls', () => { it('are one short line each, and leave out what has no key', () => { const k = { gas: 'W', brake: 'S', steer: 'A D', hand: 'Space', view: 'C', light: 'F', out: 'E' }; expect(driving(k).map((t) => t.key)).toEqual(['W', 'S', 'A D', 'Space', 'C', 'F', 'E']); expect(driving({ ...k, steer: ' ', view: '' }).map((t) => t.does)).toEqual(['Go', 'Brake, back up', 'Hand brake', 'Lights', 'Get out']); }); });
describe('energy', () => {
  it('lasts about three minutes of running and comes back in seven', () => { const n = new Needs(); for (let t = 0; t < RUNS - 1; t++) n.breathe(1, true); expect(n.winded).toBe(false); n.breathe(2, true); expect(n.energy).toBe(0); expect(n.winded).toBe(true); for (let t = 0; t <= RESTS; t++) n.breathe(1, false); expect(n.energy).toBe(100); });
  it('makes you get your breath back before you run again, slower if you are starving', () => { const n = new Needs(), h = new Needs(); h.food = 5; for (const k of [n, h]) { k.spend(100); expect(k.winded).toBe(true); } n.breathe(5, false); expect(n.winded).toBe(true); n.breathe((BREATH / 100) * RESTS, false); expect(n.winded).toBe(false); h.breathe((BREATH / 100) * RESTS, false); expect(h.winded).toBe(true); });
});
