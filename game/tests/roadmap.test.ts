/** The list behind /roadmap. */
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import data from '../src/roadmap/roadmap.json';
import { clockText, coming, dayText, faults, ticked, wholeWay, type Roadmap } from '../src/roadmap/rules';

const road = data as Roadmap;
describe('the road ahead', () => {
  it('has nothing wrong with it', () => { expect(faults(road)).toEqual([]); });
  it('says plainly what is being worked on, with its day', () => { const all = road.stretches.filter((x) => x.state === 'now'); expect(all.length).toBeGreaterThan(0); for (const x of all) expect(x.worked, x.name).toBeTruthy(); });
  it('counts what is ticked: done, and built but not live yet', () => { const i = (state: 'done' | 'built' | 'now' | 'later') => ({ state }); expect(ticked([i('done'), i('built'), i('now'), i('later')])).toEqual([2, 4]); expect(ticked([])).toEqual([0, 0]); });
  it('has every picture, in both sizes', () => { expect(road.pictures.length).toBeGreaterThan(9); for (const f of ['road-into-town', ...road.years.map((y) => y.picture), ...road.pictures.map((p) => p.file)]) for (const e of ['', '-small']) expect(existsSync(`public/assets/roadmap/${f}${e}.webp`), f + e).toBe(true); });
  it('shows the days that are not over, and never none', () => { const d = (day: string) => ({ day, name: day, about: '', items: [] }), plan = ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'].map(d), at = (t: string) => coming(plan, t).map((p) => p.day); expect(at('2026-12-31')).toEqual(['2026-12-31', '2027-01-01']); expect(at('2027-01-02')).toEqual(['2027-01-02']); expect(at('2027-03-01')).toEqual(['2027-01-02']); });
  it('counts only the vanilla game', () => { const one = (percent: number, part: 'vanilla' | 'dlc' | 'hold') => ({ id: String(percent), name: 'x', part, about: '', percent, worked: null, state: 'next' as const, items: [] }); expect(wholeWay({ updated: '', plan: [], years: [], pictures: [], stretches: [one(20, 'vanilla'), one(40, 'vanilla'), one(0, 'dlc'), one(100, 'hold')] })).toBe(30); });
  it('has three years, one after the other, each with a goal and steps', () => { expect(road.years.map((y) => y.year)).toEqual([2027, 2028, 2029]); for (const y of road.years) { expect(y.goal.length).toBeGreaterThan(20); expect(y.steps.length).toBeGreaterThan(2); } });
  it('notices a year that is missing or a step without a reason', () => { const [a, , c] = road.years; expect(faults({ ...road, years: [a, c] })).toEqual(['2029 does not follow 2027']); expect(faults({ ...road, years: [{ ...a, steps: [{ ...a.steps[0], why: '' }] }] }).length).toBe(1); });
  it('writes a day and a time the way people read them', () => { expect(dayText('2026-12-30')).toBe('Dec 30, 2026'); expect(clockText('2026-12-30 23:05')).toBe('11:05 PM'); expect(clockText('2027-01-01 00:07')).toBe('12:07 AM'); });
  it('notices a slip', () => { const s = road.stretches[0]; expect(faults({ updated: 'today', plan: [], years: [], pictures: [], stretches: [{ ...s, percent: 120, worked: 'yesterday' }, s] }).length).toBeGreaterThan(2); });
});
