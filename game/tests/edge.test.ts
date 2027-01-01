import { describe, expect, it } from 'vitest';
import { sdPolygon } from '../src/land/valley/geom';
import { toSegment } from '../src/land/valley/generate/places';
import { AREA } from '../src/world/concrete';
import { AWAY, GAP, ownAtEdge } from '../src/world/edge';
const { layout, plots } = AREA, half = layout.size / 2, trees = layout.planted!.filter((p) => p.grows === 'tree'), off = (p: { x: number; z: number }) => half - Math.max(Math.abs(p.x), Math.abs(p.z));
describe('the trees along the edge', () => {
  it('stand in a belt at the edge, and not too many of them', () => { expect(trees.length).toBeGreaterThan(900); expect(trees.length).toBeLessThan(2200); for (const t of trees) { expect(off(t)).toBeGreaterThan(1); expect(off(t)).toBeLessThan(21); } });
  it('leave every road and every house free', () => { for (const t of trees) { for (const r of layout.roads!) r.points.slice(1).forEach((b, i) => expect(toSegment(t.x, t.z, r.points[i], b).d).toBeGreaterThan(r.half + GAP - 0.01)); for (const q of plots) if (Math.abs(q.p[0].x - t.x) < 90 && Math.abs(q.p[0].z - t.z) < 90) expect(sdPolygon(t, q.p)).toBeGreaterThan(AWAY - 0.01); } });
  it('are not in rows: gaps and kinds differ', () => { const south = trees.filter((t) => half - t.z < 8 && t.x > 676 && t.x < 1020).map((t) => t.x).sort((a, b) => a - b), gaps = south.slice(1).map((x, i) => x - south[i]); expect(Math.max(...gaps)).toBeGreaterThan(2 * Math.min(...gaps)); expect(new Set(trees.map((t) => t.tree)).size).toBe(3); });
  it('make room for what somebody built there before', () => { expect(ownAtEdge([{ x: 0, z: 0 }, { x: -1365, z: 500 }], layout.size)).toEqual([{ x0: -1368.5, x1: -1361.5, z0: 496.5, z1: 503.5, grass: true }]); });
});
