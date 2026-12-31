import { describe, expect, it } from 'vitest';
import { MORNING, sleepy } from '../src/life/needs';
import { hoursTo, isBig, nightOf } from '../src/life/raid';
import { load } from '../src/save/save';
import { START_IDS, shelfWith, startOf } from '../src/save/starts';

const begin = (id: (typeof START_IDS)[number]) => load(shelfWith(id))!;
describe('starts with a name, for tests and pictures', () => {
  it('knows the ones there are, and nothing else', () => {
    expect(startOf('?start=evening')).toBe('evening'); expect(startOf('?gl&start=horde')).toBe('horde');
    for (const q of ['', '?start', '?start=', '?start=toString', '?test']) expect(startOf(q)).toBeNull();
  });
  it('gives each of them as a save the game reads, standing somewhere', () => {
    for (const id of START_IDS) { const s = begin(id); expect(s, id).not.toBeNull(); expect(s.at, id).toBeDefined(); expect(s.pack.length, id).toBeGreaterThan(3); }
  });
  it('evening: the first day, light still, and what it takes to shut a house', () => {
    const s = begin('evening'); expect(nightOf(s.hours)).toBe(1); expect(s.hours).toBeLessThan(24); expect(sleepy(s.hours)).toBe(false); expect(s.hours).toBeGreaterThan(MORNING + 8);
    const has = (id: string) => s.pack.find((k) => k.id === id)?.n ?? 0; expect(has('hammer')).toBe(1); expect(has('nails')).toBeGreaterThanOrEqual(2 * has('plank')); expect(has('plank')).toBeGreaterThan(3);
  });
  it('horde: minutes before the fifth night, behind boards', () => {
    const s = begin('horde'), left = hoursTo(s.hours, s.stood); expect(isBig(nightOf(s.hours))).toBe(true); expect(left).toBeGreaterThan(0); expect(left).toBeLessThan(1); expect(Object.values(s.ways).some((w) => w.boards > 0)).toBe(true);
  });
  it('base: the third week, a house of your own with things in it', () => {
    const s = begin('base'); expect(nightOf(s.hours)).toBeGreaterThan(14); const [own] = Object.values(s.homes); expect(own.length).toBeGreaterThan(5); expect(Object.values(s.ways).filter((w) => w.boards > 0).length).toBeGreaterThan(5); expect(s.stood).toBe(15);
  });
  it('never writes over what the browser keeps', () => { const a = shelfWith('base'), b = shelfWith('base'); a.setItem('x', '1'); expect(b.getItem('x')).toBeNull(); });
});
