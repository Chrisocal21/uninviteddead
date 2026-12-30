import { describe, expect, it } from 'vitest';
import { FIRST, keptOf } from '../src/friend/companion';
import { WHO } from '../src/friend/duo';
import { CAP, FOR_GOOD, Memory, SHOP_WORDS, TWICE, Way, agoOf, factsOf, isNamed, memoryOf, placed, tookOf, where, type Lived } from '../src/friend/memory';
import { fill, type Used } from '../src/friend/moments';
import { BRINGS, EVENING, Evenings, TALKS_, bringUp, talkFor } from '../src/friend/talks';
import { cross } from '../src/save/cross';
import { CONCRETE } from '../src/world/concrete';
import { GATES } from '../src/world/places';
import { AREA } from '../src/world/rockport';
import { dice, live } from './days';

const at = (k: Lived['k'], d: number, more: Partial<Lived> = {}): Lived => ({ k, d, h: 12, at: 'Main Street', ...more });

describe('what they remember', () => {
  it('stays small: the oldest go, first times and the big ones stay, and the count goes on', () => {
    const m = new Memory(); for (let d = 1; d <= 400; d++) { m.add(at('fight', d, { n: 3 + (d % 8) })); m.add(at('fish', d)); } expect(m.list.length).toBe(CAP); expect(m.list.filter((e) => e.big).length).toBeLessThanOrEqual(FOR_GOOD); expect(m.list.filter((e) => e.first).map((e) => `${e.k} ${e.d}`)).toEqual(['fight 1', 'fish 1']); expect(m.many('fish')).toBe(400);
    expect(JSON.stringify(m.kept).length).toBeLessThan(9000);
  });
  it('puts together what belongs together', () => { const m = new Memory(); m.add(at('fish', 3)); m.add(at('fish', 3)); m.add(at('night', 3, { at: 'home' })); m.add(at('night', 4, { at: 'home' })); expect(m.list.length).toBe(2); expect(m.list.map((e) => e.n)).toEqual([2, 2]); });
  it('brings one thing up twice at the very most, with days between, and then another way', () => { const m = new Memory(), used: Used = {}, said: { day: number; say: string }[] = [], rnd = dice(3); m.add(at('trip', 1, { at: 'Deep Woods', to: 'Main Street', t: 4 })); for (let d = 15; d < 300; d++) { const l = bringUp('her', m, d, used, rnd); if (l) said.push({ day: d, say: l.join(' ') }); } expect(said.length).toBe(TWICE); expect(said[0].say).not.toBe(said[1].say); expect(said[1].day - said[0].day).toBeGreaterThanOrEqual(10); });
  it('is in the save, comes along to the other town, and old and odd saves load without it', () => {
    const m = new Memory(); m.add(at('trip', 2, { to: 'The River', t: 3.5 })); m.add(at('down', 4, { who: 'him' })); const back = memoryOf(JSON.parse(JSON.stringify(m.kept))); expect(back).toEqual(m.kept);
    expect(keptOf({ x: 1, z: 2, lived: m.kept }, FIRST, 800).lived).toEqual(m.kept); expect(keptOf({ x: 1, z: 2 }, FIRST, 800).lived).toBeUndefined(); for (const odd of [null, 'x', [], { list: 'x' }, { list: [null, 7, { k: 'trip', d: 1, h: 1, at: 'x' }, { k: 'fight', d: -4 }, { k: 'opera', d: 1, h: 1, at: 'x' }], sums: { fish: 'many' } }]) expect(memoryOf(odd)).toEqual({ list: [], sums: {} });
    const s = { place: 'concrete', hours: 30, cars: [], away: {}, friend: { ...FIRST, met: true, lived: m.kept, said: { river: [2] } } } as unknown as Parameters<typeof cross>[0]; const there = cross(s, GATES.concrete[0], null, null); expect(there.friend.lived).toEqual(m.kept); expect(there.friend.said).toEqual({ river: [2] });
  });
  it('knows how long a way took, on foot or not, and forgets it when you sleep', () => {
    const w = new Way(); expect(w.update('Deep Woods', 8, false)).toBeNull(); expect(w.update('Deep Woods', 9, false)).toBeNull(); expect(w.update(null, 10, false)).toBeNull(); expect(w.update('Main Street', 12.6, false)).toEqual({ at: 'Deep Woods', to: 'Main Street', t: 3.6 }); expect(w.update(null, 13, true)).toBeNull(); expect(w.update('The River', 13.5, false)).toEqual({ at: 'Main Street', to: 'The River', t: 0.9, truck: true }); w.reset(); expect(w.update('Main Street', 30, false)).toBeNull();
  });
  it('says places, times and days the way people do', () => {
    expect([0.2, 0.5, 1, 2.6, 3.4].map(tookOf)).toEqual(['fifteen minutes', 'half an hour', 'an hour', 'three hours', 'three hours']); expect([0, 1, 3, 8, 14, 21, 30, 61].map(agoOf)).toEqual(['today', 'yesterday', 'three days ago', 'a week ago', 'two weeks ago', 'three weeks ago', 'a month ago', 'two months ago']);
    expect(placed('The Old Bridge')).toBe('the old bridge'); expect(where('Deep Woods')).toBe('in the deep woods'); expect(where('Rockport')).toBe('in Rockport'); expect(where(`the ${SHOP_WORDS.books}`)).toBe('in the bookstore');
  });
  it('has words for every place with a name', () => { for (const v of [...CONCRETE.viewpoints, ...AREA.layout.viewpoints]) expect(isNamed(v.name), v.name).toBe(true); });
});

