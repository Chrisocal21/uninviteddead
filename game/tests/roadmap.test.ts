/** The list behind /roadmap. */
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import data from '../src/roadmap/roadmap.json';
import { allOf, clockText, coming, dayText, faults, halfText, monthNow, monthText, ticked, wholeWay, type Roadmap } from '../src/roadmap/rules';

const road = data as Roadmap;
describe('the road ahead', () => {
  it('has nothing wrong with it', () => { expect(faults(road)).toEqual([]); });
  it('says plainly what is being worked on, with its day', () => { const all = road.stretches.filter((x) => x.state === 'now'); expect(all.length).toBeGreaterThan(0); for (const x of all) expect(x.worked, x.name).toBeTruthy(); });
  it('counts what is ticked: done, and built but not live yet', () => { const i = (state: 'done' | 'built' | 'now' | 'later') => ({ state }); expect(ticked([i('done'), i('built'), i('now'), i('later')])).toEqual([2, 4]); expect(ticked([])).toEqual([0, 0]); });
  it('has every picture, in both sizes', () => { expect(road.pictures.length).toBeGreaterThan(9); for (const f of ['road-into-town', ...road.years.map((y) => y.picture), ...road.years.flatMap((y) => (y.months ?? []).map((m) => m.picture)), ...road.pictures.map((p) => p.file)]) for (const e of ['', '-small']) expect(existsSync(`public/assets/roadmap/${f}${e}.webp`), f + e).toBe(true); });
  it('shows the days that are not over, and never none', () => { const d = (day: string) => ({ day, name: day, about: '', items: [] }), plan = ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'].map(d), at = (t: string) => coming(plan, t).map((p) => p.day); expect(at('2026-12-31')).toEqual(['2026-12-31', '2027-01-01']); expect(at('2027-01-02')).toEqual(['2027-01-02']); expect(at('2027-03-01')).toEqual(['2027-01-02']); });
  it('counts only the vanilla game', () => { const one = (percent: number, part: 'vanilla' | 'dlc' | 'hold') => ({ id: String(percent), name: 'x', part, about: '', percent, worked: null, state: 'next' as const, items: [] }); expect(wholeWay({ updated: '', plan: [], years: [], pictures: [], stretches: [one(20, 'vanilla'), one(40, 'vanilla'), one(0, 'dlc'), one(100, 'hold')] })).toBe(30); });
  it('has three years, one after the other, each with a goal and enough to do', () => { expect(road.years.map((y) => y.year)).toEqual([2027, 2028, 2029]); for (const y of road.years) { expect(y.goal.length).toBeGreaterThan(20); expect(allOf(y).length).toBeGreaterThan(8); } });
  it('notices a year that is missing or a step without a reason', () => { const [a, b, c] = road.years; expect(faults({ ...road, years: [a, c] })).toEqual(['2029 does not follow 2027']); expect(faults({ ...road, years: [{ ...b, steps: [{ ...b.steps![0], why: '' }] }] }).length).toBe(1); });
  it('has 2027 month by month, and the first of them in two halves', () => { const { months } = road.years[0]; expect(months!.map((m) => monthText(m.month))[11]).toBe('December'); expect(months!.length).toBe(12); expect(months![0].blocks.length).toBe(2); for (const m of months!) expect(m.goal.length).toBeGreaterThan(20); });
  it('notices a month in the wrong place, and the same thing in two months', () => { const [a] = road.years, [jan, feb, ...rest] = a.months!; expect(faults({ ...road, years: [{ ...a, months: [feb, jan, ...rest] }] }).length).toBe(2); expect(faults({ ...road, years: [{ ...a, months: [jan, { ...feb, blocks: [jan.blocks[0]] }, ...rest] }] }).length).toBe(1); });
  it('opens on the month it is, and names the halves of it', () => { const m = road.years[0].months!; expect(monthNow(m, '2026-12-31')).toBe(0); expect(monthNow(m, '2027-03-09')).toBe(2); expect(monthNow(m, '2028-02-01')).toBe(11); expect([halfText('2027-01', 0, 2), halfText('2027-01', 1, 2), halfText('2027-02', 1, 2), halfText('2027-02', 0, 1)]).toEqual(['January 1 to 15', 'January 16 to 31', 'February 16 to 28', '']); });
  it('writes a day and a time the way people read them', () => { expect(dayText('2026-12-30')).toBe('Dec 30, 2026'); expect(clockText('2026-12-30 23:05')).toBe('11:05 PM'); expect(clockText('2027-01-01 00:07')).toBe('12:07 AM'); });
  it('notices a slip', () => { const s = road.stretches[0]; expect(faults({ updated: 'today', plan: [], years: [], pictures: [], stretches: [{ ...s, percent: 120, worked: 'yesterday' }, s] }).length).toBeGreaterThan(2); });
});
