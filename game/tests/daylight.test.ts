import { describe, expect, it } from 'vitest';
import { GRID } from '../src/land/world/indoors';
import { GD, GX, NX, ND, NY, blend, brightAt, lightOf, openingsOf } from '../src/world/daylight';
import { insideOf } from '../src/world/inside';
import { plotOf } from '../src/world/plots';

const road = [{ name: 'r', kind: 'paved' as const, half: 3, paint: 0, points: [{ x: -50, z: 12 }, { x: 50, z: 12 }] }];
const at = (w: number, d: number) => plotOf({ kind: 'house', low: 0, high: 0, points: [{ x: 0, z: 0 }, { x: w, z: 0 }, { x: w, z: d }, { x: 0, z: d }] }, 3, road, []);
const s = insideOf(at(12, 10), 'house', () => 0), lit = lightOf(s), open = openingsOf(s), all = open.map((o) => (o.door ? 0 : 0.8)), shut = open.map(() => 0);
const front = open.findIndex((o) => o.door && o.nd === -1), back = open.findIndex((o) => o.door && o.nd === 1);

describe('daylight in a room', () => {
  it('knows every window and door, on the wall it is in', () => {
    expect(open.length).toBe(s.outer.reduce((n, w) => n + w.windows.length + w.doors.length, 0));
    for (const o of open) { const p = s.at(o.x, o.d), t = s.at(o.x + o.nx, o.d + o.nd), q = s.into(t.x, t.z); expect(p.x).not.toBeNaN(); expect(q.x < 0 || q.x > s.W || q.d < 0 || q.d > s.D).toBe(true); }
  });
  it('is dark with everything shut, and light by a window', () => {
    expect(brightAt(s, lit, 6, 2, shut)).toBe(0);
    const w = open.find((o) => !o.door && o.nd === -1)!; expect(brightAt(s, lit, w.x, 1, all)).toBeGreaterThan(0.35);
  });
  it('fades towards the back of a room', () => {
    const w = open.find((o) => !o.door && o.nd === -1)!, one = open.map((o) => (o === w ? 1 : 0)), a = [0.8, 1.6, 2.6, 3.8].map((d) => brightAt(s, lit, w.x, d, one));
    for (let i = 1; i < a.length; i++) expect(a[i]).toBeLessThan(a[i - 1]);
  });
  it('comes in when a door is opened, most of all beside it', () => {
    const more = all.map((v, i) => (i === front ? 1 : v)), o = open[front];
    expect(brightAt(s, lit, o.x, 1, more, 0)).toBeGreaterThan(brightAt(s, lit, o.x, 1, all, 0) + 0.15);
  });
  it('does not go through a wall, but some gets round it through the doorway', () => {
    const one = open.map((_, i) => (i === front ? 1 : 0)), wall = s.blocks.find((b) => b.what === 'inner' && b.y0 === 0 && b.x1 - b.x0 > 1)!, x = (wall.x0 + wall.x1) / 2;
    const before = brightAt(s, lit, x, wall.d0 - 0.4, one), behind = brightAt(s, lit, x, wall.d1 + 0.6, one); expect(behind).toBeLessThan(before * 0.75); expect(behind).toBeGreaterThan(0.005);
    expect(back).toBeGreaterThanOrEqual(0);
  });
  it('packs a room into bytes, and marks the sun\'s share', () => {
    const out = new Uint8Array(GX * GD * NY * 4), n = open.length; blend(lit, all, Array(n).fill(0), out); const plain = out.slice(); blend(lit, all, Array(n).fill(2), out);
    let brighter = 0, warm = 0; for (let q = 0; q < out.length; q += 4) { if (out[q] > plain[q]) brighter++; if (out[q + 3] > 100) warm++; expect(plain[q + 3]).toBe(0); }
    expect(brighter).toBeGreaterThan(NX * ND); expect(warm).toBeGreaterThan(NX * ND);
  });
  it('is drawn from as many squares as there are', () => { expect([GX, GD, NY]).toEqual([...GRID]); });
  it('gives each half of a wall the light of its own side', () => {
    const one = open.map((_, i) => (i === front ? 1 : 0)), out = new Uint8Array(GX * GD * NY * 4); blend(lit, one, open.map(() => 0), out);
    const wall = s.blocks.find((b) => b.what === 'inner' && b.y0 === 0 && b.x1 - b.x0 > 1)!, x = (wall.x0 + wall.x1) / 2, deep = (s.D - 0.44) / GD, md = (wall.d0 + wall.d1) / 2;
    const cell = (d: number) => out[(GX * GD + Math.floor((d - 0.22) / deep) * GX + Math.floor(((x - 0.22) / (s.W - 0.44)) * GX)) * 4];
    const ahead = cell(md - deep), behind = cell(md + deep); expect(ahead).toBeGreaterThan(behind * 1.08); expect(Math.abs(ahead - cell(md - 0.35))).toBeLessThan(12); expect(Math.abs(behind - cell(md + 0.35))).toBeLessThan(12);
  });
});