describe('the words for it', () => {
  const FACTS = { ...factsOf(at('trip', 3, { to: 'The River', t: 4, n: 7, what: 'stew', by: 'a hatchet' }), 23, new Memory({ list: [], sums: { trip: 12 } })), day: 23 };
  it('are short and plain, never a speech, and each talk has a name of its own', () => {
    expect(new Set(TALKS_.map((t) => t.id)).size).toBe(TALKS_.length); expect(new Set(BRINGS.map((b) => b.id)).size).toBe(BRINGS.length);
    for (const t of TALKS_) { expect(t.say.length).toBeGreaterThanOrEqual(2); expect(t.say.length).toBeLessThanOrEqual(4); expect(new Set(t.say.map((s) => s[0])).size).toBe(2); const l = fill(t.say.map((s) => s[1]), FACTS); expect(l, t.id).not.toBeNull(); for (const s of l!) { expect(s.length, s).toBeLessThan(92); expect(s).toMatch(/^[\w ,.?!’-]+$/); } }
    for (const b of BRINGS) for (const w of WHO) for (const l of b[w]) { const s = fill(l, FACTS); expect(s, `${b.id} ${l}`).not.toBeNull(); for (const part of s!) { expect(part.length).toBeLessThan(92); expect(part).toMatch(/^[\w ,.?!’-]+$/); } }
  });
  it('never say what became of anybody, where they are from or how old anybody is', () => { const all = [...TALKS_.flatMap((t) => t.say.map((s) => s[1])), ...BRINGS.flatMap((b) => [...b.him, ...b.her].flat())].join(' '); expect(all).not.toMatch(/\b(died|killed|buried|safe zone|helicopter|island|years old|Concrete|Rockport|Nora|Wes)\b/i); });
  it('only say what is true for this game: without a memory none of them comes up', () => { const none = new Memory(); expect(TALKS_.filter((t) => t.of).every((t) => t.of!(none, 60) === undefined)).toBe(true); expect(bringUp('him', none, 60, {}, dice(1))).toBeNull(); const m = new Memory(); m.add(at('trip', 9, { at: 'Deep Woods', to: 'The Old Bridge', t: 4.2 })); const { of } = TALKS_.find((t) => t.id === 'the walk')!; expect(fill(['{Took} on foot, all the way from {from}.'], factsOf(of!(m, 9)!, 9, m))).toEqual(['Four hours on foot, all the way from the deep woods.']); });
  it('move along with the days', () => { const ids = (day: number) => { const used: Used = {}, m = new Memory(); while (talkFor(m, { day, out: true }, used, dice(1))); return Object.keys(used); }; expect(ids(3)).not.toContain('talk.the road'); expect(ids(60)).toContain('talk.the road'); expect(ids(1).length).toBeLessThan(5); expect(ids(60)).not.toContain('talk.boots'); });
});

