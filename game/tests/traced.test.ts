import { describe, expect, it } from 'vitest';
import file from '../src/world/traced.json';
import { OPEN_AT } from '../src/world/open';
import { OPEN, PLOTS } from '../src/world/concrete';
import { plotOf } from '../src/world/plots';
import { NEW, areaOf, readTraced, squared, trace, wrong, type Base } from '../src/world/traced';
import type { Pt, Road } from '../src/land/valley/types';

const box = (x: number, z: number, w = 10, d = 8): Pt[] => [{ x, z }, { x, z: z + d }, { x: x + w, z: z + d }, { x: x + w, z }];
const base: Base[] = [{ kind: 'house', low: 1, high: 2, points: box(0, 0) }, { kind: 'shop', low: 1, high: 2, points: box(40, 0) }, { kind: 'other', low: 0, high: 0, points: box(80, 0) }];
const road: Road = { name: '', kind: 'paved', half: 3, points: [{ x: -50, z: 20 }, { x: 150, z: 20 }] };
describe('what was traced', () => {
  it('lies over the survey, and leaves the rest and every number as it was', () => {
    const out = trace(base, { v: 1, buildings: [{ id: 0, gone: true }, { id: 1, kind: 'works', floors: 3 }, { id: NEW, points: [[0, 40], [0, 50], [10, 50]], low: 3, high: 4 }] });
    expect(out.map((b) => b.id)).toEqual([1, 2, NEW]); expect(out[0]).toMatchObject({ kind: 'works', floors: 3, points: base[1].points }); expect(out[1].kind).toBe('other'); expect(out[2]).toMatchObject({ low: 3, high: 4 });
    expect(trace(base, { v: 1, buildings: [] }).map((b) => b.points)).toEqual(base.map((b) => b.points));
  });
  it('decides the front, floors and roof of a building, and nothing else about it', () => {
    const was = plotOf(base[0], 5, [road], []), now = plotOf({ ...base[0], floors: 2, roof: 'flat', front: { x: 5, z: 0 } }, 5, [road], []);
    expect(was.sides[was.front].a.z).toBe(8); expect(now.sides[now.front].a.z).toBe(0); expect(now.sides[now.front].c.z).toBe(0); expect(now).toMatchObject({ floors: 2, roof: 'flat', seed: was.seed });
  });
  it('says what is wrong with an outline', () => {
    expect(wrong(box(0, 0), [road], [])).toBeNull(); expect(wrong(box(0, 9), [road], [])).toMatch(/road/); expect(wrong(box(0, 0), [], [box(5, 5)])).toMatch(/another/); expect(wrong(box(0, 0, 30, 30), [], [box(5, 5)])).toMatch(/another/);
    expect(wrong(box(795, 0), [], [])).toMatch(/edge/); expect(wrong(box(0, 0, 1, 1), [], [])).toMatch(/small/); expect(wrong([{ x: 0, z: 0 }, { x: 10, z: 10 }, { x: 10, z: 0 }, { x: 0, z: 10 }], [], [])).toMatch(/cross/); expect(wrong(box(0, 0).slice(2), [], [])).toMatch(/three/);
  });
  it('squares corners without changing the size much', () => {
    const p = squared([{ x: 0, z: 0 }, { x: 0.4, z: 8 }, { x: 10, z: 8.3 }, { x: 10.2, z: -0.2 }]); expect(areaOf(p)).toBeGreaterThan(75); expect(areaOf(p)).toBeLessThan(88);
    p.forEach((a, i) => { const b = p[(i + 1) % 4], c = p[(i + 2) % 4]; expect((b.x - a.x) * (c.x - b.x) + (b.z - a.z) * (c.z - b.z)).toBeCloseTo(0, 6); });
  });
  it('turns away a file that makes no sense, and drops what it does not know', () => {
    for (const v of [null, {}, { v: 2, buildings: [] }, { v: 1, buildings: [{ id: 1 }, { id: 1 }] }, { v: 1, buildings: [{ id: 1, points: [[0, 0]] }] }, { v: 1, buildings: [{ id: 1, points: [[0, 0], [1, 'a'], [2, 2]], low: 0, high: 0 }] }]) expect(readTraced(v)).toBeNull();
    expect(readTraced({ v: 1, buildings: [{ id: 3, roof: 'dome', floors: 99, script: 'x', landmark: ' The Silos ' }] })!.buildings).toEqual([{ id: 3, landmark: 'The Silos' }]);
  });
  it('is sound as saved, and every building you can go into is still there', () => { expect(readTraced(file)).toEqual(file); expect(OPEN).toHaveLength(OPEN_AT.length); for (const o of OPEN) expect(PLOTS[o.plot]).toBeTruthy(); });
});
