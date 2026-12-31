import { describe, expect, it } from 'vitest';
import { FATES, KEPT, NEW, NOW, happened, luck, since, yearsOf } from '../src/world/age';
import { townHouse } from '../src/build/house';
import { AREA as CONCRETE } from '../src/world/concrete';
import { Kit, whereOf } from '../src/world/kit';
import { along, street } from '../src/world/plots';

const { plots, kit, open } = CONCRETE, roads = CONCRETE.layout.roads!, ways = new Set([...kit, ...open.map((o) => o.plot)]);
const lots = Array.from({ length: 4000 }, (_, i) => luck(i * 1.37, -i * 0.61, 'window'));

describe('the luck of one thing', () => {
  it('is the same every time, for the same place and the same question', () => { expect(luck(12.3, -45.6, 'sign')).toBe(luck(12.3, -45.6, 'sign')); });
  it('is another for another question or place', () => { expect(luck(12.3, -45.6, 'sign')).not.toBe(luck(12.3, -45.6, 'gutter')); expect(luck(12.3, -45.6, 'sign')).not.toBe(luck(12.4, -45.6, 'sign')); });
  it('forgives what a sum leaves behind the third digit', () => { expect(luck(0.1 + 0.2, 1, 'a')).toBe(luck(0.3, 1, 'a')); });
  it('is spread evenly from 0 to 1', () => { for (let k = 0; k < 10; k++) expect(lots.filter((v) => v >= k / 10 && v < (k + 1) / 10).length / lots.length).toBeCloseTo(0.1, 1); });
});

describe('what the years did', () => {
  it('nothing when it is new, and to about as many as it says after all eighteen', () => {
    expect(lots.filter((l) => happened(NEW, l, 1)).length).toBe(0);
    expect(lots.filter((l) => happened(NOW, l, 1 / 3)).length / lots.length).toBeCloseTo(1 / 3, 1);
  });
  it('is never taken back by getting older', () => { for (const l of lots.slice(0, 200)) for (let a = 0; a < 1; a += 0.1) if (happened(a, l, 0.5)) expect(happened(a + 0.1, l, 0.5)).toBe(true); });
  it('comes on little by little between two ages', () => { expect(since(0.1, 0.2, 0.8)).toBe(0); expect(since(0.5, 0.2, 0.8)).toBeCloseTo(0.5); expect(since(0.9, 0.2, 0.8)).toBe(1); expect(since(NEW, 0)).toBe(0); expect(since(NOW, 0)).toBe(1); });
});

describe('the years of every building in Concrete', () => {
  const years = yearsOf(plots, roads, ways), houses = plots.flatMap((q, i) => (q.kind === 'house' ? [i] : []));
  const streets = new Map<string, number[]>(); for (const i of houses) { const q = plots[i], n = street(along(q.sides[q.front], q.door, 1.2), roads).road.name; streets.set(n, [...(streets.get(n) ?? []), i]); }
  it('are the same every time', () => { expect(yearsOf(plots, roads, ways)).toEqual(years); });
  it('leave one or two houses in every street good enough to live in', () => {
    for (const [name, list] of streets) { const kept = list.filter((i) => years[i].fate === 'kept').length; if (list.length >= 3) expect(kept, name).toBeGreaterThan(0); expect(kept, name).toBeLessThan(3); }
  });
  it('and those are houses you can go into, where there is one', () => {
    for (const [name, list] of streets) if (list.length >= 3 && list.some((i) => ways.has(i))) expect(list.some((i) => ways.has(i) && years[i].fate === 'kept'), name).toBe(true);
  });
  it('are few for the kept ones and nearly all for the rest', () => { for (const y of years) if (y.fate === 'kept') expect(y.age).toBe(KEPT); else { expect(y.age).toBeGreaterThanOrEqual(0.8); expect(y.age).toBeLessThanOrEqual(NOW); } });
  it('grow over about every fourth house, and leave about half of them quiet', () => {
    const part = (f: (typeof FATES)[number]) => houses.filter((i) => years[i].fate === f).length / houses.length;
    expect(part('green')).toBeGreaterThan(0.17); expect(part('green')).toBeLessThan(0.3); expect(part('quiet')).toBeGreaterThan(0.35); expect(part('fallen')).toBeGreaterThan(0.06); expect(part('people')).toBeGreaterThan(0.06);
  });
  it('never keep a shop or swallow it in green', () => { plots.forEach((q, i) => { if (q.kind !== 'house' && q.kind !== 'other') expect(['kept', 'green']).not.toContain(years[i].fate); }); });
  it('are none at all in a town that is new', () => { for (const y of yearsOf(plots, roads, ways, NEW)) expect(y.age).toBe(0); });
});

it('every corner knows how old it is, and still whether it is indoors', () => {
  const k = new Kit(), corner = () => (k.geometry().getAttribute('_layer').array as Uint16Array)[k.points * 4 - 1];
  for (const indoors of [false, true]) for (const age of [NEW, KEPT, NOW]) { k.indoors = indoors; k.age = age; k.box(0, 0, 0, 1, 1, 1, { layer: 'wood' }); const w = whereOf(corner() / 65535); expect(w.indoors).toBe(indoors); expect(w.age).toBeCloseTo(age, 2); }
});
it('what nobody gave an age has all eighteen years, packed as before', () => { const k = new Kit(); k.box(0, 0, 0, 1, 1, 1, { layer: 'wood' }); expect((k.geometry().getAttribute('_layer').array as Uint16Array)[3]).toBe(0); k.indoors = true; k.box(0, 0, 0, 1, 1, 1, { layer: 'wood' }); expect((k.geometry().getAttribute('_layer').array as Uint16Array)[k.points * 4 - 1]).toBe(65535); });
it('a town house made of pieces hands its age on to every one of them', () => { const q = plots[kit[0]]; expect(townHouse(q, KEPT).pieces.every((p) => p.age === KEPT)).toBe(true); expect(townHouse(q).pieces.every((p) => p.age === undefined)).toBe(true); });
