import { describe, expect, it } from 'vitest';
import { AREA, BUILDINGS, PLOTS } from '../src/world/concrete';
import { AREA as ROCKPORT } from '../src/world/rockport';
import { FIRST, rowed, type Row } from '../src/world/rows';
import { TRADES, tradesOf } from '../src/world/trades';
import type { Building } from '../src/world/traced';

const box = (id: number, x: number, z: number, w: number, d: number): Building => ({ id, kind: 'shop', low: 10, high: 11, points: [{ x, z }, { x: x + w, z }, { x: x + w, z: z + d }, { x, z: z + d }] });
const town = [box(1, -50, 0, 10, 10), box(2, 0, 0, 30, 20), box(3, 60, 0, 10, 10)];
const row: Row = { id: 2, a: { x: 0, z: 0 }, b: { x: 30, z: 0 }, back: 1, shops: [{ to: 10, deep: 20, ground: 10.5, top: 15 }, { to: 18, deep: 16, ground: 10.4, top: 16 }, { to: 30, deep: 20, ground: 10.2, top: 14, ridge: 17 }] };
const size = (p: { x: number; z: number }[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a.x * b.z - b.x * a.z; }, 0) / 2);

describe('a row of shops', () => {
  const cut = rowed(town, [row]);
  it('leaves every other building its place and its number', () => {
    expect(cut.slice(0, 3).map((b) => b.id)).toEqual([1, 2, 3]); expect(cut[0]).toEqual(town[0]); expect(cut[2]).toEqual(town[2]);
    expect(cut.length).toBe(5); expect(new Set(cut.map((b) => b.id)).size).toBe(5); expect(cut.slice(3).every((b) => b.id >= FIRST)).toBe(true);
  });
  it('is as wide and as deep as it was measured, wall to wall', () => {
    const [a, b, c] = [cut[1], cut[3], cut[4]]; expect(size(a.points)).toBeCloseTo(200); expect(size(b.points)).toBeCloseTo(128); expect(size(c.points)).toBeCloseTo(240);
    expect(a.points[1]).toEqual(b.points[0]); expect(b.points[1]).toEqual(c.points[0]); expect(c.roof).toBe('gable'); expect(a.roof).toBe('flat'); expect(b.top).toBe(16);
  });
  it('stays the way Chris drew it, if he did', () => {
    expect(rowed(town, [row], { v: 1, buildings: [{ id: 2, gone: true }] } as never)).toEqual(town);
    expect(rowed(town, [{ ...row, id: 99 }])).toEqual(town);
  });
});

describe('what they sold', () => {
  for (const [name, area] of [['Concrete', AREA], ['Rockport', ROCKPORT]] as const) it(`has no two alike in ${name}`, () => {
    const all = [...area.trades!.values()].filter((t) => t !== null); expect(all.length).toBeGreaterThan(name === 'Concrete' ? 20 : 3); expect(new Set(all).size).toBe(all.length);
    // a sign needs a shop's front to hang on: a shop, a hall, or a place you can walk into
    for (const i of area.trades!.keys()) expect(['shop', 'public'].includes(area.plots[i].kind) || area.open.some((o) => o.plot === i)).toBe(true);
  });
  it('gives every fixed one its shop, and the same town every time', () => {
    const again = tradesOf(PLOTS, [{ x: -69, z: 122, trade: 'market' }], 5); expect([...again.values()].filter((t) => t === 'market').length).toBe(1);
    expect([...tradesOf(PLOTS, [], 7)]).toEqual([...tradesOf(PLOTS, [], 7)]);
    for (const t of ['theatre', 'hardware', 'tavern', 'bank', 'barber', 'bakery', 'market', 'cafe', 'clinic', 'saws'] as const) { expect([...AREA.trades!.values()]).toContain(t); expect(TRADES[t].styles.length).toBeGreaterThan(0); }
  });
  it('stands on Main Street at the measured heights', () => {
    const cut = BUILDINGS.filter((b) => b.id >= FIRST && b.top !== undefined); expect(cut.length).toBeGreaterThanOrEqual(15);
    for (const b of cut) { expect(b.top! - b.high).toBeGreaterThan(2.4); expect(b.top! - b.high).toBeLessThan(13); }
  });
});
