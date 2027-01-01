import { describe, expect, it } from 'vitest';
import { scatterTile } from '../src/land/plants/scatter';
import { PLANT_KINDS } from '../src/land/plants/species';
import { computeCover } from '../src/land/valley/generate/biomes';
import { sdPolygon, toSegment2 } from '../src/land/valley/geom';
import { INSTANCE_STRIDE, TILE_SIZE, type Layout, type Pt } from '../src/land/valley/types';
import { CELLS, cracksOf } from '../src/land/world/cracks';
import { yearsOf } from '../src/world/age';
import { AREA as CONCRETE } from '../src/world/concrete';
import { overgrownOf, sprungUp } from '../src/world/overgrown';
import { along, street } from '../src/world/plots';
import { AREA as ROCKPORT } from '../src/world/rockport';

const M = 1025, dry = { mapGrid: M, kind: new Uint8Array(M * M) } as never, coverOf = (l: Layout) => { const c = computeCover(dry, l, 1600), cell = 1600 / (M - 1); return (p: Pt) => c[Math.round((p.z + 800) / cell) * M + Math.round((p.x + 800) / cell)]; };
const { years, layout, clutter, open, kit, first } = CONCRETE, plots = CONCRETE.plots.slice(0, first!.plots), roads = layout.roads!, walks = layout.walks!.slice(0, first!.walks), /* the new land round it is clean so far */ sprung = layout.planted!.filter((p) => p.grows === 'bush' || p.grows === 'fern');

describe('lawns nobody mowed', () => {
  const now = coverOf(layout), then = coverOf({ ...layout, overgrown: undefined });
  const lawn = (i: number) => plots[i].sides.flatMap((s) => [0.3, 0.7].map((t) => along(s, s.L * t, 3))).filter((p) => plots.every((q) => sdPolygon(p, q.p) > 2.5) && street(p, roads).d > 3 && walks.every((w) => w.points.every((b, k) => !k || Math.sqrt(toSegment2(p.x, p.z, w.points[k - 1], b)) > w.half + 2)) && layout.lots!.every((l) => sdPolygon(p, l) > 2));
  const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length, houses = plots.flatMap((q, i) => (q.kind === 'house' ? [i] : []));
  it('were short once, and are knee high now, taller here than there', () => {
    const wild = houses.filter((i) => years[i].fate !== 'kept' && !plots.some((q, k) => years[k].fate === 'kept' && Math.hypot(q.p[0].x - plots[i].p[0].x, q.p[0].z - plots[i].p[0].z) < 35)).flatMap(lawn);
    expect(wild.length).toBeGreaterThan(60); expect(mean(wild.map(then))).toBeLessThan(108); const v = wild.map(now); expect(mean(v)).toBeGreaterThan(116); expect(mean(v)).toBeLessThan(150);
    expect(Math.max(...v) - Math.min(...v)).toBeGreaterThan(25); expect(v.filter((c) => c < 110).length / v.length).toBeLessThan(0.1);
  });
  it('are still short where somebody lived till late', () => { const kept = houses.filter((i) => years[i].fate === 'kept').flatMap(lawn).map(now); expect(kept.length).toBeGreaterThan(15); expect(mean(kept)).toBeLessThan(110); });
  it('are trodden down on the way to a door', () => { for (const w of walks) if (w.doorstep !== undefined) { const [a, b] = w.points; expect(now({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 })).toBeLessThanOrEqual(106); } });
  it('go on under the streets, where the shaders cut them off: bare soil is only what somebody wore bare', () => { for (const r of roads.slice(0, 12)) for (const p of r.points) if (Math.abs(p.x) < 799 && Math.abs(p.z) < 799) expect(now(p)).toBeGreaterThan(90); });
});

