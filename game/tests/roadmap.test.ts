/** The list behind /roadmap. */
import { describe, expect, it } from 'vitest';
import data from '../src/roadmap/roadmap.json';
import { atWork, clockText, dayText, faults, only, wholeWay, type Roadmap } from '../src/roadmap/rules';

const road = data as Roadmap;
describe('the road ahead', () => {
  it('has nothing wrong with it', () => { expect(faults(road)).toEqual([]); });
  it('says plainly what is being worked on, with its day', () => { const all = atWork(road); expect(all.length).toBeGreaterThan(0); for (const { stretch, items } of all) { expect(stretch.worked, stretch.name).toBeTruthy(); expect(items.length).toBeGreaterThan(0); } });
  it('counts only the vanilla game', () => { const one = (percent: number, part: 'vanilla' | 'dlc' | 'hold') => ({ id: String(percent), name: 'x', part, about: '', percent, worked: null, state: 'next' as const, items: [] }); expect(wholeWay({ updated: '', plan: [], years: [], stretches: [one(20, 'vanilla'), one(40, 'vanilla'), one(0, 'dlc'), one(100, 'hold')] })).toBe(30); });
  it('has three years, one after the other, each with a goal and steps', () => { expect(road.years.map((y) => y.year)).toEqual([2027, 2028, 2029]); for (const y of road.years) { expect(y.goal.length).toBeGreaterThan(20); expect(y.steps.length).toBeGreaterThan(2); } });
  it('notices a year that is missing or a step without a reason', () => { const [a, , c] = road.years; expect(faults({ ...road, years: [a, c] })).toEqual(['2029 does not follow 2027']); expect(faults({ ...road, years: [{ ...a, steps: [{ ...a.steps[0], why: '' }] }] }).length).toBe(1); });
  it('shows only what you ask for', () => { expect(only(road, null)).toBe(road.stretches); for (const s of only(road, 'next')) for (const i of s.items) expect(i.state).toBe('next'); });
  it('writes a day and a time the way people read them', () => { expect(dayText('2026-12-30')).toBe('Dec 30, 2026'); expect(clockText('2026-12-30 23:05')).toBe('11:05 PM'); expect(clockText('2027-01-01 00:07')).toBe('12:07 AM'); });
  it('notices a slip', () => { const s = road.stretches[0]; expect(faults({ updated: 'today', plan: [], years: [], stretches: [{ ...s, percent: 120, worked: 'yesterday' }, s] }).length).toBeGreaterThan(2); });
});