describe('an evening', () => {
  const by = { day: 5, hour: 20.5, fire: true, sat: false, out: true, calm: true };
  it('has one talk at most, and not every evening has one', () => {
    const run = (much: keyof typeof EVENING) => { const used: Used = {}, e = new Evenings(dice(4), used), days: number[] = []; for (let day = 1; day <= 200; day++) for (let t = 0; t < 90; t += 0.5) if (e.update(0.5, { ...by, day }, much)) { days.push(day); used[`talk.${day}`] = [day]; } return days; };
    const some = run('some'); expect(new Set(some).size).toBe(some.length); expect(some.every((d, i) => !i || d - some[i - 1] >= 2)).toBe(true); expect(some.length).toBeGreaterThan(55); expect(some.length).toBeLessThan(95); expect(run('lots').length).toBeGreaterThan(some.length); expect(run('little')).toEqual([]);
  });
  it('needs a fire after dark or a seat, and quiet for a while', () => { const ever = (more: Partial<typeof by>, wait = 60) => { for (let s = 1; s < 30; s++) { const e = new Evenings(dice(s), {}); for (let t = 0; t < wait; t += 0.5) if (e.update(0.5, { ...by, ...more }, 'lots')) return true; } return false; }; expect(ever({})).toBe(true); expect(ever({}, 15)).toBe(false); expect(ever({ fire: false })).toBe(false); expect(ever({ fire: false, sat: true, hour: 17.5 })).toBe(true); expect(ever({ hour: 12 })).toBe(false); expect(ever({ calm: false })).toBe(false); });
});

describe('a hundred days of nearly the same', () => {
  it.each([['him', 7], ['her', 7], ['him', 11], ['her', 23]] as const)('never has the same quiet talk twice, and hardly a line that comes back (%s, %i)', (who, seed) => {
    const { out, hours, heart } = live(100, who, seed), talks = Object.entries(heart.used).filter(([k]) => k.startsWith('talk.')), days = talks.map(([, d]) => d[0]).sort((a, b) => a - b);
    expect(talks.length).toBeGreaterThanOrEqual(26); expect(talks.length).toBeLessThanOrEqual(50); expect(days.every((d, i) => !i || d - days[i - 1] >= 2)).toBe(true); expect(days.at(-1)).toBeGreaterThan(90);
    const said = new Map<string, number[]>(); for (const k of out) if (k.quiet) said.set(k.say, [...(said.get(k.say) ?? []), k.day]); const twice = [...said].filter(([s, d]) => d.length > 1 && s.length > 14); expect(twice).toEqual([]); // 'Yeah.' and 'Me too.' may
    const all = new Map<string, number[]>(); for (const k of out) all.set(k.say, [...(all.get(k.say) ?? []), k.day]); const often = Math.max(...[...all.values()].map((d) => d.length)), near = Math.min(...[...all].filter(([s]) => s.length > 14).flatMap(([, d]) => d.slice(1).map((x, i) => x - d[i])));
    const a = out.map((k) => (k.day - 1) * 966 + (k.hour - 5.9) * 60); let most = 0; for (let i = 0, j = 0; i < a.length; i++) { while (a[i] - a[j] > 3600) j++; most = Math.max(most, i - j + 1); }
    expect(often).toBeLessThanOrEqual(7); expect(near).toBeGreaterThanOrEqual(10); expect(out.length / hours).toBeLessThan(25); expect(most).toBeLessThan(48);
  });
  it('goes on for a good while longer before the talks run out, and then they are quiet instead of saying them again', () => { const { heart } = live(400, 'him', 5), days = Object.entries(heart.used).filter(([k]) => k.startsWith('talk.')).map(([, d]) => d[0]).sort((a, b) => a - b); expect(days.length).toBeLessThanOrEqual(TALKS_.length); expect(days.at(-1)).toBeGreaterThan(110); });
});