describe('what came up by itself', () => {
  it('is there in both towns, and most of it where a house is grown over', () => {
    expect(sprung.length).toBeGreaterThan(300); expect(sprung.length).toBeLessThan(4200); expect(ROCKPORT.layout.planted!.length).toBeGreaterThan(40);
    const near = (i: number) => sprung.filter((s) => sdPolygon(s, plots[i].p) < 6).length, per = (fate: string) => { const l = plots.flatMap((q, i) => (q.kind === 'house' && years[i].fate === fate ? [near(i)] : [])); return l.reduce((a, b) => a + b, 0) / l.length; };
    expect(per('green')).toBeGreaterThan(per('quiet') * 1.4); expect(per('kept')).toBeLessThan(per('quiet') * 0.6);
  });
  it('keeps off the streets, the ways to the doors, and whatever stands about', () => {
    for (const s of sprung) {
      expect(street(s, roads).d).toBeGreaterThan(0.6);
      for (const q of plots) { const f = q.sides[q.front]; if (Math.abs(f.a.x - s.x) < 60 && Math.abs(f.a.z - s.z) < 60) { expect(sdPolygon(s, q.p)).toBeGreaterThan(0.35); expect(Math.sqrt(toSegment2(s.x, s.z, along(f, q.door, 0), along(f, q.door, 3)))).toBeGreaterThan(1.3); } }
      for (const i of clutter.items) if (i.kind !== 'paper' && Math.abs(i.x - s.x) < 8 && Math.abs(i.z - s.z) < 8) expect(sdPolygon(s, i.points)).toBeGreaterThan(0.5);
    }
  });
  it('is not there at all in a town that is new', () => {
    const clean = yearsOf(plots, roads, new Set([...kit, ...open.map((o) => o.plot)]), 0);
    expect(overgrownOf(plots, clean, 0)).toBeUndefined(); expect(sprungUp(plots, roads, walks, clutter.items, clean, [], 0)).toEqual([]);
  });
  it('comes after everything that grew there before, and moves nothing of it', () => {
    const flat = { size: 1600, isWater: () => false, coverAt: () => 0, normalAt: () => ({ x: 0, y: 1, z: 0 }), biomeAt: () => ({ forest: 0.5, meadow: 0.5, rock: 0, shore: 0, beach: 0 }), moistureAt: () => 0.2, waterDepthAt: () => 0, heightAt: () => 3, firAt: () => 0.5 } as never;
    const { x, z } = sprung[0], tx = Math.floor((x + 800) / TILE_SIZE), tz = Math.floor((z + 800) / TILE_SIZE), before = scatterTile(flat, tx, tz, 5, { ...layout, planted: undefined }).plants, after = scatterTile(flat, tx, tz, 5, layout).plants, n = before.kind.length;
    expect(after.kind.length).toBeGreaterThan(n); expect([...after.kind.slice(0, n)]).toEqual([...before.kind]); expect(after.data.slice(0, n * INSTANCE_STRIDE)).toEqual(before.data);
    for (const k of after.kind.slice(n)) expect(['bramble', 'fern']).toContain(PLANT_KINDS[k]);
  });
});

it('finds the crack in its hand of the street, and none where there is none', () => {
  const w = 256, h = 128, px = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[(y * w + x) * 4 + 3] = y === 65 || y === 64 ? 128 : y > 100 ? 255 : 0;
  const out = cracksOf(px, w, h), [nx, ny] = CELLS; // two dots a cell here: too few for a crack
  expect(out.length).toBe(nx * ny * 4); expect(out.some((v) => v > 0)).toBe(false);
  const W = 2048, H = 1024, big = new Uint8Array(W * H * 4); for (let x = 0; x < W; x++) for (let y = 520; y < 524; y++) big[(y * W + x) * 4 + 3] = 128;
  const all = cracksOf(big, W, H), row = Math.floor(520 / 16); expect(all[(row * nx + 5) * 4 + 2]).toBe(255); expect((all[(row * nx + 5) * 4 + 1] / 255) * 16 + row * 16).toBeGreaterThan(519); expect(all[((row + 2) * nx + 5) * 4 + 2]).toBe(0);
});
