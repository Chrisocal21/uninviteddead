import { describe, expect, it } from 'vitest';
import { FURN_IDS, furn, type Placed } from '../src/build/furnish';
import { seatHigh, seatIn, seatOn } from '../src/life/sit';
import { insideOf, type Block } from '../src/world/inside';
import { OPEN, PLOTS } from '../src/world/concrete';

const box = (more: Partial<Block>): Block => ({ what: 'sofa', x0: 0, x1: 2.1, d0: 0, d1: 0.9, y0: 0, y1: 0.86, ...more });
const rooms = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0));
/** The way you look, as a step (m). */
const ahead = (yaw: number) => ({ x: -Math.sin(yaw), z: -Math.cos(yaw) });

describe('sitting down', () => {
  it('knows a seat from a table, and a park bench from a workbench', () => {
    expect(seatHigh(box({}))).toBeCloseTo(0.44); expect(seatHigh(box({ what: 'table' }))).toBeNull(); expect(seatHigh(box({ gone: true }))).toBeNull();
    expect(seatHigh(box({ what: 'bench', y1: 0.46 }))).toBeCloseTo(0.46); expect(seatHigh(box({ what: 'bench', y1: 0.95 }))).toBeNull(); expect(seatHigh(box({ what: 'stool', y1: 0.72 }))).toBeCloseTo(0.72);
    expect(seatHigh(box({ what: 'thing', thing: 'rocker', y1: 1.1 }))).toBeCloseTo(0.46); expect(seatHigh(box({ what: 'thing', thing: 'table_small' }))).toBeNull();
  });
  it('sits you down on every seat in town, on top of it, looking away from its back', () => {
    let n = 0;
    for (const s of rooms) for (const b of s.blocks) {
      if (seatHigh(b) === null) continue; n++;
      const mid = s.at((b.x0 + b.x1) / 2, (b.d0 + b.d1) / 2), you = s.at((b.x0 + b.x1) / 2 + 0.2, (b.d0 + b.d1) / 2 - 1.2), at = seatIn(s, b, you)!, p = s.into(at.x, at.z);
      expect(p.x).toBeGreaterThan(b.x0 - 1e-6); expect(p.x).toBeLessThan(b.x1 + 1e-6); expect(p.d).toBeGreaterThan(b.d0 - 1e-6); expect(p.d).toBeLessThan(b.d1 + 1e-6);
      expect(at.y - s.floor).toBeGreaterThan(0.2); expect(at.y - s.floor).toBeLessThan(0.8);
      if (b.what === 'bed' || !b.to) continue; const q = s.into(mid.x + ahead(at.yaw).x, mid.z + ahead(at.yaw).z), m = s.into(mid.x, mid.z), way = b.to[0] === 'x' ? q.x - m.x : q.d - m.d; expect(way * (b.to[1] === '+' ? 1 : -1)).toBeCloseTo(1);
    }
    expect(n).toBeGreaterThan(20);
  });
  it('sits you down on everything you can build that is a seat or a bed, whichever way it stands', () => {
    for (const id of FURN_IDS) for (const yaw of [0, 0.7, -2.4]) {
      const p = { id, x: 10, y: 3, z: -4, yaw } as Placed, q = furn(id), front = { x: 10 + 1.4 * Math.sin(yaw), z: -4 + 1.4 * Math.cos(yaw) }, at = seatOn(p, front);
      if (q.does !== 'seat' && q.does !== 'bed') { expect(at).toBeNull(); continue; }
      expect(Math.hypot(at!.x - 10, at!.z + 4)).toBeLessThan(1.2); expect(at!.y - 3).toBeGreaterThan(0.3); expect(at!.y - 3).toBeLessThanOrEqual(0.5);
      if (q.does === 'seat') { const a = ahead(at!.yaw); expect(a.x * Math.sin(yaw) + a.z * Math.cos(yaw)).toBeCloseTo(1); }
    }
  });
  it('sits you on the side of the bed you came from, with the bed behind you', () => {
    const p = { id: 'bed_double', x: 0, y: 0, z: 0, yaw: 0 } as Placed;
    for (const side of [1, -1]) { const at = seatOn(p, { x: side * 1.3, z: 0 })!; expect(Math.sign(at.x)).toBe(side); expect(Math.sign(ahead(at.yaw).x)).toBe(side); }
  });
});
