import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { OPEN, PLOTS } from '../src/world/concrete';
import { MODELS, dress, partition } from '../src/world/dressing';
import { insideOf } from '../src/world/inside';

const insides = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0));
describe('dressing the rooms', () => {
  it('has a file for every model', () => { for (const m of MODELS) expect(existsSync(`public/assets/props/${m}.glb`), m).toBe(true); });
  it('puts something in every building, inside its walls and under its ceiling', () => {
    for (const s of insides) { const all = dress(s); expect(all.length, s.plan).toBeGreaterThan(2); for (const t of all) { expect(t.x).toBeGreaterThan(0.2); expect(t.x).toBeLessThan(s.W - 0.2); expect(t.d).toBeGreaterThan(0.2); expect(t.d).toBeLessThan(s.D - 0.2); expect(t.y).toBeGreaterThanOrEqual(0); expect(t.y).toBeLessThan(s.ceiling - 0.2); } }
  });
  it('hangs things on a wall that is there', () => {
    for (const s of insides) for (const t of dress(s).filter((k) => k.flat)) expect(s.blocks.some((b) => (b.what === 'inner' || b.what === 'wall') && t.y > b.y0 && t.y < b.y1 && t.x > b.x0 - 0.01 && t.x < b.x1 + 0.01 && t.d > b.d0 - 0.01 && t.d < b.d1 + 0.01), `${s.plan} ${t.what}`).toBe(true);
  });
  it('is the same every time', () => { for (const s of insides) expect(dress(s)).toEqual(dress(s)); });
  it('finds the wall across the building in one line', () => { for (const s of insides) { const w = partition(s); expect(new Set(w.map((b) => b.d0)).size).toBe(s.plan === 'workshop' ? 0 : 1); } });
});
